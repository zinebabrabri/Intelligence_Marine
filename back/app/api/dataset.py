from fastapi import APIRouter, HTTPException, Query

from app.core.exceptions import EcoRiskError
from app.schemas.dataset import PaginatedResponse
from app.services.dataset_service import DatasetService

router = APIRouter(prefix="/dataset", tags=["Jeu de données"])
service = DatasetService()


@router.get(
    "",
    response_model=PaginatedResponse,
    summary="Recherche dans le jeu de données",
    description="Recherche, filtre et pagine à travers le jeu de données.",
)
async def query_dataset(
    page: int = Query(1, ge=1, description="Numéro de page"),
    limit: int = Query(50, ge=1, le=500, description="Nombre d'éléments par page"),
    sort_by: str = Query(None, description="Colonne de tri"),
    sort_desc: bool = Query(False, description="Tri descendant"),
    risk: str = Query(None, description="Filtrer par catégorie de risque"),
    species: str = Query(None, description="Filtrer par nom d'espèce"),
    search: str = Query(None, description="Recherche texte libre"),
):
    try:
        return service.query(
            page=page,
            limit=limit,
            sort_by=sort_by,
            sort_desc=sort_desc,
            risk=risk,
            species=species,
            search=search,
        )
    except EcoRiskError as e:
        raise HTTPException(status_code=e.status_code, detail={"code": e.code, "message": e.message})
