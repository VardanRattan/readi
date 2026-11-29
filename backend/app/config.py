import os


class Settings:
    APP_NAME: str = "Readi API"
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./readi.db")
    OLLAMA_BASE_URL: str = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434")
    ENABLE_OLLAMA_COACH: bool = (
        os.getenv("ENABLE_OLLAMA_COACH", "true").lower() == "true"
    )
    OLLAMA_MODEL: str = os.getenv("OLLAMA_MODEL", "qwen2.5:3b")
    EMBEDDING_MODEL: str = "sentence-transformers/all-MiniLM-L6-v2"


settings = Settings()
