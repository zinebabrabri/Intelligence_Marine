def test_generate_report(client):
    response = client.post("/api/v1/reports/generate", json={
        "title": "Test Report",
        "include_charts": True,
        "include_statistics": True,
        "include_model_metrics": True,
    })
    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    assert response.headers.get("X-Report-Id") is not None
    assert len(response.content) > 0


def test_generate_report_default(client):
    response = client.post("/api/v1/reports/generate", json={})
    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    assert len(response.content) > 0
