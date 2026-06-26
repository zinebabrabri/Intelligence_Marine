import json
import threading
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier

from app.core.config import settings
from app.core.logger import logger


class ModelManager:
    _instance = None
    _lock = threading.Lock()

    def __new__(cls):
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = super().__new__(cls)
                    cls._instance._initialized = False
        return cls._instance

    def __init__(self):
        if self._initialized:
            return
        self._initialized = True
        self._model: RandomForestClassifier | None = None
        self._model_info: dict[str, Any] = {}
        self._loaded = False
        self._load_error: str | None = None

    def load(self) -> None:
        model_path = Path(settings.model_path)
        info_path = Path(settings.model_info_path)

        if not model_path.exists():
            self._load_error = f"Model file not found: {model_path}"
            logger.error(self._load_error)
            return

        if not info_path.exists():
            self._load_error = f"Model info file not found: {info_path}"
            logger.error(self._load_error)
            return

        try:
            self._model = joblib.load(str(model_path))
            with open(info_path, encoding="utf-8") as f:
                self._model_info = json.load(f)
            self._loaded = True
            logger.info("Model loaded successfully", extra={
                "features": self._model_info.get("features"),
                "classes": self._model_info.get("classes"),
                "n_total": self._model_info.get("n_total"),
            })
        except Exception as e:
            self._load_error = str(e)
            logger.error(f"Failed to load model: {e}")

    @property
    def is_loaded(self) -> bool:
        return self._loaded

    @property
    def load_error(self) -> str | None:
        return self._load_error

    def predict(self, features: list[float]) -> tuple[str, float]:
        if not self._loaded or self._model is None:
            raise RuntimeError("Model not loaded")
        X = np.array(features).reshape(1, -1)
        pred = self._model.predict(X)[0]
        probs = self._model.predict_proba(X)[0]
        confidence = float(np.max(probs))
        return str(pred), confidence

    def predict_proba(self, features: list[float]) -> dict[str, float]:
        if not self._loaded or self._model is None:
            raise RuntimeError("Model not loaded")
        X = np.array(features).reshape(1, -1)
        probs = self._model.predict_proba(X)[0]
        classes = self._model_info.get("classes", [])
        return {str(cls): float(prob) for cls, prob in zip(classes, probs)}

    def predict_batch(self, df: pd.DataFrame) -> list[dict[str, Any]]:
        if not self._loaded or self._model is None:
            raise RuntimeError("Model not loaded")
        features_list = self._model_info.get("features", [])
        missing = [f for f in features_list if f not in df.columns]
        if missing:
            raise ValueError(f"Missing features: {missing}")

        X = df[features_list].values
        preds = self._model.predict(X)
        probs = self._model.predict_proba(X)
        classes = self._model_info.get("classes", [])

        results = []
        for i, (pred, prob_row) in enumerate(zip(preds, probs)):
            results.append({
                "row": i,
                "risk": str(pred),
                "confidence": float(np.max(prob_row)),
                "probabilities": {str(cls): float(p) for cls, p in zip(classes, prob_row)},
            })
        return results

    def get_info(self) -> dict[str, Any]:
        return dict(self._model_info)

    def get_features(self) -> list[str]:
        return list(self._model_info.get("features", []))

    def get_classes(self) -> list[str]:
        return list(self._model_info.get("classes", []))

    def get_feature_importances(self) -> list[float]:
        if not self._loaded or self._model is None:
            raise RuntimeError("Model not loaded")
        return self._model.feature_importances_.tolist()
