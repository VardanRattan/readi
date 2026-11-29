import re
import uuid

from app.config import settings
from app.routers import auth as auth_router


def test_workspace_requires_auth_but_health_is_public(auth_client):
    assert auth_client.get("/api/health").status_code == 200
    assert auth_client.get("/api/taxonomy/skills").status_code == 200
    assert auth_client.get("/api/profiles").status_code == 401
    result = auth_client.post("/api/resume/parse-text", json={"raw_text": "x" * 40})
    assert result.status_code == 401


def test_auth_rejects_untrusted_origins(auth_client):
    result = auth_client.post(
        "/api/auth/request-otp",
        json={"email": "visitor@example.com"},
        headers={"Origin": "https://untrusted.example"},
    )
    assert result.status_code == 403


def test_otp_request_reports_missing_allowlist(auth_client, monkeypatch):
    monkeypatch.setattr(settings, "AUTH_ALLOWED_EMAILS", set())
    result = auth_client.post(
        "/api/auth/request-otp", json={"email": "user@example.com"}
    )
    assert result.status_code == 503
    assert "AUTH_ALLOWED_EMAILS" in result.json()["detail"]


def test_email_otp_sign_in_sets_http_only_session_and_is_one_time(
    auth_client, monkeypatch
):
    email = f"auth-{uuid.uuid4().hex}@example.com"
    monkeypatch.setattr(settings, "AUTH_SECRET", "test-secret-with-more-than-32-bytes")
    monkeypatch.setattr(settings, "AUTH_ALLOWED_EMAILS", {email})
    monkeypatch.setattr(settings, "AUTH_SESSION_TTL_SECONDS", 3600)
    codes: list[str] = []
    monkeypatch.setattr(
        auth_router, "send_otp_email", lambda recipient, code: codes.append(code)
    )

    request_result = auth_client.post("/api/auth/request-otp", json={"email": email})
    assert request_result.status_code == 202
    assert codes and re.fullmatch(r"\d{6}", codes[0])

    verify_result = auth_client.post(
        "/api/auth/verify-otp", json={"email": email, "code": codes[0]}
    )
    assert verify_result.status_code == 200
    assert verify_result.json() == {"authenticated": True, "email": email}
    assert "httponly" in verify_result.headers["set-cookie"].lower()
    assert auth_client.get("/api/auth/session").json()["authenticated"] is True
    assert auth_client.get("/api/profiles").status_code == 200

    replay_result = auth_client.post(
        "/api/auth/verify-otp", json={"email": email, "code": codes[0]}
    )
    assert replay_result.status_code == 400

    logout_result = auth_client.post("/api/auth/logout")
    assert logout_result.status_code == 200
    assert auth_client.get("/api/auth/session").json()["authenticated"] is False
    assert auth_client.get("/api/profiles").status_code == 401


def test_otp_request_is_rate_limited(auth_client, monkeypatch):
    email = f"rate-{uuid.uuid4().hex}@example.com"
    monkeypatch.setattr(settings, "AUTH_SECRET", "test-secret-with-more-than-32-bytes")
    monkeypatch.setattr(settings, "AUTH_ALLOWED_EMAILS", {email})
    monkeypatch.setattr(auth_router, "send_otp_email", lambda recipient, code: None)

    first = auth_client.post("/api/auth/request-otp", json={"email": email})
    second = auth_client.post("/api/auth/request-otp", json={"email": email})
    assert first.status_code == 202
    assert second.status_code == 429


def test_list_demo_users_and_demo_login(auth_client):
    demo_users_res = auth_client.get("/api/auth/demo-users")
    assert demo_users_res.status_code == 200
    demo_users = demo_users_res.json()
    assert len(demo_users) >= 5
    assert any(u["email"] == "evaluator@readi.dev" for u in demo_users)
    assert any(u["email"] == "meera.nair@example.com" for u in demo_users)

    # Test demo login for evaluator
    login_res = auth_client.post(
        "/api/auth/demo-login", json={"email": "evaluator@readi.dev"}
    )
    assert login_res.status_code == 200
    assert login_res.json()["authenticated"] is True
    assert login_res.json()["email"] == "evaluator@readi.dev"
    assert "httponly" in login_res.headers["set-cookie"].lower()

    # Session is now authenticated
    session_res = auth_client.get("/api/auth/session")
    assert session_res.json()["authenticated"] is True

    # Unauthorized demo email is rejected
    invalid_res = auth_client.post(
        "/api/auth/demo-login", json={"email": "attacker@evil.com"}
    )
    assert invalid_res.status_code == 403
