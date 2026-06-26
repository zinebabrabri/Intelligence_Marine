from fastapi import APIRouter

from app.schemas.analytics import GeoPoint, OverviewResponse
from app.services.analytics_service import AnalyticsService

router = APIRouter(prefix="/analytics", tags=["Analytiques"])
service = AnalyticsService()


@router.get(
    "/overview",
    response_model=OverviewResponse,
    summary="Aperçu des données",
    description="Retourne un aperçu statistique de l'ensemble du jeu de données.",
)
async def overview():
    data = service.get_overview()
    return OverviewResponse(**data)


@router.get(
    "/map",
    response_model=list[GeoPoint],
    summary="Données géospatiales",
    description="Retourne les données géospatiales avec les risques associés.",
)
async def map_data():
    return service.get_geodata()


@router.get(
    "/geojson",
    summary="Export GeoJSON",
    description="Retourne les données au format GeoJSON compatible avec les outils SIG.",
)
async def geojson_export():
    return service.get_geojson()
