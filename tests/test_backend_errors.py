from unittest.mock import MagicMock, patch
from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError

from backend.auth import current_user
from backend.main import app
from backend.tavily_search import TavilySearchError, search_companies


@pytest.fixture
def client():
    app.dependency_overrides[current_user] = lambda: {
        "id": 123,
        "email": "test@example.com",
    }

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()


def make_empty_company_engine():
    """
    模拟数据库：当前账户找不到这个公司。
    不连接真实数据库。
    """
    engine = MagicMock()

    connection = engine.connect.return_value.__enter__.return_value
    connection.execute.return_value.first.return_value = None

    return engine, connection


def test_cannot_read_other_company_pipeline(client):
    engine, connection = make_empty_company_engine()

    with patch(
        "backend.sales_pipeline.create_database_engine",
        return_value=engine,
    ):
        response = client.get("/api/companies/999/pipeline")

    assert response.status_code == 404

    parameters = connection.execute.call_args.args[1]
    assert parameters["company_id"] == 999
    assert parameters["user_id"] == 123


def test_cannot_read_other_company_drafts(client):
    engine, connection = make_empty_company_engine()

    with patch(
        "backend.email_drafts.create_database_engine",
        return_value=engine,
    ):
        response = client.get("/api/companies/999/drafts")

    assert response.status_code == 404

    parameters = connection.execute.call_args.args[1]
    assert parameters["company_id"] == 999
    assert parameters["user_id"] == 123


def test_search_job_is_requested_for_current_user(client):
    job_id = UUID("11111111-1111-4111-8111-111111111111")

    with patch(
        "backend.main.job_store.get",
        return_value=None,
    ) as get_job:
        response = client.get(f"/api/discovery/jobs/{job_id}")

    assert response.status_code == 404
    get_job.assert_called_once_with(job_id, 123)


def test_duplicate_company_returns_409(client):
    engine = MagicMock()
    session = MagicMock()

    session.commit.side_effect = IntegrityError(
        "INSERT INTO companies",
        {},
        Exception("duplicate company"),
    )

    session_context = MagicMock()
    session_context.__enter__.return_value = session

    with (
        patch(
            "backend.database.create_database_engine",
            return_value=engine,
        ),
        patch(
            "sqlalchemy.orm.Session",
            return_value=session_context,
        ),
    ):
        response = client.post(
            "/api/companies",
            json={
                "name": "Duplicate Example",
                "domain": "duplicate.example",
                "market": "Sweden",
            },
        )

    assert response.status_code == 409


def test_tavily_failure_is_reported_without_real_request():
    with (
        patch.dict("os.environ", {"TAVILY_API_KEY": "test-key"}),
        patch("backend.tavily_search.TavilyClient") as client_class,
    ):
        client_class.return_value.search.side_effect = RuntimeError(
            "Simulated Tavily failure"
        )

        with pytest.raises(TavilySearchError):
            search_companies("Sweden", "workflow")

    client_class.return_value.search.assert_called_once()