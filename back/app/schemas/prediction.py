from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from pydantic import BaseModel, Field


class SpeciesInfo(BaseModel):
    scientificName: str = ""
    class_field: str = Field(default="", alias="class")

    model_config = {"populate_by_name": True}


class PredictionInput(BaseModel):
    ph: float = Field(..., description="Niveau de pH", ge=0.0, le=14.0)
    o2: float = Field(..., description="Oxygène dissous (mg/L)", ge=0.0, le=500.0)
    nitrate: float = Field(..., description="Concentration en nitrate (mg/L)", ge=0.0, le=100.0)
    temp_anomaly: float = Field(..., description="Anomalie thermique (°C)", ge=-50.0, le=50.0)
    thermal_oxygen_stress: float = Field(..., description="Indice de stress thermo-oxygène", ge=0.0, le=10.0)
    std_temp: float = Field(..., description="Écart-type de la température", ge=0.0, le=50.0)
    temporal_span: int = Field(..., description="Période temporelle (années)", ge=0, le=200)
    decimalLatitude: float = Field(..., description="Latitude", ge=-90.0, le=90.0)
    decimalLongitude: float = Field(..., description="Longitude", ge=-180.0, le=180.0)


class PredictionResponse(BaseModel):
    prediction_id: str = Field(default_factory=lambda: str(uuid4()))
    risk: str
    confidence: float = Field(ge=0.0, le=1.0)
    probabilities: dict[str, float] = {}
    proba_Faible: float = 0.0
    proba_Modere: float = 0.0
    proba_Eleve: float = 0.0
    target_risk_category: str = ""
    richesse_specifique: int = 0
    scientificName: str = ""
    class_field: str = Field(default="", alias="class")
    year: int = 0
    latitude: float = 0.0
    longitude: float = 0.0
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    species_list: list[SpeciesInfo] = []

    model_config = {"populate_by_name": True}


class BatchPredictionItem(BaseModel):
    row: int
    risk: str
    confidence: float
    probabilities: dict[str, float] = {}


class BatchPredictionResponse(BaseModel):
    processed_rows: int
    failed_rows: int
    risk_distribution: dict[str, int]
    avg_confidence: float
    predictions: list[BatchPredictionItem] = []


class ModelInfoResponse(BaseModel):
    features: list[str]
    classes: list[str]
    acc_train: float
    acc_test: float
    err_train: float
    err_test: float
    balanced_acc: float
    cv_mean: float
    cv_std: float
    auc_moyen: float
