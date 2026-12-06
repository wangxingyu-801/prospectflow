# ProspectFlow

ProspectFlow is a web app for finding companies, reviewing research sources, and organising potential customers. It combines web search, AI-assisted information extraction, and a lightweight sales workflow in one workspace.

**[Open the live application](https://nordic-prospect-ai.onrender.com/)** · [Development notes](docs/PROGRESS.md)

## How it works

1. **Discover** — choose a country or search worldwide, enter a company name or industry, and search the web with Tavily.
2. **Review and extract** — inspect the returned web sources and use Gemini to extract candidate companies. Verify the company, website, location and evidence before saving.
3. **Organise prospects** — save companies to your account, review their profiles and sources, filter by market or stage, and mark follow-ups.
4. **Manage follow-up** — view companies by sales stage and export saved companies as CSV.
5. **Draft outreach** — generate or write email drafts for review in a company profile. The app does not send outreach emails.

Accounts use email verification, login and password recovery. Search history is available in the workspace.

## Technology

| Area | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | Python, FastAPI, SQLAlchemy |
| Database | PostgreSQL, hosted on Neon for the deployed app |
| Search and AI | Tavily web search and Gemini API |
| Account emails | Brevo transactional email |
| Deployment | Docker, Nginx and Render |
| Tests | Pytest, Playwright and GitHub Actions |

## Running locally with Docker

Install Docker and start Docker Desktop. In the repository root, set a password for the **local test database** in your shell and start the services:

```bash
read -r -s -p "Local Docker database password: " DOCKER_DB_PASSWORD
echo
export DOCKER_DB_PASSWORD
docker compose -p prospectflow-local up -d --build
```

Open [http://127.0.0.1:5180](http://127.0.0.1:5180). This Compose setup uses a separate local PostgreSQL database; it does not automatically import data from Neon. Web search is not enabled by default in this local configuration and requires additional provider configuration.

To stop the services while retaining local database data:

```bash
docker compose -p prospectflow-local down
```

See [Neon configuration](docs/NEON.md) and [email verification setup](docs/EMAIL_AUTH.md) for deployment details. Keep API keys, database URLs, passwords and other credentials in environment variables or the hosting platform's secret settings, never in the repository.

## Tests

GitHub Actions runs backend tests with PostgreSQL, a frontend build and lint, and Playwright browser tests. Local test instructions depend on the installed Python, Node.js and PostgreSQL environment; see [the workflow](.github/workflows/ci.yml) for the commands and test database configuration.

## Current limitations

- Search results are web sources, not a verified company database. A selected market guides the search but does not guarantee a company's headquarters or operating location.
- AI-generated company details and email drafts can be inaccurate and require human review.
- The deployed app currently limits each account to 5 web searches and 5 AI actions per UTC day, with separate site-wide limits of 10 for each category. Provider quotas and billing are independent of these application limits.
- The Render URL retains the project's earlier name. Free hosting may take time to wake up after inactivity.
