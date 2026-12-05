import os

from sqlalchemy import create_engine
from sqlalchemy.engine import URL


def create_database_engine():
    password = os.environ.get("DATABASE_PASSWORD")

    if not password:
        raise RuntimeError("DATABASE_PASSWORD is not configured.")

    database_url = URL.create(
        drivername="postgresql+psycopg",
        username=os.environ.get("DATABASE_USER", "nordic_admin"),
        password=password,
        host=os.environ.get("DATABASE_HOST", "127.0.0.1"),
        port=int(os.environ.get("DATABASE_PORT", "5433")),
        database=os.environ.get("DATABASE_NAME", "nordic_prospect"),
    )

    return create_engine(database_url, pool_pre_ping=True)