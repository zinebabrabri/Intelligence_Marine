from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from app.core.exceptions import EcoRiskError
from app.schemas.reports import ReportGenerateRequest, ReportGenerateResponse
from app.services.report_service import ReportService

router = APIRouter(prefix="/reports", tags=["Rapports"])
service = ReportService()


@router.post(
    "/generate",
    summary="Générer un rapport PDF",
    description="Génère un rapport PDF complet incluant le résumé des prédictions, les statistiques et les métriques du modèle.",
)
async def generate_report(request: ReportGenerateRequest = ReportGenerateRequest()):
    try:
        pdf_bytes, meta = service.generate_pdf(title=request.title)
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f'attachment; filename="{meta.filename}"',
                "X-Report-Id": meta.report_id,
                "X-File-Size": str(meta.file_size_bytes),
            },
        )
    except EcoRiskError as e:
        raise HTTPException(status_code=e.status_code, detail={"code": e.code, "message": e.message})
