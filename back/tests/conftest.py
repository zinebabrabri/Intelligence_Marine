import json
import os
import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.core.constants import PREDICTIONS_FILE, REPORTS_FILE, AUDIT_LOGS_FILE


@pytest.fixture(autouse=True)
def reset_storage():
    for f in [PREDICTIONS_FILE, REPORTS_FILE, AUDIT_LOGS_FILE]:
        f.parent.mkdir(parents=True, exist_ok=True)
        with open(f, "w") as fp:
            json.dump([], fp)
    yield


@pytest.fixture
def client():
    from main import app

    with TestClient(app) as c:
        yield c
