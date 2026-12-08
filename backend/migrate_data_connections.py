"""Install the connection table in the configured Neon database."""
import os
import shlex
from pathlib import Path
from urllib.parse import urlsplit

from backend.database import create_database_engine

ROOT = Path(__file__).resolve().parent.parent


def main():
    if not os.environ.get('DATABASE_URL'):
        for line in (ROOT / '.env.local').read_text().splitlines():
            if line.startswith('DATABASE_URL='):
                os.environ['DATABASE_URL'] = shlex.split(line.split('=', 1)[1])[0]
                break
    host = urlsplit(os.environ.get('DATABASE_URL', '')).hostname or ''
    if not host.endswith('.neon.tech'):
        raise RuntimeError('A Neon DATABASE_URL is required.')
    os.environ['APP_ENV'] = 'production'
    engine = create_database_engine()
    try:
        with engine.begin() as conn:
            for statement in (ROOT / 'backend/create_data_connections.sql').read_text().split(';'):
                if statement.strip():
                    conn.exec_driver_sql(statement)
    finally:
        engine.dispose()
    print('Connection table is ready.')


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        print(f'Could not set up the connection table ({type(error).__name__}). No changes were committed.')
        raise SystemExit(1)
