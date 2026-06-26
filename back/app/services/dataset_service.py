from typing import Any, Optional

from app.repositories.dataset_repository import DatasetRepository


class DatasetService:
    def __init__(self):
        self.repo = DatasetRepository()

    def query(
        self,
        page: int = 1,
        limit: int = 50,
        sort_by: Optional[str] = None,
        sort_desc: bool = False,
        risk: Optional[str] = None,
        species: Optional[str] = None,
        search: Optional[str] = None,
    ) -> dict[str, Any]:
        return self.repo.query(
            page=page,
            page_size=limit,
            sort_by=sort_by,
            sort_desc=sort_desc,
            risk=risk,
            species=species,
            search=search,
        )
