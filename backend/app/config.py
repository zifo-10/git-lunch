import os
from pydantic_settings import BaseSettings
# Load .env if present (useful for local non-docker runs)
dotenv_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '.env')
if os.path.exists(dotenv_path):
    from dotenv import load_dotenv
    load_dotenv(dotenv_path)


class Settings(BaseSettings):
    MODERATOR_EMAIL: str = "zedny@fooder"
    MODERATOR_PASSWORD: str = "zizofooder"
    JWT_SECRET: str = "supersecretchangeit"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 1 day

    STORAGE_DIR: str = "storage"
    UPLOAD_DIR: str = "uploads"
    
    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

settings = Settings()

# Ensure directories exist
os.makedirs(settings.STORAGE_DIR, exist_ok=True)
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
