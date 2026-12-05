import pytest
from fastapi.testclient import TestClient

from backend.main import app


JOB_ID = "11111111-1111-4111-8111-111111111111"


@pytest.mark.parametrize(
    ("method", "path", "body"),
    [
        ("GET", "/api/companies", None),
        ("POST", "/api/companies", {"name": "Test Company", "domain": "test-company.example"}),
        ("PUT", "/api/companies/1", {"name": "Test Company", "domain": "test-company.example"}),
        ("DELETE", "/api/companies/1", None),
        ("POST", "/api/companies/1/score", None),
        ("PUT", "/api/companies/1/follow-up", {"follow_up": True}),
        ("GET", "/api/companies/1/drafts", None),
        ("POST", "/api/companies/1/drafts", {"subject": "Test", "body": "Test draft"}),
        ("POST", "/api/companies/1/drafts/generate", {"offering": "Test service"}),
        ("GET", "/api/companies/1/pipeline", None),
        ("POST", "/api/companies/1/pipeline", {"stage": "Qualified"}),
        ("GET", "/api/search-history", None),
        ("POST", "/api/discovery/jobs", {"market": "Sweden", "keyword": "workflow", "source": "demo"}),
        ("GET", f"/api/discovery/jobs/{JOB_ID}", None),
        ("POST", f"/api/discovery/jobs/{JOB_ID}/extract", None),
        ("POST", "/api/discovery/activepieces", {"market": "Sweden", "keyword": "workflow"}),
    ],
)
def test_protected_endpoints_require_login(monkeypatch, method, path, body):
    monkeypatch.setenv("APP_ENV", "development")
    app.dependency_overrides.clear()
    with TestClient(app) as client:
        response = client.request(method, path, json=body)
    assert response.status_code == 401


def test_health_endpoint_remains_available(monkeypatch):
    monkeypatch.setenv("APP_ENV", "development")
    with TestClient(app) as client:
        response = client.get("/api/health")
    assert response.status_code == 200
