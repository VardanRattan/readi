import hashlib
import hmac
import logging
import re
import secrets
import smtplib
import ssl
import time
from email.message import EmailMessage

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from pydantic import BaseModel, Field
from sqlmodel import Session, select

from app.config import settings
from app.database import get_session
from app.models import AuthOtpChallenge, AuthSession, AuthUser

router = APIRouter(prefix="/api/auth", tags=["auth"])
logger = logging.getLogger(__name__)
SESSION_COOKIE = "readi_session"
GENERIC_OTP_MESSAGE = "If this email is enabled, a sign-in code has been sent."
EMAIL_PATTERN = re.compile(r"^[^@\s]{1,64}@[^@\s]{1,253}$")


class EmailIn(BaseModel):
    email: str = Field(min_length=3, max_length=254)


class VerifyOtpIn(EmailIn):
    code: str = Field(pattern=r"^\d{6}$")


class AuthStatus(BaseModel):
    authenticated: bool
    email: str | None = None


def normalize_email(value: str) -> str:
    email = value.strip().lower()
    if not EMAIL_PATTERN.fullmatch(email) or "." not in email.rsplit("@", 1)[1]:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Enter a valid email address.",
        )
    return email


def is_origin_allowed(origin: str) -> bool:
    clean = origin.rstrip("/")
    if clean in settings.CORS_ALLOWED_ORIGINS:
        return True
    if clean.endswith(".trycloudflare.com"):
        return True
    if "localhost" in clean or "127.0.0.1" in clean:
        return True
    return False


def ensure_allowed_origin(request: Request) -> None:
    origin = request.headers.get("origin")
    if origin and not is_origin_allowed(origin):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Origin is not allowed."
        )


def otp_digest(email: str, salt: str, code: str) -> str:
    secret = settings.AUTH_SECRET.encode()
    if len(secret) < 32:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication is not configured. Set a 32-character AUTH_SECRET.",
        )
    message = f"{email}:{salt}:{code}".encode()
    return hmac.new(secret, message, hashlib.sha256).hexdigest()


def send_otp_email(email: str, code: str) -> None:
    if not settings.SMTP_HOST or not settings.SMTP_FROM:
        raise RuntimeError("SMTP_HOST and SMTP_FROM must be configured.")
    if bool(settings.SMTP_USERNAME) != bool(settings.SMTP_PASSWORD):
        raise RuntimeError(
            "Configure both SMTP_USERNAME and SMTP_PASSWORD, or neither."
        )

    message = EmailMessage()
    message["Subject"] = "Your Readi sign-in code"
    message["From"] = settings.SMTP_FROM
    message["To"] = email
    message.set_content(
        f"Your Readi sign-in code is {code}.\n\n"
        f"It expires in {settings.AUTH_OTP_TTL_SECONDS // 60} minutes. "
        "If you did not request this code, you can ignore this email."
    )

    with smtplib.SMTP(
        settings.SMTP_HOST,
        settings.SMTP_PORT,
        timeout=settings.SMTP_TIMEOUT_SECONDS,
    ) as smtp:
        if settings.SMTP_USE_STARTTLS:
            smtp.starttls(context=ssl.create_default_context())
        if settings.SMTP_USERNAME:
            smtp.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
        smtp.send_message(message)


def find_session_user(request: Request, session: Session) -> AuthUser | None:
    raw_token = request.cookies.get(SESSION_COOKIE)
    if not raw_token:
        return None

    token_hash = hashlib.sha256(raw_token.encode()).hexdigest()
    auth_session = session.exec(
        select(AuthSession).where(AuthSession.token_hash == token_hash)
    ).first()
    now = int(time.time())
    if not auth_session:
        return None
    if auth_session.expires_at <= now:
        session.delete(auth_session)
        session.commit()
        return None

    user = session.get(AuthUser, auth_session.user_email)
    if not user or user.email not in settings.AUTH_ALLOWED_EMAILS:
        return None
    return user


def require_auth(request: Request, session: Session = Depends(get_session)) -> AuthUser:
    ensure_allowed_origin(request)
    user = find_session_user(request, session)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Sign-in required."
        )
    return user


@router.post("/request-otp", status_code=status.HTTP_202_ACCEPTED)
def request_otp(
    data: EmailIn,
    request: Request,
    session: Session = Depends(get_session),
):
    ensure_allowed_origin(request)
    if not settings.AUTH_ALLOWED_EMAILS:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Email OTP is not configured. Set AUTH_ALLOWED_EMAILS in backend/.env.local.",
        )
    email = normalize_email(data.email)
    if email not in settings.AUTH_ALLOWED_EMAILS:
        return {"message": GENERIC_OTP_MESSAGE}
    if len(settings.AUTH_SECRET.encode()) < 32:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication is not configured. Set a 32-character AUTH_SECRET.",
        )

    now = int(time.time())
    challenge = session.get(AuthOtpChallenge, email)
    if challenge and now - challenge.last_sent_at < settings.AUTH_OTP_RESEND_SECONDS:
        retry_after = settings.AUTH_OTP_RESEND_SECONDS - (now - challenge.last_sent_at)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Wait {retry_after} seconds before requesting another code.",
            headers={"Retry-After": str(retry_after)},
        )

    if not challenge:
        challenge = AuthOtpChallenge(
            email=email,
            code_hash="",
            salt="",
            expires_at=now,
            last_sent_at=now,
            window_started_at=now,
            sent_count=0,
            attempts=0,
        )
    elif now - challenge.window_started_at >= 3600:
        challenge.code_hash = ""
        challenge.salt = ""
        challenge.expires_at = now
        challenge.window_started_at = now
        challenge.sent_count = 0
        challenge.attempts = 0
    if challenge.sent_count >= settings.AUTH_OTP_MAX_REQUESTS_PER_HOUR:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many sign-in codes requested. Try again later.",
            headers={"Retry-After": "3600"},
        )

    code = f"{secrets.randbelow(1_000_000):06d}"
    salt = secrets.token_urlsafe(16)
    challenge.code_hash = otp_digest(email, salt, code)
    challenge.salt = salt
    challenge.expires_at = now + settings.AUTH_OTP_TTL_SECONDS
    challenge.last_sent_at = now
    challenge.sent_count += 1
    challenge.attempts = 0
    session.add(challenge)
    session.commit()

    try:
        send_otp_email(email, code)
    except (OSError, RuntimeError, smtplib.SMTPException):
        logger.exception("Could not send a Readi sign-in code")
        challenge.code_hash = ""
        challenge.salt = ""
        challenge.expires_at = now
        session.add(challenge)
        session.commit()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not send the sign-in email. Check the local SMTP configuration.",
        ) from None

    return {"message": GENERIC_OTP_MESSAGE}


@router.post("/verify-otp", response_model=AuthStatus)
def verify_otp(
    data: VerifyOtpIn,
    request: Request,
    response: Response,
    session: Session = Depends(get_session),
):
    ensure_allowed_origin(request)
    email = normalize_email(data.email)
    now = int(time.time())
    challenge = session.get(AuthOtpChallenge, email)
    if (
        email not in settings.AUTH_ALLOWED_EMAILS
        or not challenge
        or challenge.expires_at <= now
        or challenge.attempts >= settings.AUTH_OTP_MAX_ATTEMPTS
        or len(settings.AUTH_SECRET.encode()) < 32
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The code is invalid or expired.",
        )

    expected_hash = otp_digest(email, challenge.salt, data.code)
    if not hmac.compare_digest(challenge.code_hash, expected_hash):
        challenge.attempts += 1
        if challenge.attempts >= settings.AUTH_OTP_MAX_ATTEMPTS:
            challenge.code_hash = ""
            challenge.salt = ""
            challenge.expires_at = now
        session.add(challenge)
        session.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The code is invalid or expired.",
        )

    user = session.get(AuthUser, email)
    if not user:
        user = AuthUser(email=email, created_at=now)
        session.add(user)

    session.delete(challenge)
    raw_token = secrets.token_urlsafe(32)
    auth_session = AuthSession(
        user_email=email,
        token_hash=hashlib.sha256(raw_token.encode()).hexdigest(),
        expires_at=now + settings.AUTH_SESSION_TTL_SECONDS,
    )
    session.add(auth_session)
    session.commit()

    response.set_cookie(
        key=SESSION_COOKIE,
        value=raw_token,
        max_age=settings.AUTH_SESSION_TTL_SECONDS,
        httponly=True,
        secure=settings.AUTH_COOKIE_SECURE,
        samesite="lax",
        path="/",
    )
    return AuthStatus(authenticated=True, email=email)


@router.get("/session", response_model=AuthStatus)
def get_auth_session(
    request: Request,
    session: Session = Depends(get_session),
):
    user = find_session_user(request, session)
    if not user:
        return AuthStatus(authenticated=False)
    return AuthStatus(authenticated=True, email=user.email)


@router.post("/logout", response_model=AuthStatus)
def logout(
    request: Request,
    response: Response,
    session: Session = Depends(get_session),
):
    ensure_allowed_origin(request)
    raw_token = request.cookies.get(SESSION_COOKIE)
    if raw_token:
        token_hash = hashlib.sha256(raw_token.encode()).hexdigest()
        auth_session = session.exec(
            select(AuthSession).where(AuthSession.token_hash == token_hash)
        ).first()
        if auth_session:
            session.delete(auth_session)
            session.commit()

    response.delete_cookie(
        key=SESSION_COOKIE,
        path="/",
        httponly=True,
        secure=settings.AUTH_COOKIE_SECURE,
        samesite="lax",
    )
    return AuthStatus(authenticated=False)


class DemoUserOut(BaseModel):
    id: str
    name: str
    email: str
    role: str
    headline: str
    description: str
    is_evaluator: bool = False
    profile_id: str | None = None


DEMO_USERS: list[dict] = [
    {
        "id": "evaluator",
        "name": "Lead Evaluator",
        "email": "evaluator@readi.dev",
        "role": "Evaluator / Judge",
        "headline": "Full Workspace Evaluation Access",
        "description": "Full access to evaluate all candidate profiles, run multi-JD analyses, and test custom uploads.",
        "is_evaluator": True,
        "profile_id": None,
    },
    {
        "id": "aarav",
        "name": "Aarav Sharma",
        "email": "aarav.sharma@example.edu",
        "role": "CS Student (Weak Proof)",
        "headline": "Final-Year Computer Science Student",
        "description": "Compelling buzzword skills list with only 1 toy project — demonstrates Readi evidence skepticism.",
        "is_evaluator": False,
        "profile_id": "preset-aarav-sharma",
    },
    {
        "id": "meera",
        "name": "Meera Nair",
        "email": "meera.nair@example.com",
        "role": "Proven Full-Stack Builder",
        "headline": "Full-Stack Developer & Open Source Contributor",
        "description": "3 verified repositories, internship, and test harness — earns verified high readiness score.",
        "is_evaluator": False,
        "profile_id": "preset-meera-nair",
    },
    {
        "id": "priya",
        "name": "Priya Patel",
        "email": "priya.patel@example.edu",
        "role": "AI & Data Science Specialist",
        "headline": "Data Science & Machine Learning Student",
        "description": "Strong predictive modeling and vision projects — tests specialized domain taxonomy matching.",
        "is_evaluator": False,
        "profile_id": "preset-priya-patel",
    },
    {
        "id": "rohan",
        "name": "Rohan Verma",
        "email": "rohan.verma@example.com",
        "role": "Junior DevOps & Cloud Engineer",
        "headline": "Junior DevOps & Cloud Infrastructure Builder",
        "description": "Docker, Kubernetes, and CI/CD pipelines — non-traditional transition into infrastructure.",
        "is_evaluator": False,
        "profile_id": "preset-rohan-verma",
    },
    {
        "id": "ananya",
        "name": "Ananya Sen",
        "email": "ananya.sen@example.com",
        "role": "Frontend & UI Product Engineer",
        "headline": "Frontend & UI Product Engineer | Design Systems",
        "description": "Accessible component design system, Next.js, and TypeScript — generates focused backend roadmap.",
        "is_evaluator": False,
        "profile_id": "preset-ananya-sen",
    },
]


@router.get("/demo-users", response_model=list[DemoUserOut])
def list_demo_users():
    return DEMO_USERS


@router.post("/demo-login", response_model=AuthStatus)
def demo_login(
    data: EmailIn,
    request: Request,
    response: Response,
    session: Session = Depends(get_session),
):
    ensure_allowed_origin(request)
    email = normalize_email(data.email)
    now = int(time.time())

    # Verify email is an authorized demo email or allowed user
    if (
        email not in settings.AUTH_ALLOWED_EMAILS
        and email not in settings.DEFAULT_DEMO_EMAILS
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This email is not authorized for demo auto-sign.",
        )

    user = session.get(AuthUser, email)
    if not user:
        user = AuthUser(email=email, created_at=now)
        session.add(user)

    raw_token = secrets.token_urlsafe(32)
    auth_session = AuthSession(
        user_email=email,
        token_hash=hashlib.sha256(raw_token.encode()).hexdigest(),
        expires_at=now + settings.AUTH_SESSION_TTL_SECONDS,
    )
    session.add(auth_session)
    session.commit()

    response.set_cookie(
        key=SESSION_COOKIE,
        value=raw_token,
        max_age=settings.AUTH_SESSION_TTL_SECONDS,
        httponly=True,
        secure=settings.AUTH_COOKIE_SECURE,
        samesite="lax",
        path="/",
    )
    return AuthStatus(authenticated=True, email=email)
