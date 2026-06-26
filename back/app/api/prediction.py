from fastapi import APIRouter, File, UploadFile, HTTPException

from app.core.exceptions import EcoRiskError
from app.schemas.prediction import (
    BatchPredictionResponse,
    ModelInfoResponse,
    PredictionInput,
    PredictionResponse,
)
from app.services.prediction_service import PredictionService

router = APIRouter(prefix="/predictions", tags=["Prédictions"])
service = PredictionService()


@router.post(
    "",
    response_model=PredictionResponse,
    summary="Prédiction environnementale",
    description="Effectue une prédiction du risque environnemental à partir des caractéristiques fournies.",
)
async def create_prediction(input_data: PredictionInput):
    try:
        return service.predict_single(input_data)
    except EcoRiskError as e:
        raise HTTPException(status_code=e.status_code, detail={"code": e.code, "message": e.message})


@router.post(
    "/batch",
    response_model=BatchPredictionResponse,
    summary="Prédiction par lot",
    description="Effectue des prédictions sur un lot de données à partir d'un fichier CSV ou Excel.",
)
async def batch_prediction(file: UploadFile = File(...)):
    content = await file.read()
    try:
        return service.predict_batch(content, file.filename or "upload.csv")
    except EcoRiskError as e:
        raise HTTPException(status_code=e.status_code, detail={"code": e.code, "message": e.message})


@router.get(
    "/model/info",
    response_model=ModelInfoResponse,
    summary="Information du modèle",
    description="Retourne les métriques et informations du modèle de prédiction.",
)
async def model_info():
    info = service.get_model_info()
    return ModelInfoResponse(**info)
