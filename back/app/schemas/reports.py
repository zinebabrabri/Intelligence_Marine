from datetime import datetime, timezone
from typing import Any, Optional
from uuid import uuid4

from pydantic import BaseModel, Field


class ReportGenerateRequest(BaseModel):
    title: str = Field(default="ECO RISK AI - Rapport d'Analyse")
    include_charts: bool = True
    include_statistics: bool = True
    include_model_metrics: bool = True


class ReportMeta(BaseModel):
    report_id: str = Field(default_factory=lambda: str(uuid4()))
    title: str
    filename: str
    generated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    file_size_bytes: int = 0


class ReportGenerateResponse(BaseModel):
    report_id: str
    title: str
    filename: str
    generated_at: str
    file_size_bytes: int
    message: str = "Rapport généré avec succès"
