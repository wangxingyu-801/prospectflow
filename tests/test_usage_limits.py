from unittest.mock import MagicMock, patch
from uuid import UUID

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from backend.auth import current_user
from backend.main import app
from backend.usage_limits import reserve_on_connection


def connection_with_counts(personal, total):
    connection = MagicMock()
    connection.execute.return_value.mappings.return_value.one.return_value = {
        "personal": personal, "total": total,
    }
    return connection


def test_usage_reservation_is_serialized_and_saved():
    connection = connection_with_counts(4, 9)
    reserve_on_connection(connection, 123, "search")
    calls = connection.execute.call_args_list
    assert "pg_advisory_xact_lock" in str(calls[0].args[0])
    assert "INSERT INTO api_usage" in str(calls[-1].args[0])
    assert calls[-1].args[1] == {"user_id": 123, "category": "search"}


@pytest.mark.parametrize("personal,total", [(5, 5), (0, 10)])
def test_limits_reject_without_recording(personal, total):
    connection = connection_with_counts(personal, total)
    with pytest.raises(HTTPException) as error:
        reserve_on_connection(connection, 123, "gemini")
    assert error.value.status_code == 429
    assert len(connection.execute.call_args_list) == 2


def test_extraction_respects_gemini_limit_before_provider_call():
    app.dependency_overrides[current_user] = lambda: {"id": 123}
    try:
        with TestClient(app) as client, \
             patch("backend.main.job_store.get") as get_job, \
             patch("backend.main.reserve", side_effect=HTTPException(429, "limit")), \
             patch("backend.main.extract_companies") as extract:
            get_job.return_value.status = "succeeded"
            get_job.return_value.sources = []
            result = client.post(f"/api/discovery/jobs/{UUID(int=1)}/extract")
            assert result.status_code == 429
            extract.assert_not_called()
    finally:
        app.dependency_overrides.clear()


def test_email_generation_respects_gemini_limit_before_provider_call(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    app.dependency_overrides[current_user] = lambda: {"id": 123}
    engine = MagicMock()
    connection = engine.connect.return_value.__enter__.return_value
    connection.execute.return_value.mappings.return_value.first.return_value = {"name": "Test"}
    try:
        with TestClient(app) as client, \
             patch("backend.email_drafts.create_database_engine", return_value=engine), \
             patch("backend.email_drafts.reserve", side_effect=HTTPException(429, "limit")), \
             patch("backend.email_drafts.read_gemini_json") as provider:
            result = client.post("/api/companies/1/drafts/generate", json={"offering": "test"})
            assert result.status_code == 429
            provider.assert_not_called()
    finally:
        app.dependency_overrides.clear()


def test_registration_feature_flag_is_disabled_by_default(monkeypatch):
    from backend.auth import Credentials, register
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.delenv("PUBLIC_REGISTRATION_ENABLED", raising=False)
    with pytest.raises(HTTPException) as error:
        register(Credentials(email="user@example.com", password="long-enough-password"))
    assert error.value.status_code == 403
