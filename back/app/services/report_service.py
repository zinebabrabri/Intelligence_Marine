from datetime import datetime, timezone
from io import BytesIO
from uuid import uuid4

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from app.core.constants import REPORTS_FILE
from app.core.logger import logger
from app.repositories.dataset_repository import DatasetRepository
from app.repositories.json_repository import JsonRepository
from app.schemas.reports import ReportGenerateResponse


class ReportService:
    def __init__(self):
        self.dataset_repo = DatasetRepository()
        self.repo = JsonRepository(REPORTS_FILE)

    def generate_pdf(self, title: str = "ECO RISK AI - Rapport d'Analyse") -> tuple[bytes, ReportGenerateResponse]:
        overview = self.dataset_repo.get_overview()
        import json
        from app.model import model_manager

        model_info = model_manager.get_info()

        buffer = BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=A4, title=title)
        styles = getSampleStyleSheet()
        elements = []

        elements.append(Paragraph(title, styles["Title"]))
        elements.append(Spacer(1, 12 * mm))

        elements.append(Paragraph("Résumé des Prédictions", styles["Heading2"]))
        elements.append(Spacer(1, 6 * mm))

        dist = overview["class_distribution"]
        dist_data = [["Classe", "Nombre d'échantillons"]]
        for cls, count in dist.items():
            dist_data.append([cls, str(count)])
        dist_table = Table(dist_data, colWidths=[120*mm, 80*mm])
        dist_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.Color(0, 0.4, 0.2)),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 10),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ]))
        elements.append(dist_table)
        elements.append(Spacer(1, 8 * mm))

        elements.append(Paragraph("Statistiques du Jeu de Données", styles["Heading2"]))
        elements.append(Spacer(1, 6 * mm))

        stats_data = [
            ["Métrique", "Valeur"],
            ["Total échantillons", str(overview["total_samples"])],
            ["Nombre d'espèces", str(overview["species_count"])],
            ["Oxygène moyen", f"{overview['avg_oxygen']} mg/L"],
            ["Nitrate moyen", f"{overview['avg_nitrate']} mg/L"],
            ["pH moyen", f"{overview['avg_ph']}"],
        ]
        stats_table = Table(stats_data, colWidths=[120*mm, 80*mm])
        stats_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.Color(0, 0.4, 0.2)),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 10),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ]))
        elements.append(stats_table)
        elements.append(Spacer(1, 8 * mm))

        elements.append(Paragraph("Métriques du Modèle", styles["Heading2"]))
        elements.append(Spacer(1, 6 * mm))

        model_data = [
            ["Métrique", "Valeur"],
            ["Accuracy (train)", f"{model_info.get('acc_train', 0):.2%}"],
            ["Accuracy (test)", f"{model_info.get('acc_test', 0):.2%}"],
            ["CV Moyenne", f"{model_info.get('cv_mean', 0):.2%}"],
            ["Écart-type CV", f"{model_info.get('cv_std', 0):.2%}"],
            ["Balanced Accuracy", f"{model_info.get('balanced_acc', 0):.2%}"],
            ["AUC Moyen", f"{model_info.get('auc_moyen', 0):.2%}"],
        ]
        model_table = Table(model_data, colWidths=[120*mm, 80*mm])
        model_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.Color(0, 0.2, 0.4)),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 10),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ]))
        elements.append(model_table)
        elements.append(Spacer(1, 8 * mm))

        elements.append(Paragraph(f"Rapport généré le {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}", styles["Normal"]))

        doc.build(elements)
        pdf_bytes = buffer.getvalue()

        report_id = str(uuid4())
        filename = f"rapport_{report_id[:8]}.pdf"
        report_meta = {
            "report_id": report_id,
            "title": title,
            "filename": filename,
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "file_size_bytes": len(pdf_bytes),
        }
        self.repo.create(report_meta)

        logger.info("PDF report generated", extra={
            "report_id": report_id,
            "file_size": len(pdf_bytes),
        })

        response = ReportGenerateResponse(
            report_id=report_id,
            title=title,
            filename=filename,
            generated_at=report_meta["generated_at"],
            file_size_bytes=len(pdf_bytes),
        )

        return pdf_bytes, response
