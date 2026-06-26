from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

import pandas as pd

from app.core.constants import PREDICTIONS_FILE, PREDICTION_FEATURES
from app.core.exceptions import InvalidInputError, ModelNotLoadedError
from app.core.logger import logger
from app.model import model_manager
from app.repositories.dataset_repository import DatasetRepository
from app.repositories.json_repository import JsonRepository
from app.schemas.prediction import (
    BatchPredictionResponse,
    PredictionInput,
    PredictionResponse,
    SpeciesInfo,
)
from app.utils.dataframe import load_dataframe, validate_dataframe
from app.utils.export import export_predictions_to_csv
from app.utils.statistics import compute_distribution
from app.utils.validators import validate_upload_filename


class PredictionService:
    def __init__(self):
        self.repo = JsonRepository(PREDICTIONS_FILE)
        self.dataset_repo = DatasetRepository()

    def _compute_feature_contributions(
        self, features: list[float], feature_names: list[str]
    ) -> list[dict[str, Any]]:
        try:
            importances = model_manager.get_feature_importances()
        except RuntimeError:
            return []
        max_imp = max(importances) if importances else 1
        results = []
        for feat_name, feat_value, importance in zip(feature_names, features, importances):
            norm_imp = importance / max_imp if max_imp > 0 else 0
            contribution = abs(feat_value) * norm_imp * 0.01
            results.append({
                "feature": feat_name,
                "importance": round(float(importance), 4),
                "value": round(float(feat_value), 4),
                "contribution": round(float(contribution), 4),
            })
        results.sort(key=lambda x: x["contribution"], reverse=True)
        return results

    def _lookup_display_info(self, latitude: float, longitude: float) -> dict[str, Any]:
        try:
            return self.dataset_repo.get_nearest_display_info(latitude, longitude)
        except Exception:
            return {
                "scientificName": "",
                "class": "",
                "richesse_specifique": 0,
                "year": 0,
                "target_risk_category": "",
            }

    def predict_single(self, input_data: PredictionInput) -> PredictionResponse:
        if not model_manager.is_loaded:
            raise ModelNotLoadedError()

        features = [
            input_data.ph,
            input_data.o2,
            input_data.nitrate,
            input_data.temp_anomaly,
            input_data.thermal_oxygen_stress,
            input_data.std_temp,
            input_data.temporal_span,
            input_data.decimalLatitude,
            input_data.decimalLongitude,
        ]

        risk, confidence = model_manager.predict(features)
        probabilities = model_manager.predict_proba(features)

        display = self._lookup_display_info(
            input_data.decimalLatitude, input_data.decimalLongitude
        )

        nearby = self.dataset_repo.get_nearby_species(
            input_data.decimalLatitude, input_data.decimalLongitude
        )
        species_list = [SpeciesInfo(**s) for s in nearby]

        response = PredictionResponse(
            risk=risk,
            confidence=confidence,
            probabilities=probabilities,
            proba_Faible=probabilities.get("Faible", 0.0),
            proba_Modere=probabilities.get("Modéré", 0.0),
            proba_Eleve=probabilities.get("Élevé", 0.0),
            target_risk_category=risk,
            richesse_specifique=display.get("richesse_specifique", 0),
            scientificName=display.get("scientificName", ""),
            class_field=display.get("class", ""),
            year=display.get("year", 0),
            latitude=input_data.decimalLatitude,
            longitude=input_data.decimalLongitude,
            species_list=species_list,
        )

        record = response.model_dump(by_alias=False)
        record["input_features"] = input_data.model_dump()
        self.repo.create(record)

        logger.info("Prediction created", extra={
            "prediction_id": response.prediction_id,
            "risk": risk,
            "confidence": confidence,
        })

        return response

    def predict_batch(self, file_content: bytes, filename: str) -> BatchPredictionResponse:
        if not model_manager.is_loaded:
            raise ModelNotLoadedError()

        safe_name = validate_upload_filename(filename)
        tmp_path = f"/tmp/{uuid4()}_{safe_name}"
        with open(tmp_path, "wb") as f:
            f.write(file_content)

        try:
            df = load_dataframe(tmp_path)
        finally:
            import os
            os.remove(tmp_path)

        df = validate_dataframe(df, PREDICTION_FEATURES)

        results = model_manager.predict_batch(df)

        risks = [r["risk"] for r in results]
        confidences = [r["confidence"] for r in results]
        risk_dist = compute_distribution(risks)

        processed = len(results)
        avg_conf = round(sum(confidences) / len(confidences), 4) if confidences else 0.0

        predictions_out = []
        for r in results:
            row_data = df.iloc[r["row"]].to_dict()
            pred_record = {
                "prediction_id": str(uuid4()),
                "risk": r["risk"],
                "confidence": r["confidence"],
                "probabilities": r["probabilities"],
                "input_features": {k: float(v) if isinstance(v, (int, float)) else v for k, v in row_data.items()},
                "timestamp": datetime.now(timezone.utc).isoformat(),
            }
            predictions_out.append(pred_record)
            self.repo.create(pred_record)

        export_path = f"/tmp/batch_predictions_{uuid4()}.csv"
        export_predictions_to_csv(predictions_out, export_path)

        logger.info("Batch prediction completed", extra={
            "processed": processed,
            "risk_distribution": risk_dist,
            "avg_confidence": avg_conf,
        })

        return BatchPredictionResponse(
            processed_rows=processed,
            failed_rows=0,
            risk_distribution=risk_dist,
            avg_confidence=avg_conf,
            predictions=[
                {"row": i + 1, "risk": r["risk"], "confidence": r["confidence"], "probabilities": r["probabilities"]}
                for i, r in enumerate(results)
            ],
        )

    def get_model_info(self) -> dict[str, Any]:
        return model_manager.get_info()
