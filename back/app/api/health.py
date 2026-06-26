from fastapi import APIRouter

from app.core.config import settings
from app.model import model_manager

router = APIRouter(tags=["Santé"])


@router.get("/health", summary="Vérification de l'état de l'API")
async def health_check():
    return {
        "status": "healthy",
        "app": settings.app_name,
        "version": settings.app_version,
        "model_loaded": model_manager.is_loaded,
    }
