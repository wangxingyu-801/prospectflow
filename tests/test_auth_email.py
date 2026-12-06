import json
from unittest.mock import patch

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from backend import auth, auth_email
from backend.main import app


def test_email_auth_is_opt_in(monkeypatch):
    monkeypatch.delenv('EMAIL_AUTH_ENABLED', raising=False)
    with TestClient(app) as client:
        assert client.get('/api/auth/email/status').json()['enabled'] is False
        assert client.post('/api/auth/email/reset', json={'email': 'person@example.com'}).status_code == 404


def test_old_registration_is_disabled_when_email_verification_is_enabled(monkeypatch):
    monkeypatch.setenv('EMAIL_AUTH_ENABLED', '1')
    monkeypatch.setenv('PUBLIC_REGISTRATION_ENABLED', '1')
    with pytest.raises(HTTPException) as error:
        auth.register(auth.Credentials(email='person@example.com', password='long-password-123'))
    assert error.value.status_code == 403


def test_email_configuration_requires_https_and_credentials(monkeypatch):
    monkeypatch.setenv('PUBLIC_ORIGIN', 'http://example.com')
    monkeypatch.setenv('BREVO_API_KEY', 'example-key')
    monkeypatch.setenv('BREVO_SENDER_EMAIL', 'sender@example.com')
    with pytest.raises(HTTPException):
        auth_email.configuration()


def test_email_uses_fragment_and_brevo_api_without_exposing_key(monkeypatch):
    class Response:
        status = 201
        def __enter__(self): return self
        def __exit__(self, *args): pass
    with patch.object(auth_email, 'urlopen', return_value=Response()) as urlopen:
        auth_email.send_email('person@example.com', 'https://example.com/account#reset=private-token',
                              'private-api-key', 'sender@example.com', 'reset')
    request = urlopen.call_args.args[0]
    body = json.loads(request.data)
    assert request.full_url == 'https://api.brevo.com/v3/smtp/email'
    assert body['to'][0]['email'] == 'person@example.com'
    assert '#reset=private-token' in body['textContent']
    assert 'private-api-key' not in request.data.decode()


def test_preflight_is_limited_to_configured_user(monkeypatch):
    monkeypatch.delenv('EMAIL_AUTH_ENABLED', raising=False)
    monkeypatch.setenv('EMAIL_PREFLIGHT_USER_ID', '1')
    with pytest.raises(HTTPException) as error:
        auth_email.test_delivery({'id': 2, 'email': 'other@example.com'})
    assert error.value.status_code == 404
    monkeypatch.delenv('EMAIL_PREFLIGHT_USER_ID')
    with pytest.raises(HTTPException):
        auth_email.test_delivery({'id': 1, 'email': 'owner@example.com'})


def test_preflight_disabled_after_email_auth_enabled(monkeypatch):
    monkeypatch.setenv('EMAIL_AUTH_ENABLED', '1')
    monkeypatch.setenv('EMAIL_PREFLIGHT_USER_ID', '1')
    with pytest.raises(HTTPException) as error:
        auth_email.test_delivery({'id': 1, 'email': 'owner@example.com'})
    assert error.value.status_code == 404


def test_preflight_sends_only_to_sender_after_reserving_quota(monkeypatch):
    from unittest.mock import MagicMock

    monkeypatch.delenv('EMAIL_AUTH_ENABLED', raising=False)
    monkeypatch.setenv('EMAIL_PREFLIGHT_USER_ID', '1')
    monkeypatch.setattr(auth_email, 'configuration', lambda: ('https://example.com', 'key', 'owner@example.com'))
    engine = MagicMock()
    monkeypatch.setattr(auth_email, 'get_engine', lambda: engine)
    with patch.object(auth_email, 'reserve_email_request') as reserve, patch.object(auth_email, 'send_email') as send:
        result = auth_email.test_delivery({'id': 1, 'email': 'owner@example.com'})
    reserve.assert_called_once()
    send.assert_called_once_with('owner@example.com', '', 'key', 'owner@example.com', 'preflight')
    assert 'accepted' in result['message']

    with pytest.raises(HTTPException) as error:
        auth_email.test_delivery({'id': 1, 'email': 'other@example.com'})
    assert error.value.status_code == 403
