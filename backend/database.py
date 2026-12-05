import os

import certifi
from sqlalchemy import create_engine
from sqlalchemy.engine import URL, make_url


def create_database_engine():
    connection_string = os.environ.get("DATABASE_URL", "").strip()
    environment = os.environ.get("APP_ENV", "development").strip().lower()
    if connection_string:
        database_url = make_url(connection_string)
        if database_url.drivername not in ("postgres", "postgresql", "postgresql+psycopg"):
            raise RuntimeError("DATABASE_URL must be a PostgreSQL connection string.")
        database_url = database_url.set(drivername="postgresql+psycopg")
        if environment == "production":
            database_url = database_url.update_query_dict({
                "sslmode": "verify-full",
                "sslrootcert": os.environ.get("DATABASE_SSLROOTCERT", certifi.where()),
            })
        return create_engine(database_url, pool_pre_ping=True)

    password = os.environ.get("DATABASE_PASSWORD")

    if not password:
        raise RuntimeError("DATABASE_PASSWORD is not configured.")

    if environment == "production":
        required = ("DATABASE_HOST", "DATABASE_PORT", "DATABASE_NAME", "DATABASE_USER")
        if any(not os.environ.get(name, "").strip() for name in required):
            raise RuntimeError("Production database settings are incomplete.")
        query = {
            "sslmode": "verify-full",
            "sslrootcert": os.environ.get("DATABASE_SSLROOTCERT", certifi.where()),
        }
    else:
        query = {}

    database_url = URL.create(
        drivername="postgresql+psycopg",
        username=os.environ.get("DATABASE_USER", "nordic_admin"),
        password=password,
        host=os.environ.get("DATABASE_HOST", "127.0.0.1"),
        port=int(os.environ.get("DATABASE_PORT", "5433")),
        database=os.environ.get("DATABASE_NAME", "nordic_prospect"),
        query=query,
    )

    return create_engine(database_url, pool_pre_ping=True)
