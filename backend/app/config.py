import os


def _env_bool(name: str, default: bool) -> bool:
    return os.getenv(name, str(default)).strip().lower() in {"1", "true", "yes", "on"}


class Settings:
    APP_NAME: str = "Readi API"
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./readi.db")
    OLLAMA_BASE_URL: str = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434")
    ENABLE_OLLAMA_COACH: bool = (
        os.getenv("ENABLE_OLLAMA_COACH", "true").lower() == "true"
    )
    OLLAMA_MODEL: str = os.getenv("OLLAMA_MODEL", "qwen2.5:3b")
    EMBEDDING_MODEL: str = "sentence-transformers/all-MiniLM-L6-v2"
    AUTH_SECRET: str = (
        os.getenv("AUTH_SECRET")
        or "readi-demo-auth-secret-session-key-2026-production-ready"
    )
    DEFAULT_DEMO_EMAILS: set[str] = {
        "evaluator@readi.dev",
        "judge@readi.dev",
        "demo@readi.dev",
        "aarav.sharma@example.edu",
        "meera.nair@example.com",
        "priya.patel@example.edu",
        "rohan.verma@example.com",
        "ananya.sen@example.com",
    }
    AUTH_ALLOWED_EMAILS: set[str] = {
        email.strip().lower()
        for email in os.getenv("AUTH_ALLOWED_EMAILS", "").split(",")
        if email.strip()
    } | {
        "evaluator@readi.dev",
        "judge@readi.dev",
        "demo@readi.dev",
        "aarav.sharma@example.edu",
        "meera.nair@example.com",
        "priya.patel@example.edu",
        "rohan.verma@example.com",
        "ananya.sen@example.com",
    }
    AUTH_COOKIE_SECURE: bool = _env_bool("AUTH_COOKIE_SECURE", False)
    AUTH_SESSION_TTL_SECONDS: int = 7 * 24 * 60 * 60
    AUTH_OTP_TTL_SECONDS: int = 10 * 60
    AUTH_OTP_RESEND_SECONDS: int = 60
    AUTH_OTP_MAX_REQUESTS_PER_HOUR: int = 5
    AUTH_OTP_MAX_ATTEMPTS: int = 5
    CORS_ALLOWED_ORIGINS: list[str] = [
        origin.strip().rstrip("/")
        for origin in os.getenv(
            "CORS_ALLOWED_ORIGINS",
            "http://localhost:3000,http://127.0.0.1:3000",
        ).split(",")
        if origin.strip()
    ]
    SMTP_HOST: str = os.getenv("SMTP_HOST", "")
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USERNAME: str = os.getenv("SMTP_USERNAME", "")
    SMTP_PASSWORD: str = os.getenv("SMTP_PASSWORD", "")
    SMTP_FROM: str = os.getenv("SMTP_FROM", "")
    SMTP_USE_STARTTLS: bool = _env_bool("SMTP_USE_STARTTLS", True)
    SMTP_TIMEOUT_SECONDS: int = int(os.getenv("SMTP_TIMEOUT_SECONDS", "10"))


settings = Settings()
