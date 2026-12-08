"""Initialize an empty Neon database using the project's existing SQL files."""

import os
import shlex
from pathlib import Path
from urllib.parse import urlsplit

from sqlalchemy import text

from backend.database import create_database_engine

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS = (
    "schema.sql", "create_search_history.sql", "create_crm_tables.sql",
    "add_company_fields.sql", "add_company_source_url.sql",
    "add_search_results.sql", "add_user_ownership.sql", "company_domain_per_user.sql",
    "create_api_usage.sql", "create_auth_email_tokens.sql", "create_data_connections.sql",
)


def main():
    env_file = ROOT / ".env.local"
    for line in env_file.read_text().splitlines():
        if line.startswith("DATABASE_URL="):
            url = shlex.split(line.split("=", 1)[1])[0]
            break
    else:
        raise RuntimeError("DATABASE_URL is missing from .env.local")
    host = urlsplit(url).hostname or ""
    if not host.endswith(".neon.tech"):
        raise RuntimeError("Refusing to initialize a non-Neon database")

    os.environ["DATABASE_URL"] = url
    os.environ["APP_ENV"] = "production"
    engine = create_database_engine()
    try:
        with engine.begin() as conn:
            existing = conn.execute(text("SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE')")).scalar_one()
            if existing:
                raise RuntimeError("The database already contains tables; no changes were made")
            for name in SCRIPTS:
                sql = (ROOT / "backend" / name).read_text()
                sql = "\n".join(line for line in sql.splitlines() if line.strip().upper() not in ("BEGIN;", "COMMIT;"))
                for statement in sql.split(";"):
                    if statement.strip():
                        conn.exec_driver_sql(statement)
        print("Neon database tables created successfully.")
    finally:
        engine.dispose()


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"Initialization failed: {type(error).__name__}. No changes were committed.")
        raise SystemExit(1)
