from unittest.mock import MagicMock, patch

import pytest
from fastapi import Response
from fastapi.testclient import TestClient

from backend import auth
from backend.main import app


def test_registration_is_disabled_in_production(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.delenv("PUBLIC_REGISTRATION_ENABLED", raising=False)
    monkeypatch.setenv("PUBLIC_ORIGIN", "https://example.com")
    with TestClient(app) as client:
        response = client.post(
            "/api/auth/register",
            headers={"Origin": "https://example.com"},
            json={"email": "test@example.com", "password": "test-password-123"},
        )
    assert response.status_code == 403
    assert response.json()["detail"] == "Public registration is disabled."


def test_registration_can_be_explicitly_enabled(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("PUBLIC_REGISTRATION_ENABLED", "1")
    engine = MagicMock()
    connection = engine.begin.return_value.__enter__.return_value
    connection.execute.return_value.mappings.return_value.one.return_value = {
        "id": 123, "email": "test@example.com",
    }
    with patch.object(auth, "get_engine", return_value=engine):
        result = auth.register(auth.Credentials(email="test@example.com", password="test-password-123"))
    assert result["id"] == 123


@pytest.mark.parametrize(
    ("environment", "expected_secure"),
    [("development", False), ("production", True)],
)
def test_login_cookie_security(monkeypatch, environment, expected_secure):
    monkeypatch.setenv("APP_ENV", environment)
    engine = MagicMock()
    connection = engine.begin.return_value.__enter__.return_value
    connection.execute.return_value.mappings.return_value.first.return_value = {
        "id": 123,
        "email": "test@example.com",
        "password_hash": "simulated-hash",
    }
    credentials = auth.Credentials(email="test@example.com", password="test-password-123")
    response = Response()
    with (
        patch.object(auth, "get_engine", return_value=engine),
        patch.object(auth, "verify_password", return_value=True),
    ):
        result = auth.login(credentials, response)
    cookie = response.headers["set-cookie"].lower()
    assert result["id"] == 123
    assert "httponly" in cookie
    assert ("; secure" in cookie) is expected_secure
