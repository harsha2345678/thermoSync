from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "ThermoSync API"
    ENVIRONMENT: str = "development"
    SECRET_KEY: str = "thermosync-dev-secret-jwt-key-2026"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    DATABASE_URL: str = "mysql+pymysql://root:root@localhost:3306/thermosync"
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"
    SIMULATION_INTERVAL_SECONDS: int = 5

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
