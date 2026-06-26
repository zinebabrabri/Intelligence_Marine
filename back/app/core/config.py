from pydantic_settings import BaseSettings, SettingsConfigDict
from pathlib import Path


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", case_sensitive=False)

    app_name: str = "ECO RISK AI"
    app_version: str = "1.0.0"
    api_prefix: str = "/api/v1"

    model_path: str = str(Path(__file__).parent.parent / "model" / "model_random_forest.pkl")
    model_info_path: str = str(Path(__file__).parent.parent / "model" / "model_infos.json")
    dataset_path: str = str(Path(__file__).parent.parent / "storage" / "uploads" / "DATASET_INTERFACE.xls")

    storage_dir: str = str(Path(__file__).parent.parent / "storage")
    predictions_file: str = str(Path(__file__).parent.parent / "storage" / "predictions.json")
    reports_file: str = str(Path(__file__).parent.parent / "storage" / "reports.json")
    audit_logs_file: str = str(Path(__file__).parent.parent / "storage" / "audit_logs.json")
    uploads_dir: str = str(Path(__file__).parent.parent / "storage" / "uploads")

    max_upload_size_mb: int = 50
    cors_origins: list[str] = ["*"]

    log_level: str = "INFO"
    log_format: str = "json"


settings = Settings()
