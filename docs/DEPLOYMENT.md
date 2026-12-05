# Deployment preparation

The application currently runs locally with Docker Compose.

## Backend environment variables

- `APP_ENV`: Set to `production` only in the HTTPS deployment environment.
- `PUBLIC_ORIGIN`: Exact HTTPS origin of the deployed frontend, without a trailing slash.
- `DATABASE_HOST`: PostgreSQL hostname.
- `DATABASE_PORT`: PostgreSQL port.
- `DATABASE_NAME`: PostgreSQL database name.
- `DATABASE_USER`: PostgreSQL username.
- `DATABASE_PASSWORD`: PostgreSQL password.
- `TAVILY_API_KEY`: Optional key for direct web search.
- `GEMINI_API_KEY`: Optional key for AI extraction and email drafts.

Configure real passwords and API keys using the deployment platform's secret
settings; do not commit them to this repository.

## Production behavior

When `APP_ENV=production`, public account registration is disabled and the
login cookie has the Secure attribute and requires HTTPS. The deployment must
provide a safe way to provision an account before registration is disabled.

Before public deployment, finish the security review, database setup and backup
plan, login protection, and deployment-platform configuration. Secure cookies
alone do not provide CSRF protection or limit login attempts.

## Request origin protection

In production, state-changing requests must include an Origin header that
exactly matches `PUBLIC_ORIGIN`. Requests with a missing or different Origin
are rejected. This deployment configuration assumes the frontend and API
share one HTTPS origin.

Non-browser clients and external webhooks need a separately designed
authentication and CSRF policy before they can submit requests.