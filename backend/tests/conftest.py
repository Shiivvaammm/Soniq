import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import settings
from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.models import Album, Artist, Track


@pytest.fixture()
def db_session():
    # A throwaway in-memory database per test: fast, isolated, never touches soniq.db.
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    session = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)()
    try:
        yield session
    finally:
        session.close()
        engine.dispose()


@pytest.fixture()
def client(db_session, tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "media_dir", tmp_path)  # audio files live in a temp folder
    (tmp_path / "audio").mkdir()

    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture()
def seeded(db_session, tmp_path):
    aria = Artist(name="Aria")
    bo = Artist(name="Bo")
    night = Album(title="Night", artist=aria)
    tracks = [
        Track(title="Neon Drive", artist=aria, album=night, genre="Electronic",
              audio_path="neon.mp3", cover_path="neon.jpg"),
        Track(title="Slow Tide", artist=bo, genre="Ambient", audio_path="tide.mp3"),
        Track(title="Pulse", artist=aria, album=night, genre="Electronic", audio_path="pulse.mp3"),
    ]
    db_session.add_all(tracks)
    db_session.commit()
    # Only the first track has a real file on disk (1024 bytes).
    (tmp_path / "audio" / "neon.mp3").write_bytes(bytes(range(256)) * 4)
    return tracks