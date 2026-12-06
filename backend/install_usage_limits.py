"""Install the additive usage table in the configured Neon database."""

import os
import shlex
from pathlib import Path
from urllib.parse import urlsplit

from backend.database import create_database_engine


def main():
    root = Path(__file__).resolve().parent.parent
    lines = (root / ".env.local").read_text().splitlines()
    value = next((line.split("=", 1)[1] for line in lines if line.startswith("DATABASE_URL=")), None)
    if not value:
        raise RuntimeError("DATABASE_URL is not configured")
    url = shlex.split(value)[0]
    if not (urlsplit(url).hostname or "").endswith(".neon.tech"):
        raise RuntimeError("Not a Neon database")
    os.environ["DATABASE_URL"] = url
    os.environ["APP_ENV"] = "production"
    engine = create_database_engine()
    try:
        with engine.begin() as connection:
            sql = (root / "backend/create_api_usage.sql").read_text()
            for statement in sql.split(";"):
                if statement.strip():
                    connection.exec_driver_sql(statement)
        print("Usage table installed successfully.")
    finally:
        engine.dispose()


if __name__ == "__main__":
    try:
        main()
    except Exception:
        print("Could not install usage table; no changes were committed.")
        raise SystemExit(1)
