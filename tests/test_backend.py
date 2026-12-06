from types import SimpleNamespace
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from backend.auth import current_user, hash_password, verify_password
from backend.company_scoring import score_company
from backend.main import CompanyCreate, app


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def make_company(**overrides):
    values = {"market": None, "industry": None, "description": None, "source_url": None}
    values.update(overrides)
    return SimpleNamespace(**values)


def test_health_endpoint(client):
    response = client.get('/api/health')
    assert response.status_code == 200
    assert response.json() == {'status': 'ok'}


def test_company_domain_is_normalized():
    company = CompanyCreate(name='Example Company', domain='https://www.Example.com')
    assert company.domain == 'example.com'


@pytest.mark.parametrize('domain', [
    'not-a-domain', 'https://user:password@example.com', 'https://example.com:8080',
])
def test_invalid_company_domains_are_rejected(domain):
    with pytest.raises(ValidationError):
        CompanyCreate(name='Example Company', domain=domain)


def test_invalid_source_url_is_rejected():
    with pytest.raises(ValidationError):
        CompanyCreate(name='Example Company', domain='example.com', source_url='not-a-valid-url')


def test_score_for_company_with_all_signals():
    company = make_company(market='Sweden', industry='B2B SaaS', description='Subscription software', source_url='https://example.com')
    score, reason = score_company(company)
    assert score == 100
    assert 'Nordic market' not in reason
    assert 'Source link' in reason


def test_score_does_not_depend_on_country():
    details = {'industry': 'software', 'source_url': 'https://example.com'}
    assert score_company(make_company(market='Sweden', **details)) == score_company(make_company(market='Japan', **details))


def test_score_for_company_without_signals():
    score, reason = score_company(make_company())
    assert score == 0
    assert 'No scoring signals' in reason


def test_password_hash_and_verification():
    password = 'example-test-password'
    stored_hash = hash_password(password)
    assert stored_hash != password
    assert verify_password(password, stored_hash)
    assert not verify_password('wrong-test-password', stored_hash)


def test_companies_require_login(client):
    response = client.get('/api/companies')
    assert response.status_code == 401


def test_database_configuration_error_returns_503(client):
    app.dependency_overrides[current_user] = lambda: {'id': 123, 'email': 'test@example.com'}
    with patch('backend.database.create_database_engine', side_effect=RuntimeError('Database is not configured')):
        response = client.get('/api/companies')
    assert response.status_code == 503
