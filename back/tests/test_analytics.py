def test_analytics_overview(client):
    response = client.get("/api/v1/analytics/overview")
    assert response.status_code == 200
    data = response.json()
    assert data["total_samples"] > 0
    assert "class_distribution" in data
    assert "avg_oxygen" in data
    assert "avg_nitrate" in data


def test_analytics_map(client):
    response = client.get("/api/v1/analytics/map")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    if data:
        assert "latitude" in data[0]
        assert "longitude" in data[0]
        assert "risk" in data[0]


def test_analytics_geojson(client):
    response = client.get("/api/v1/analytics/geojson")
    assert response.status_code == 200
    data = response.json()
    assert data["type"] == "FeatureCollection"
    assert "features" in data
