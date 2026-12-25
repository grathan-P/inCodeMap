
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


PROJECT_ROOT = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    APP_NAME: str = "inCodeMap"
    APP_ENV: str = "development"
    DEBUG: bool = True

    POSTGRES_USER: str
    POSTGRES_PASSWORD: str
    POSTGRES_DB: str
    POSTGRES_HOST: str = "localhost"
    POSTGRES_PORT: int = 5432

    GITHUB_APP_ID: str
    GITHUB_APP_SLUG: str
    GITHUB_PRIVATE_KEY_PATH: str
    GITHUB_STATE_SECRET: str

    WORKSPACE_ROOT: str = "data/workspaces"

    MAX_ARCHIVE_BYTES: int = 100 * 1024 * 1024
    MAX_EXTRACTED_BYTES: int = 500 * 1024 * 1024
    MAX_ARCHIVE_FILES: int = 20000
    MAX_SINGLE_FILE_BYTES: int = 50 * 1024 * 1024

    @property
    def DATABASE_URL(self) -> str:
        return (
            f"postgresql+psycopg://"
            f"{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}"
            f"@{self.POSTGRES_HOST}:{self.POSTGRES_PORT}"
            f"/{self.POSTGRES_DB}"
        )

    @property
    def github_private_key_path(self) -> Path:
        return PROJECT_ROOT / self.GITHUB_PRIVATE_KEY_PATH

    model_config = SettingsConfigDict(
        env_file=PROJECT_ROOT / ".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    @property
    def workspace_root(self) -> Path:
        path = Path(self.WORKSPACE_ROOT)

        if not path.is_absolute():
            path = PROJECT_ROOT / path

        return path.resolve()

    FRONTEND_URL: str = "http://localhost:5173"

    CORS_ORIGINS: list[str] = [
        "http://localhost:5173",
    ]

        # GitHub OAuth
    GITHUB_CLIENT_ID: str
    GITHUB_CLIENT_SECRET: str

    GITHUB_OAUTH_REDIRECT_URI: str = (
        "http://localhost:8000/api/v1/auth/github/callback"
    )

    # Application JWT
    JWT_SECRET_KEY: str
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7


settings = Settings()
