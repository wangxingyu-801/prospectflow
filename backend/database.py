import os

from sqlalchemy import create_engine
from sqlalchemy.engine import URL


def create_database_engine():
    password = os.environ.get("DATABASE_PASSWORD")
    if not password:
        raise RuntimeError("DATABASE_PASSWORD is not configured.")

    database_url = URL.create(
        drivername="postgresql+psycopg",
        username="nordic_admin",
        password=password,
        host="127.0.0.1",
        port=5433,
        database="nordic_prospect",
    )
    return create_engine(database_url, pool_pre_ping=True)