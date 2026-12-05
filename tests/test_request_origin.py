from fastapi.testclient import TestClient

from backend.main import app


def test_production_rejects_missing_origin(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("PUBLIC_ORIGIN", "https://example.com")
    with TestClient(app) as client:
        response = client.post("/api/health")
    assert response.status_code == 403


def test_production_rejects_wrong_origin(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("PUBLIC_ORIGIN", "https://example.com")
    with TestClient(app) as client:
        response = client.post("/api/health", headers={"Origin": "https://other.example"})
    assert response.status_code == 403


def test_production_allows_configured_origin_to_reach_router(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("PUBLIC_ORIGIN", "https://example.com")
    with TestClient(app) as client:
        response = client.post("/api/health", headers={"Origin": "https://example.com"})
    assert response.status_code == 405


def test_production_blocks_mutation_without_valid_configuration(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.delenv("PUBLIC_ORIGIN", raising=False)
    with TestClient(app) as client:
        response = client.post("/api/health", headers={"Origin": "https://example.com"})
    assert response.status_code == 503


def test_development_keeps_local_requests_working(monkeypatch):
    monkeypatch.setenv("APP_ENV", "development")
    monkeypatch.delenv("PUBLIC_ORIGIN", raising=False)
    with TestClient(app) as client:
        response = client.post("/api/health")
    assert response.status_code == 405
