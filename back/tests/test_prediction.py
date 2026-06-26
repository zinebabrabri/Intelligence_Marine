import pytest


def test_prediction_single_success(client):
    payload = {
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
    response = client.post("/api/v1/predictions", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "prediction_id" in data
    assert data["risk"] in ["Faible", "Modéré", "Élevé"]
    assert 0.0 <= data["confidence"] <= 1.0
    assert "timestamp" in data


def test_prediction_invalid_ph(client):
    payload = {
        "ph": 25,
        "o2": 110,
        "nitrate": 0.12,
        "temp_anomaly": 1.8,
        "thermal_oxygen_stress": 0.45,
        "std_temp": 1.2,
        "temporal_span": 3,
        "decimalLatitude": 36.5,
        "decimalLongitude": -121.9,
    }
    response = client.post("/api/v1/predictions", json=payload)
    assert response.status_code == 422


def test_prediction_invalid_latitude(client):
    payload = {
        "ph": 7.8,
        "o2": 110,
        "nitrate": 0.12,
        "temp_anomaly": 1.8,
        "thermal_oxygen_stress": 0.45,
        "std_temp": 1.2,
        "temporal_span": 3,
        "decimalLatitude": 100,
        "decimalLongitude": -121.9,
    }
    response = client.post("/api/v1/predictions", json=payload)
    assert response.status_code == 422


def test_prediction_missing_field(client):
    payload = {
        "ph": 7.8,
        "o2": 110,
    }
    response = client.post("/api/v1/predictions", json=payload)
    assert response.status_code == 422


def test_model_info(client):
    response = client.get("/api/v1/predictions/model/info")
    assert response.status_code == 200
    data = response.json()
    assert "features" in data
    assert "classes" in data
    assert "acc_train" in data
    assert "acc_test" in data
    assert data["classes"] == ["Faible", "Modéré", "Élevé"]


def test_batch_prediction_csv(client):
    import io

    csv_content = b"ph,o2,nitrate,temp_anomaly,thermal_oxygen_stress,std_temp,temporal_span,decimalLatitude,decimalLongitude\n7.8,110,0.12,1.8,0.45,1.2,3,36.5,-121.9\n8.0,200,0.05,0.5,0.1,0.8,5,34.0,-118.0\n"
    response = client.post(
        "/api/v1/predictions/batch",
        files={"file": ("test.csv", io.BytesIO(csv_content), "text/csv")},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["processed_rows"] == 2
    assert "risk_distribution" in data
    assert "avg_confidence" in data
