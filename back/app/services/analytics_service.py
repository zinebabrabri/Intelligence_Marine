from app.repositories.dataset_repository import DatasetRepository


class AnalyticsService:
    def __init__(self):
        self.dataset_repo = DatasetRepository()

    def get_overview(self) -> dict:
        return self.dataset_repo.get_overview()

    def get_geodata(self) -> list[dict]:
        return self.dataset_repo.get_geodata()

    def get_geojson(self) -> dict:
        points = self.get_geodata()
        features = []
        for pt in points:
            features.append({
                "type": "Feature",
                "geometry": {
                    "type": "Point",
                    "coordinates": [pt["longitude"], pt["latitude"]],
                },
                "properties": {
                    "risk": pt["risk"],
                },
            })
        return {
            "type": "FeatureCollection",
            "features": features,
        }
