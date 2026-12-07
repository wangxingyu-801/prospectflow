"""Opt-in email ownership and password recovery for the existing accounts."""
import hashlib
import json
import logging
import os
import secrets
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import Request as URLRequest, urlopen

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from .auth import current_user, get_engine, hash_password, hash_token, normalize_email

router = APIRouter(prefix='/api/auth', tags=['authentication'])
GENERIC_MESSAGE = 'If the address is eligible, an email will be sent.'


def enabled():
    return os.environ.get('EMAIL_AUTH_ENABLED') == '1'


def configuration():
    origin = os.environ.get('PUBLIC_ORIGIN', '').strip()
    try:
        parsed = urlsplit(origin)
        valid = (parsed.scheme == 'https' and parsed.hostname and not parsed.username
                 and not parsed.password and not parsed.path and not parsed.query and not parsed.fragment)
        parsed.port
    except ValueError:
        valid = False
    key = os.environ.get('BREVO_API_KEY', '').strip()
    sender = os.environ.get('BREVO_SENDER_EMAIL', '').strip()
    if not valid or not key or not sender:
        raise HTTPException(503, 'Email service is not configured.')
    return origin, key, sender


class EmailRequest(BaseModel):
    email: str = Field(min_length=3, max_length=254)


class RegistrationRequest(EmailRequest):
    password: str = Field(min_length=10, max_length=128)


class FinishRequest(BaseModel):
    token: str = Field(min_length=32, max_length=128)
    password: str = Field(min_length=10, max_length=128)
    email: str | None = Field(default=None, min_length=3, max_length=254)


class TokenRequest(BaseModel):
    token: str = Field(min_length=32, max_length=128)


@router.post('/email/link-info')
def email_link_info(data: TokenRequest):
    if not enabled():
        raise HTTPException(404, 'Email authentication is unavailable.')
    engine = get_engine()
    try:
        with engine.connect() as conn:
            row = conn.execute(text("""
                SELECT email, purpose, pending_password_hash FROM auth_email_tokens
                WHERE token_hash = :hash AND consumed_at IS NULL AND expires_at > CURRENT_TIMESTAMP
            """), {'hash': hash_token(data.token)}).mappings().first()
            if not row:
                raise HTTPException(400, 'This link is invalid or expired.')
            return {'email': row['email'], 'pending_registration': row['purpose'] == 'register' and bool(row['pending_password_hash'])}
    except SQLAlchemyError as error:
        raise HTTPException(503, 'Email authentication is unavailable.') from error
    finally:
        engine.dispose()


def send_email(recipient, link, key, sender, purpose):
    if purpose == 'preflight':
        subject = 'ProspectFlow delivery test'
        message = 'This test email was sent by your ProspectFlow server.'
    else:
        subject = 'Verify your email' if purpose == 'register' else 'Reset your password'
        message = (f'{subject} for ProspectFlow. Open this link to continue:\n\n'
                   f'{link}\n\nThis link expires in 30 minutes and can be used once. '
                   'If you did not request it, ignore this email.')
    body = json.dumps({'sender': {'name': 'ProspectFlow', 'email': sender},
                       'to': [{'email': recipient}], 'subject': subject,
                       'textContent': message}).encode('utf-8')
    request = URLRequest('https://api.brevo.com/v3/smtp/email', data=body,
                         headers={'api-key': key, 'content-type': 'application/json'}, method='POST')
    try:
        with urlopen(request, timeout=10) as response:
            if response.status not in (200, 201, 202):
                raise HTTPException(503, 'Email delivery is unavailable.')
    except (HTTPError, URLError, TimeoutError, OSError) as error:
        raise HTTPException(503, 'Email delivery is unavailable.') from error


@router.get('/email/status')
def email_status():
    return {'enabled': enabled(), 'preflight': bool(os.environ.get('EMAIL_PREFLIGHT_USER_ID')) and not enabled()}


def reserve_email_request(conn, email):
    email_hash = hashlib.sha256(email.encode()).hexdigest()
    conn.execute(text('SELECT pg_advisory_xact_lock(734924)'))
    counts = conn.execute(text("""
        SELECT COUNT(*) FILTER (WHERE created_at >= CURRENT_TIMESTAMP - INTERVAL '24 hours') AS total,
               COUNT(*) FILTER (WHERE email_hash = :email_hash AND created_at >= CURRENT_TIMESTAMP - INTERVAL '1 hour') AS personal
        FROM auth_email_requests
        WHERE created_at >= CURRENT_TIMESTAMP - INTERVAL '24 hours'
    """), {'email_hash': email_hash}).mappings().one()
    if counts['total'] >= 50 or counts['personal'] >= 3:
        raise HTTPException(429, 'Too many email requests. Please try again later.')
    conn.execute(text('INSERT INTO auth_email_requests (email_hash) VALUES (:email_hash)'), {'email_hash': email_hash})


@router.post('/email/test-delivery')
def test_delivery(user: dict = Depends(current_user)):
    allowed_user = os.environ.get('EMAIL_PREFLIGHT_USER_ID', '').strip()
    if enabled() or not allowed_user or str(user['id']) != allowed_user:
        raise HTTPException(404, 'Not found.')
    _, key, sender = configuration()
    email = normalize_email(user['email'])
    if email != normalize_email(sender):
        raise HTTPException(403, 'The account email must match the verified sender.')
    engine = get_engine()
    try:
        with engine.begin() as conn:
            reserve_email_request(conn, email)
    except SQLAlchemyError as error:
        raise HTTPException(503, 'Email delivery test is unavailable.') from error
    finally:
        engine.dispose()
    send_email(email, '', key, sender, 'preflight')
    return {'message': 'Test email accepted. Check your inbox and spam folder.'}


def request_link(email, purpose, password=None):
    if not enabled():
        raise HTTPException(404, 'Email authentication is unavailable.')
    origin, key, sender = configuration()
    email = normalize_email(email)
    token = secrets.token_urlsafe(32)
    pending_password_hash = hash_password(password) if password is not None else None
    engine = get_engine()
    should_send = False
    try:
        with engine.begin() as conn:
            reserve_email_request(conn, email)
            user = conn.execute(text('SELECT id FROM users WHERE email = :email'), {'email': email}).mappings().first()
            if (purpose == 'register' and not user) or (purpose == 'reset' and user):
                conn.execute(text("""
                    INSERT INTO auth_email_tokens (token_hash, purpose, email, user_id, expires_at, pending_password_hash)
                    VALUES (:token_hash, :purpose, :email, :user_id, CURRENT_TIMESTAMP + INTERVAL '30 minutes', :pending_password_hash)
                """), {'token_hash': hash_token(token), 'purpose': purpose, 'email': email,
                       'user_id': user['id'] if user else None, 'pending_password_hash': pending_password_hash})
                should_send = True
        if should_send:
            try:
                send_email(email, f'{origin}/account#{purpose}={token}', key, sender, purpose)
            except HTTPException:
                # Do not expose whether an address exists if the provider is down.
                logging.getLogger(__name__).warning('Authentication email delivery failed')
        return {'message': GENERIC_MESSAGE}
    except SQLAlchemyError as error:
        raise HTTPException(503, 'Email authentication is unavailable.') from error
    finally:
        engine.dispose()


@router.post('/email/register')
def request_registration(data: RegistrationRequest):
    if os.environ.get('PUBLIC_REGISTRATION_ENABLED') != '1':
        raise HTTPException(403, 'Public registration is disabled.')
    return request_link(data.email, 'register', data.password)


@router.post('/email/verify-registration')
def verify_registration(data: TokenRequest):
    if not enabled():
        raise HTTPException(404, 'Email authentication is unavailable.')
    engine = get_engine()
    try:
        with engine.begin() as conn:
            row = conn.execute(text("""
                SELECT email, pending_password_hash FROM auth_email_tokens
                WHERE token_hash = :hash AND purpose = 'register' AND consumed_at IS NULL
                  AND expires_at > CURRENT_TIMESTAMP FOR UPDATE
            """), {'hash': hash_token(data.token)}).mappings().first()
            if not row or not row['pending_password_hash']:
                raise HTTPException(400, 'This link is invalid or expired.')
            conn.execute(text("""
                INSERT INTO users (email, password_hash, email_verified_at)
                VALUES (:email, :password_hash, CURRENT_TIMESTAMP)
            """), {'email': row['email'], 'password_hash': row['pending_password_hash']})
            conn.execute(text("""
                UPDATE auth_email_tokens SET consumed_at = CURRENT_TIMESTAMP, pending_password_hash = NULL
                WHERE email = :email AND consumed_at IS NULL
            """), {'email': row['email']})
        return {'message': 'Email verified. You can now log in with the password you chose.'}
    except IntegrityError as error:
        raise HTTPException(400, 'This link is invalid or expired.') from error
    except SQLAlchemyError as error:
        raise HTTPException(503, 'Email authentication is unavailable.') from error
    finally:
        engine.dispose()


@router.post('/email/reset')
def request_password_reset(data: EmailRequest):
    return request_link(data.email, 'reset')


@router.post('/email/complete')
def complete_email(data: FinishRequest):
    if not enabled():
        raise HTTPException(404, 'Email authentication is unavailable.')
    engine = get_engine()
    try:
        with engine.begin() as conn:
            row = conn.execute(text("""
                SELECT purpose, email, user_id FROM auth_email_tokens
                WHERE token_hash = :hash AND consumed_at IS NULL AND expires_at > CURRENT_TIMESTAMP
                FOR UPDATE
            """), {'hash': hash_token(data.token)}).mappings().first()
            if not row:
                raise HTTPException(400, 'This link is invalid or expired.')
            if data.email is not None and normalize_email(data.email) != row['email']:
                raise HTTPException(400, 'Please enter the email address that received this link.')
            password_hash = hash_password(data.password)
            if row['purpose'] == 'register':
                conn.execute(text("""
                    INSERT INTO users (email, password_hash, email_verified_at)
                    VALUES (:email, :password_hash, CURRENT_TIMESTAMP)
                """), {'email': row['email'], 'password_hash': password_hash})
            elif row['purpose'] == 'reset':
                updated = conn.execute(text("""
                    UPDATE users SET password_hash = :password_hash, email_verified_at = CURRENT_TIMESTAMP
                    WHERE id = :user_id AND email = :email
                """), {'password_hash': password_hash, 'user_id': row['user_id'], 'email': row['email']})
                if updated.rowcount != 1:
                    raise HTTPException(400, 'This link is invalid or expired.')
                conn.execute(text('DELETE FROM user_sessions WHERE user_id = :user_id'), {'user_id': row['user_id']})
            else:
                raise HTTPException(400, 'This link is invalid or expired.')
            # Invalidate every other outstanding link for the same address.
            conn.execute(text("""
                UPDATE auth_email_tokens SET consumed_at = CURRENT_TIMESTAMP
                WHERE email = :email AND consumed_at IS NULL
            """), {'email': row['email']})
        return {'message': 'Password saved. You can now log in.'}
    except IntegrityError as error:
        raise HTTPException(400, 'This link is invalid or expired.') from error
    except SQLAlchemyError as error:
        raise HTTPException(503, 'Email authentication is unavailable.') from error
    finally:
        engine.dispose()
