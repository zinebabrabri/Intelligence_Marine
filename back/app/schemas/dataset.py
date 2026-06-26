from typing import Any, Optional

from pydantic import BaseModel, Field


class DatasetQueryParams(BaseModel):
    page: int = Field(default=1, ge=1)
    limit: int = Field(default=50, ge=1, le=500)
    sort_by: Optional[str] = None
    sort_desc: bool = False
    risk: Optional[str] = None
    species: Optional[str] = None
    search: Optional[str] = None


class PaginatedResponse(BaseModel):
    items: list[dict[str, Any]]
    page: int
    page_size: int
    total: int
    total_pages: int
    has_next: bool
    has_prev: bool
