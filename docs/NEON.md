# Neon database connection

Neon CLI stores the pooled `DATABASE_URL` and direct `DATABASE_URL_UNPOOLED` in
the ignored `.env.local` file in the repository root. Keep that file private.
The Python backend reads `DATABASE_URL` from its environment when it is set;
otherwise it keeps using the existing `DATABASE_*` settings.

To use Neon in an existing shell, load the file before starting the backend:

```bash
set -a
source .env.local
set +a
backend/.venv/bin/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8001
```

This changes the database for that backend process. Neon is a separate, new
database: application tables must be initialized before the application can use
them, and existing local data is not automatically transferred. Stop any backend
already using the port before starting another. Use `unset DATABASE_URL` to
return to the existing database settings in that shell.

For deployment, set `DATABASE_URL` through the hosting platform's secret
settings. In production, the backend enforces TLS certificate verification.
The project-scoped Neon MCP configuration uses OAuth and may require sign-in
when first used after the agent is restarted.
