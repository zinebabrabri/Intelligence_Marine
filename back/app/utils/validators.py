from pathlib import Path

from app.core.constants import ALLOWED_UPLOAD_EXTENSIONS
from app.core.exceptions import FileValidationError, InvalidInputError


def validate_upload_filename(filename: str) -> str:
    sanitized = Path(filename).name
    ext = Path(sanitized).suffix.lower()
    if ext not in ALLOWED_UPLOAD_EXTENSIONS:
        raise FileValidationError(
            f"Extension non autorisée: {ext}. Extensions autorisées: {', '.join(ALLOWED_UPLOAD_EXTENSIONS)}"
        )
    return sanitized


def validate_upload_file_size(file_size: int, max_mb: int = 50) -> None:
    max_bytes = max_mb * 1024 * 1024
    if file_size > max_bytes:
        raise FileValidationError(
            f"Fichier trop volumineux: {file_size / 1024 / 1024:.1f} Mo. Maximum: {max_mb} Mo"
        )


def validate_dataset_schema(columns: list[str]) -> list[str]:
    from app.core.constants import PREDICTION_FEATURES

    missing = [f for f in PREDICTION_FEATURES if f not in columns]
    if missing:
        raise InvalidInputError(
            f"Colonnes obligatoires manquantes dans le fichier: {', '.join(missing)}"
        )
    return columns
