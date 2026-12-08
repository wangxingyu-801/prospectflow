"""Read-only connections for external reporting tools."""
import csv
import io
import re
import secrets
from typing import Literal

from fastapi import APIRouter, Depends, Header, HTTPException, Response
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from .auth import current_user, hash_token
from .database import create_database_engine
from .excel_export import COLUMNS

router = APIRouter(prefix='/api/connections', tags=['connections'])
Provider = Literal['google_sheets', 'power_bi', 'excel']


def engine_or_error():
    try:
        return create_database_engine()
    except RuntimeError as error:
        raise HTTPException(503, 'Connection service is unavailable.') from error


@router.post('/{provider}')
def create_connection(provider: Provider, response: Response, user: dict = Depends(current_user)):
    token = secrets.token_urlsafe(32)
    engine = engine_or_error()
    try:
        with engine.begin() as conn:
            conn.execute(text('''INSERT INTO data_connections (user_id, provider, token_hash)
                VALUES (:user_id, :provider, :token_hash)
                ON CONFLICT (user_id, provider) DO UPDATE
                SET token_hash = EXCLUDED.token_hash, created_at = CURRENT_TIMESTAMP'''),
                {'user_id': user['id'], 'provider': provider, 'token_hash': hash_token(token)})
    except SQLAlchemyError as error:
        raise HTTPException(503, 'Connection setup is unavailable. Database migration may be required.') from error
    finally:
        engine.dispose()
    response.headers['Cache-Control'] = 'no-store'
    return {'token': token}


@router.delete('/{provider}', status_code=204)
def revoke_connection(provider: Provider, user: dict = Depends(current_user)):
    engine = engine_or_error()
    try:
        with engine.begin() as conn:
            conn.execute(text('DELETE FROM data_connections WHERE user_id = :user_id AND provider = :provider'),
                         {'user_id': user['id'], 'provider': provider})
    except SQLAlchemyError as error:
        raise HTTPException(503, 'Could not revoke connection.') from error
    finally:
        engine.dispose()
    return Response(status_code=204)


@router.get('/feed/data.csv')
def connection_feed(authorization: str = Header(default='')):
    if not authorization.startswith('Bearer ') or len(authorization) > 200:
        raise HTTPException(401, 'Invalid connection key.')
    token = authorization[7:]
    if not token:
        raise HTTPException(401, 'Invalid connection key.')
    engine = engine_or_error()
    try:
        with engine.connect() as conn:
            connection = conn.execute(text('SELECT user_id, provider FROM data_connections WHERE token_hash = :token_hash'),
                                      {'token_hash': hash_token(token)}).mappings().first()
    except SQLAlchemyError as error:
        raise HTTPException(503, 'Connection service is unavailable.') from error
    finally:
        engine.dispose()
    if connection is None:
        raise HTTPException(401, 'Invalid connection key.')
    from .main import list_companies
    companies = list_companies({'id': connection['user_id']})
    columns = tuple(column for column in COLUMNS if column not in ('industry', 'fit_reason')) if connection['provider'] == 'google_sheets' else COLUMNS
    output = io.StringIO(newline='')
    writer = csv.writer(output, lineterminator='\r\n')
    writer.writerow(columns)
    for company in companies:
        row = []
        for column in columns:
            value = company.get(column)
            if isinstance(value, str) and re.match(r'^\s*[=+\-@\t\r]', value):
                value = "'" + value
            row.append(value)
        writer.writerow(row)
    return Response(content='\ufeff' + output.getvalue(), media_type='text/csv; charset=utf-8',
                    headers={'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'})
