from pathlib import Path
from typing import Literal

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]  # the backend/ folder

# Fine for local development. Production refuses to start with this value.
DEV_SECRET = "dev-only-secret-change-me-before-deploying-0123456789"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BASE_DIR / ".env", extra="ignore")

    environment: Literal["development", "production"] = "development"
    
        # --- Cloudinary (persistent media storage) ---
    cloudinary_cloud_name: str = ""
    cloudinary_api_key: str = ""
    cloudinary_api_secret: str = ""

    # Anchored to backend/ so it works no matter where you run commands from.
    database_url: str = f"sqlite:///{(BASE_DIR / 'soniq.db').as_posix()}"
    cors_origins: list[str] = ["http://localhost:5173"]
    media_dir: Path = BASE_DIR / "media"

    # --- auth ---
    secret_key: str = DEV_SECRET
    access_token_minutes: int = 15
    refresh_token_days: int = 14
    cookie_secure: bool = False  # must be True in production (HTTPS only)
    cookie_samesite: Literal["lax", "strict", "none"] = "lax"

        # --- password reset /  SMTP ---
    frontend_url: str = "http://localhost:5173"
    reset_token_minutes: int = 15
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = ""
    brevo_api_key: str = ""

    @model_validator(mode="after")
    def _check_auth_settings(self):
        if self.cookie_samesite == "none" and not self.cookie_secure:
            raise ValueError("COOKIE_SAMESITE=none requires COOKIE_SECURE=true")
        if self.environment == "production":
            if self.secret_key == DEV_SECRET or len(self.secret_key) < 32:
                raise ValueError("Set a unique SECRET_KEY (32+ characters) in production")
            if not self.cookie_secure:
                raise ValueError("COOKIE_SECURE must be true in production")
        return self

    @property
    def audio_dir(self) -> Path:
        return self.media_dir / "audio"

    @property
    def covers_dir(self) -> Path:
        return self.media_dir / "covers"


settings = Settings()