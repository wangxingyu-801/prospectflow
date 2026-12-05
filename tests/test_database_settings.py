from unittest.mock import patch

import pytest
import certifi

from backend.database import create_database_engine


@pytest.fixture(autouse=True)
def clear_database_url(monkeypatch):
    monkeypatch.delenv("DATABASE_URL", raising=False)


def test_neon_url_uses_psycopg_and_verifies_tls_in_production(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "postgresql://test:secret@db.example.com/example?sslmode=require")
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.delenv("DATABASE_SSLROOTCERT", raising=False)
    with patch("backend.database.create_engine") as create_engine:
        create_database_engine()
    url = create_engine.call_args.args[0]
    assert url.drivername == "postgresql+psycopg"
    assert url.query["sslmode"] == "verify-full"
    assert url.query["sslrootcert"] == certifi.where()


def test_local_database_keeps_local_defaults(monkeypatch):
    monkeypatch.setenv("APP_ENV", "development")
    monkeypatch.setenv("DATABASE_PASSWORD", "test-password")
    for name in ("DATABASE_HOST", "DATABASE_PORT", "DATABASE_NAME", "DATABASE_USER"):
        monkeypatch.delenv(name, raising=False)
    with patch("backend.database.create_engine") as create_engine:
        create_database_engine()
    url = create_engine.call_args.args[0]
    assert url.host == "127.0.0.1"
    assert url.port == 5433
    assert url.database == "nordic_prospect"
    assert "sslmode" not in url.query


def test_production_database_requires_explicit_settings(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("DATABASE_PASSWORD", "test-password")
    monkeypatch.delenv("DATABASE_HOST", raising=False)
    with pytest.raises(RuntimeError):
        create_database_engine()


def test_production_database_verifies_server_certificate(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("DATABASE_HOST", "db.example.com")
    monkeypatch.setenv("DATABASE_PORT", "5432")
    monkeypatch.setenv("DATABASE_NAME", "test_database")
    monkeypatch.setenv("DATABASE_USER", "test_user")
    monkeypatch.setenv("DATABASE_PASSWORD", "test-password")
    monkeypatch.delenv("DATABASE_SSLROOTCERT", raising=False)
    with patch("backend.database.create_engine") as create_engine:
        create_database_engine()
    url = create_engine.call_args.args[0]
    assert url.query["sslmode"] == "verify-full"
    assert url.query["sslrootcert"] == certifi.where()
