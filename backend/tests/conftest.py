import pytest
from fastapi.testclient import TestClient
from sqlmodel import SQLModel, create_engine, Session
from app.main import app
from app.database import get_session
from app.routers.auth import require_auth
from app.models import AuthUser
from app.services.seed import seed_database
from app.services.embedding_engine import get_embedding_engine


@pytest.fixture(scope="session")
def test_engine(tmp_path_factory):
    """Creates an isolated temporary SQLite database for test execution."""
    db_file = tmp_path_factory.mktemp("db") / "test_readi.db"
    engine = create_engine(
        f"sqlite:///{db_file}",
        echo=False,
        connect_args={"check_same_thread": False},
    )
    SQLModel.metadata.create_all(engine)
    with Session(engine) as session:
        seed_database(session, reset_presets=True)
    return engine


@pytest.fixture
def client(test_engine, monkeypatch):
    """Provides a TestClient using the isolated temporary test database."""
    import app.database as db_mod
    import app.main as main_mod

    monkeypatch.setattr(db_mod, "engine", test_engine)
    monkeypatch.setattr(main_mod, "engine", test_engine)

    def override_get_session():
        with Session(test_engine) as session:
            yield session

    def override_auth():
        return AuthUser(email="test@example.com", created_at=0)

    app.dependency_overrides[get_session] = override_get_session
    app.dependency_overrides[require_auth] = override_auth
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture
def auth_client(test_engine, monkeypatch):
    """Provides a client that exercises the actual authentication dependencies."""
    import app.database as db_mod
    import app.main as main_mod

    monkeypatch.setattr(db_mod, "engine", test_engine)
    monkeypatch.setattr(main_mod, "engine", test_engine)

    def override_get_session():
        with Session(test_engine) as session:
            yield session

    app.dependency_overrides[get_session] = override_get_session
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
