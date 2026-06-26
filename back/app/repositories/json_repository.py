import json
import threading
from pathlib import Path
from typing import Any, Optional

from app.core.logger import logger


class JsonRepository:
    def __init__(self, file_path: str | Path):
        self.file_path = Path(file_path)
        self._lock = threading.Lock()
        self._ensure_file()

    def _ensure_file(self) -> None:
        self.file_path.parent.mkdir(parents=True, exist_ok=True)
        if not self.file_path.exists():
            with open(self.file_path, "w", encoding="utf-8") as f:
                json.dump([], f)

    def _read(self) -> list[dict[str, Any]]:
        with open(self.file_path, "r", encoding="utf-8") as f:
            return json.load(f)

    def _write(self, data: list[dict[str, Any]]) -> None:
        tmp_path = self.file_path.with_suffix(".tmp")
        with open(tmp_path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        tmp_path.replace(self.file_path)

    def create(self, item: dict[str, Any]) -> dict[str, Any]:
        with self._lock:
            data = self._read()
            data.append(item)
            self._write(data)
        return item

    def read(self, item_id: str, id_field: str = "id") -> Optional[dict[str, Any]]:
        data = self._read()
        for item in data:
            if item.get(id_field) == item_id:
                return item
        return None

    def update(self, item_id: str, updates: dict[str, Any], id_field: str = "id") -> Optional[dict[str, Any]]:
        with self._lock:
            data = self._read()
            for item in data:
                if item.get(id_field) == item_id:
                    item.update(updates)
                    self._write(data)
                    return item
        return None

    def delete(self, item_id: str, id_field: str = "id") -> bool:
        with self._lock:
            data = self._read()
            new_data = [item for item in data if item.get(id_field) != item_id]
            if len(new_data) == len(data):
                return False
            self._write(new_data)
        return True

    def list_all(self) -> list[dict[str, Any]]:
        return self._read()

    def paginate(
        self,
        page: int = 1,
        page_size: int = 50,
        sort_by: Optional[str] = None,
        sort_desc: bool = False,
        filters: Optional[dict[str, Any]] = None,
        search: Optional[str] = None,
        search_fields: Optional[list[str]] = None,
    ) -> dict[str, Any]:
        data = self._read()

        if filters:
            for key, value in filters.items():
                if value is not None:
                    data = [item for item in data if item.get(key) == value]

        if search and search_fields:
            search_lower = search.lower()
            data = [
                item
                for item in data
                if any(
                    search_lower in str(item.get(field, "")).lower()
                    for field in search_fields
                )
            ]

        if sort_by:
            data.sort(key=lambda x: x.get(sort_by, ""), reverse=sort_desc)

        total = len(data)
        total_pages = max(1, (total + page_size - 1) // page_size)
        page = max(1, min(page, total_pages)) if total > 0 else 1
        start = (page - 1) * page_size
        end = start + page_size
        items = data[start:end]

        return {
            "items": items,
            "page": page,
            "page_size": page_size,
            "total": total,
            "total_pages": total_pages,
            "has_next": page < total_pages,
            "has_prev": page > 1,
        }

    def count(self) -> int:
        return len(self._read())
