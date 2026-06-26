from pydantic import BaseModel, Field


class OverviewResponse(BaseModel):
    total_samples: int
    class_distribution: dict[str, int]
    species_count: int
    avg_oxygen: float
    avg_nitrate: float
    avg_ph: float
    avg_richesse: float


class GeoPoint(BaseModel):
    latitude: float
    longitude: float
    risk: str


class MapResponse(BaseModel):
    type: str = "FeatureCollection"
    features: list[dict] = Field(default_factory=list)
