def test_dataset_list(client):
    response = client.get("/api/v1/dataset")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "page" in data
    assert "total" in data
    assert "total_pages" in data
    assert len(data["items"]) > 0


def test_dataset_pagination(client):
    response = client.get("/api/v1/dataset?page=1&limit=10")
    assert response.status_code == 200
    data = response.json()
    assert data["page"] == 1
    assert data["page_size"] == 10
    assert len(data["items"]) <= 10


def test_dataset_filter_risk(client):
    response = client.get("/api/v1/dataset?risk=Faible")
    assert response.status_code == 200
    data = response.json()
    for item in data["items"]:
        assert item["target_risk_category"] == "Faible"


def test_dataset_filter_species(client):
    response = client.get("/api/v1/dataset?species=Anthozoa")
    assert response.status_code == 200
    data = response.json()
    for item in data["items"]:
        assert "Anthozoa" in item["scientificName"]


def test_dataset_search(client):
    response = client.get('/api/v1/dataset?search=Anthozoa')
    assert response.status_code == 200
    data = response.json()
    assert len(data["items"]) > 0
