from functools import lru_cache
from typing import List

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    APP_NAME: str = "NIKAH Matrimony API"
    API_V1_PREFIX: str = "/api/v1"
    ENVIRONMENT: str = "development"
    SQL_ECHO: bool = False

    DATABASE_URL: str = "postgresql+asyncpg://nikah:nikah_dev_password@localhost:5432/nikah_db"
    JWT_SECRET_KEY: str = "nikah-local-dev-secret-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000,https://nikah-pearl-eight.vercel.app"
    OTP_MODE: str = "dev"  # "dev" or "sms"
    ADMIN_PHONES: str = ""

    @field_validator("DATABASE_URL")
    @classmethod
    def use_asyncpg_driver(cls, database_url: str) -> str:
        if database_url.startswith("postgres://"):
            return "postgresql+asyncpg://" + database_url.removeprefix("postgres://")
        if database_url.startswith("postgresql://"):
            return "postgresql+asyncpg://" + database_url.removeprefix("postgresql://")
        if database_url.startswith("postgresql+psycopg://"):
            return "postgresql+asyncpg://" + database_url.removeprefix("postgresql+psycopg://")
        if database_url.startswith("postgresql+psycopg2://"):
            return "postgresql+asyncpg://" + database_url.removeprefix("postgresql+psycopg2://")
        return database_url

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def admin_phone_list(self) -> set[str]:
        return {
            phone.strip()
            for phone in self.ADMIN_PHONES.split(",")
            if phone.strip()
        }


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
