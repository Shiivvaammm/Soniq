from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]  # the backend/ folder


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BASE_DIR / ".env", extra="ignore")

    # Anchored to backend/ so it works no matter where you run commands from.
    database_url: str = f"sqlite:///{(BASE_DIR / 'soniq.db').as_posix()}"
    cors_origins: list[str] = ["http://localhost:5173"]
    media_dir: Path = BASE_DIR / "media"

    @property
    def audio_dir(self) -> Path:
        return self.media_dir / "audio"

    @property
    def covers_dir(self) -> Path:
        return self.media_dir / "covers"


settings = Settings()