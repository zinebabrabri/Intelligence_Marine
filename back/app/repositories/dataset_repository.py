from pathlib import Path
from typing import Any, Optional

import pandas as pd

from app.core.constants import DATASET_FILE
from app.core.exceptions import DatasetNotFoundError
from app.core.logger import logger


class DatasetRepository:
    def __init__(self, file_path: str | Path = DATASET_FILE):
        self.file_path = Path(file_path)
        self._df: Optional[pd.DataFrame] = None

    def load(self) -> pd.DataFrame:
        if self._df is not None:
            return self._df

        if not self.file_path.exists():
            raise DatasetNotFoundError()

        try:
            self._df = pd.read_csv(self.file_path, sep=None, engine="python")
            logger.info(f"Dataset loaded: {len(self._df)} rows, {len(self._df.columns)} columns")
            return self._df
        except Exception as e:
            raise DatasetNotFoundError() from e

    def reload(self) -> pd.DataFrame:
        self._df = None
        return self.load()

    def get_overview(self) -> dict[str, Any]:
        df = self.load()
        risk_counts = df["target_risk_category"].value_counts().to_dict() if "target_risk_category" in df.columns else {}
        return {
            "total_samples": len(df),
            "class_distribution": {
                str(k): int(v) for k, v in risk_counts.items()
            },
            "species_count": int(df["scientificName"].nunique()) if "scientificName" in df.columns else 0,
            "avg_oxygen": float(round(df["o2"].mean(), 2)),
            "avg_nitrate": float(round(df["nitrate"].mean(), 4)),
            "avg_ph": float(round(df["ph"].mean(), 2)),
            "avg_richesse": float(round(df["richesse_specifique"].mean(), 1)) if "richesse_specifique" in df.columns else 0,
        }

    def get_geodata(self) -> list[dict[str, Any]]:
        df = self.load()
        required = {"decimalLatitude", "decimalLongitude", "target_risk_category"}
        if not required.issubset(df.columns):
            required = {"decimalLatitude", "decimalLongitude"}
            if not required.issubset(df.columns):
                return []
            risk_col = "target_risk_category" if "target_risk_category" in df.columns else "risk_category"
            points = df[["decimalLatitude", "decimalLongitude"]].dropna().to_dict(orient="records")
            return [
                {"latitude": float(r["decimalLatitude"]), "longitude": float(r["decimalLongitude"]), "risk": ""}
                for r in points
            ]
        risk_col = "target_risk_category" if "target_risk_category" in df.columns else "risk_category"
        records = df[["decimalLatitude", "decimalLongitude", risk_col]].dropna().to_dict(orient="records")
        return [
            {
                "latitude": float(r["decimalLatitude"]),
                "longitude": float(r["decimalLongitude"]),
                "risk": str(r[risk_col]),
            }
            for r in records
        ]

    def get_nearest_display_info(self, latitude: float, longitude: float) -> dict[str, Any]:
        df = self.load()
        required = {"decimalLatitude", "decimalLongitude"}
        if not required.issubset(df.columns):
            return {}
        df_dist = (df["decimalLatitude"] - latitude) ** 2 + (df["decimalLongitude"] - longitude) ** 2
        idx = df_dist.idxmin()
        row = df.iloc[idx]
        return {
            "scientificName": str(row.get("scientificName", "")),
            "class": str(row.get("class", "")),
            "richesse_specifique": int(row.get("richesse_specifique", 0)) if pd.notna(row.get("richesse_specifique")) else 0,
            "year": int(row.get("year", 0)) if pd.notna(row.get("year")) else 0,
            "target_risk_category": str(row.get("target_risk_category", "")),
        }

    def get_nearby_species(
        self,
        latitude: float,
        longitude: float,
        n_neighbors: int = 20,
    ) -> list[dict[str, str]]:
        df = self.load()
        required = {"decimalLatitude", "decimalLongitude", "scientificName", "class"}
        if not required.issubset(df.columns):
            return []
        df_dist = (df["decimalLatitude"] - latitude) ** 2 + (df["decimalLongitude"] - longitude) ** 2
        nearest = df.iloc[df_dist.nsmallest(n_neighbors * 3).index]
        species = nearest.drop_duplicates(subset=["scientificName"]).head(n_neighbors)
        return [
            {
                "scientificName": str(r["scientificName"]),
                "class": str(r["class"]),
            }
            for _, r in species.iterrows()
        ]

    def get_nearby_observations(
        self,
        latitude: float,
        longitude: float,
        radius_deg: float = 3.0,
        limit: int = 30,
    ) -> list[dict[str, Any]]:
        df = self.load()
        required = {"decimalLatitude", "decimalLongitude", "scientificName"}
        if not required.issubset(df.columns):
            return []
        risk_col = "target_risk_category" if "target_risk_category" in df.columns else "risk_category"
        nearby = df[
            (df["decimalLatitude"].between(latitude - radius_deg, latitude + radius_deg))
            & (df["decimalLongitude"].between(longitude - radius_deg, longitude + radius_deg))
        ].head(limit)
        return [
            {
                "latitude": float(r["decimalLatitude"]),
                "longitude": float(r["decimalLongitude"]),
                "risk": str(r[risk_col]) if risk_col in r and pd.notna(r.get(risk_col)) else "",
                "scientific_name": str(r["scientificName"]),
                "ph": float(r["ph"]) if pd.notna(r.get("ph")) else None,
                "oxygen": float(r["o2"]) if pd.notna(r.get("o2")) else None,
                "nitrate": float(r["nitrate"]) if pd.notna(r.get("nitrate")) else None,
            }
            for _, r in nearby.iterrows()
        ]

    def query(
        self,
        page: int = 1,
        page_size: int = 50,
        sort_by: Optional[str] = None,
        sort_desc: bool = False,
        risk: Optional[str] = None,
        species: Optional[str] = None,
        search: Optional[str] = None,
    ) -> dict[str, Any]:
        df = self.load()

        risk_col = "target_risk_category" if "target_risk_category" in df.columns else "risk_category"
        if risk:
            df = df[df[risk_col] == risk]
        if species and "scientificName" in df.columns:
            df = df[df["scientificName"].str.contains(species, case=False, na=False)]
        if search:
            mask = df.astype(str).apply(lambda x: x.str.contains(search, case=False, na=False)).any(axis=1)
            df = df[mask]

        if sort_by and sort_by in df.columns:
            df = df.sort_values(by=sort_by, ascending=not sort_desc)

        total = len(df)
        total_pages = max(1, (total + page_size - 1) // page_size)
        page = max(1, min(page, total_pages)) if total > 0 else 1
        start = (page - 1) * page_size
        end = start + page_size

        items = df.iloc[start:end].to_dict(orient="records")
        items = [{k: (None if pd.isna(v) else v) for k, v in item.items()} for item in items]

        return {
            "items": items,
            "page": page,
            "page_size": page_size,
            "total": total,
            "total_pages": total_pages,
            "has_next": page < total_pages,
            "has_prev": page > 1,
        }
