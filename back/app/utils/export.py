from pathlib import Path
from typing import Any

import pandas as pd


def export_predictions_to_csv(predictions: list[dict[str, Any]], output_path: str | Path) -> Path:
    output = Path(output_path)
    df = pd.DataFrame(predictions)
    df.to_csv(output, index=False)
    return output


def export_predictions_to_excel(predictions: list[dict[str, Any]], output_path: str | Path) -> Path:
    output = Path(output_path)
    df = pd.DataFrame(predictions)
    df.to_excel(output, index=False, engine="openpyxl")
    return output
