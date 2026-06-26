import pytest
from pydantic import ValidationError

from app.schemas.prediction import PredictionInput


def test_valid_input():
    data = {
        "ph": 7.8,
        "o2": 110,
        "nitrate": 0.12,
        "temp_anomaly": 1.8,
        "thermal_oxygen_stress": 0.45,
        "std_temp": 1.2,
        "temporal_span": 3,
        "decimalLatitude": 36.5,
        "decimalLongitude": -121.9,
    }
    obj = PredictionInput(**data)
    assert obj.ph == 7.8


def test_ph_out_of_range():
    with pytest.raises(ValidationError):
        PredictionInput(
            ph=25,
            o2=110,
            nitrate=0.12,
            temp_anomaly=1.8,
            thermal_oxygen_stress=0.45,
            std_temp=1.2,
            temporal_span=3,
            decimalLatitude=36.5,
            decimalLongitude=-121.9,
        )


def test_latitude_out_of_range():
    with pytest.raises(ValidationError):
        PredictionInput(
            ph=7.8,
            o2=110,
            nitrate=0.12,
            temp_anomaly=1.8,
            thermal_oxygen_stress=0.45,
            std_temp=1.2,
            temporal_span=3,
            decimalLatitude=100,
            decimalLongitude=-121.9,
        )


def test_temporal_span_out_of_range():
    with pytest.raises(ValidationError):
        PredictionInput(
            ph=7.8,
            o2=110,
            nitrate=0.12,
            temp_anomaly=1.8,
            thermal_oxygen_stress=0.45,
            std_temp=1.2,
            temporal_span=250,
            decimalLatitude=36.5,
            decimalLongitude=-121.9,
        )


def test_missing_fields():
    with pytest.raises(ValidationError):
        PredictionInput(ph=7.8)


def test_health_check(client):
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["model_loaded"] is True
