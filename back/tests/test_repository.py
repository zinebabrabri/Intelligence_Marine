import json
import tempfile
from pathlib import Path

import pytest

from app.repositories.json_repository import JsonRepository


@pytest.fixture
def repo():
    with tempfile.NamedTemporaryFile(mode="w", suffix=".json", delete=False) as f:
        json.dump([], f)
        tmp = Path(f.name)
    repo = JsonRepository(tmp)
    yield repo
    tmp.unlink(missing_ok=True)


def test_create(repo):
    item = {"id": "1", "name": "test"}
    result = repo.create(item)
    assert result == item
    assert repo.count() == 1


def test_read(repo):
    repo.create({"id": "1", "name": "test"})
    item = repo.read("1")
    assert item is not None
    assert item["name"] == "test"


def test_read_not_found(repo):
    item = repo.read("nonexistent")
    assert item is None


def test_update(repo):
    repo.create({"id": "1", "name": "test"})
    updated = repo.update("1", {"name": "updated"})
    assert updated is not None
    assert updated["name"] == "updated"


def test_delete(repo):
    repo.create({"id": "1", "name": "test"})
    assert repo.delete("1") is True
    assert repo.count() == 0


def test_delete_not_found(repo):
    assert repo.delete("nonexistent") is False


def test_paginate(repo):
    for i in range(10):
        repo.create({"id": str(i), "value": i})
    result = repo.paginate(page=1, page_size=3)
    assert len(result["items"]) == 3
    assert result["total"] == 10
    assert result["total_pages"] == 4
    assert result["has_next"] is True
    assert result["has_prev"] is False


def test_paginate_last_page(repo):
    for i in range(5):
        repo.create({"id": str(i), "value": i})
    result = repo.paginate(page=2, page_size=3)
    assert len(result["items"]) == 2
    assert result["has_next"] is False
