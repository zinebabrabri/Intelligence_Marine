from pathlib import Path
from typing import Any

import pandas as pd

from app.core.exceptions import FileValidationError


def load_dataframe(file_path: str | Path) -> pd.DataFrame:
    path = Path(file_path)
    ext = path.suffix.lower()

    try:
        if ext == ".csv":
            return pd.read_csv(path)
        elif ext in (".xls", ".xlsx"):
            return pd.read_excel(path, engine="openpyxl")
        else:
            raise FileValidationError(f"Format de fichier non supporté: {ext}")
    except Exception as e:
        raise FileValidationError(f"Impossible de lire le fichier: {e}")


def validate_dataframe(df: pd.DataFrame, required_columns: list[str]) -> pd.DataFrame:
    missing = [c for c in required_columns if c not in df.columns]
    if missing:
        raise FileValidationError(
            f"Colonnes obligatoires manquantes: {', '.join(missing)}"
        )
    return df[required_columns]


def safe_convert_row(row: dict[str, Any]) -> dict[str, Any]:
    return {k: (None if pd.isna(v) else v) for k, v in row.items()}
