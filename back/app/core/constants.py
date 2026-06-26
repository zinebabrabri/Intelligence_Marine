from pathlib import Path

APP_NAME = "ECO RISK AI"
API_PREFIX = "/api/v1"

PREDICTION_FEATURES = [
    "ph",
    "o2",
    "nitrate",
    "temp_anomaly",
    "thermal_oxygen_stress",
    "std_temp",
    "temporal_span",
    "decimalLatitude",
    "decimalLongitude",
]

RISK_CLASSES = ["Faible", "Modéré", "Élevé"]

PH_MIN = 0.0
PH_MAX = 14.0
O2_MIN = 0.0
O2_MAX = 500.0
NITRATE_MIN = 0.0
NITRATE_MAX = 100.0
TEMP_ANOMALY_MIN = -50.0
TEMP_ANOMALY_MAX = 50.0
THERMAL_OXYGEN_STRESS_MIN = 0.0
THERMAL_OXYGEN_STRESS_MAX = 10.0
STD_TEMP_MIN = 0.0
STD_TEMP_MAX = 50.0
TEMPORAL_SPAN_MIN = 0
TEMPORAL_SPAN_MAX = 200
LATITUDE_MIN = -90.0
LATITUDE_MAX = 90.0
LONGITUDE_MIN = -180.0
LONGITUDE_MAX = 180.0

DEFAULT_PAGE_SIZE = 50
MAX_PAGE_SIZE = 500

ALLOWED_UPLOAD_EXTENSIONS = {".csv", ".xls", ".xlsx"}

BASE_DIR = Path(__file__).parent.parent
STORAGE_DIR = BASE_DIR / "storage"
MODEL_DIR = BASE_DIR / "model"
UPLOADS_DIR = STORAGE_DIR / "uploads"
PREDICTIONS_FILE = STORAGE_DIR / "predictions.json"
REPORTS_FILE = STORAGE_DIR / "reports.json"
AUDIT_LOGS_FILE = STORAGE_DIR / "audit_logs.json"
DATASET_FILE = UPLOADS_DIR / "DATASET_INTERFACE.xls"
