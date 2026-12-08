# ProspectFlow

ProspectFlow is a web app for finding companies, reviewing research sources, and organising potential customers. It combines web search, AI-assisted information extraction, and a lightweight sales workflow in one workspace.

**[Open the live application](https://nordic-prospect-ai.onrender.com/)** · [Development notes](docs/PROGRESS.md)

## 📌 Project Overview

Finding potential business customers often means searching across many websites, checking sources and keeping track of promising companies separately. ProspectFlow brings those steps into one workspace for founders and small teams exploring potential customers in different markets.

The application combines a React and TypeScript interface with a FastAPI backend and PostgreSQL. Tavily returns relevant web sources, while Gemini helps extract candidate companies and draft outreach messages. Users review the results before saving or using them.

## Screenshots

These screenshots use example data and a fictional product for demonstration. AI-generated company details and website suggestions require verification.

### Home

![ProspectFlow landing page](docs/screenshots/home.png)

### Search and sources

![Discover page showing a search and returned web sources](docs/screenshots/discover.png)

### AI-assisted company extraction

![Company candidates and suggested website domains](docs/screenshots/ai-extraction.png)

### Dashboard and follow-up

![Dashboard with example prospects and follow-up stages](docs/screenshots/dashboard.png)

### Email drafts

![An AI-generated outreach email draft for review](docs/screenshots/email-draft.png)

## ✨ Features

1. **Discover** — choose a country or search worldwide, enter a company name or industry, and search the web with Tavily.
2. **Review and extract** — inspect the returned web sources and use Gemini to extract candidate companies. Verify the company, website, location and evidence before saving.
3. **Organise prospects** — save companies to your account, review their profiles and sources, filter by market or stage, and mark follow-ups.
4. **Manage follow-up** — view companies by sales stage and export saved companies as CSV.
5. **Draft outreach** — generate or write email drafts for review in a company profile. The app does not send outreach emails.

Accounts use email verification, login and password recovery. Search history is available in the workspace.

- **Account access** — register with email verification, log in and reset a forgotten password.
- **Search history** — revisit previous searches in the workspace.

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

## 💻 Requirements

- Docker and Docker Compose for the local setup below.
- A local database password, supplied when starting the containers.
- Provider configuration is required for live web search and AI features; account email delivery also requires an email provider. See the [development notes](docs/PROGRESS.md) and [email setup](docs/EMAIL_AUTH.md).

## 🚀 How to Run the Code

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

## 🧪 Results and Verification

The application is deployed on Render and can be explored through the [live application](https://nordic-prospect-ai.onrender.com/). It supports the workflow from web search and AI-assisted extraction to saving prospects and drafting follow-up messages. Results remain subject to source review; the app does not automatically send outreach emails.

The project includes backend and browser tests. In the verified database integration test, a user chooses a password, verifies their email, logs in, and can later reset the password. The automated test uses an isolated PostgreSQL test database; it does not demonstrate a real email delivery.

### Automated checks

GitHub Actions runs backend tests with PostgreSQL, a frontend build and lint, and Playwright browser tests. Local test instructions depend on the installed Python, Node.js and PostgreSQL environment; see [the workflow](.github/workflows/ci.yml) for the commands and test database configuration.

## Current limitations

- Search results are web sources, not a verified company database. A selected market guides the search but does not guarantee a company's headquarters or operating location.
- Web search requests up to 10 sources. AI extraction currently examines up to the first five sources and returns up to five candidate companies.
- AI-generated company details and email drafts can be inaccurate and require human review.
- The deployed app currently limits each account to 5 web searches and 5 AI actions per UTC day, with separate site-wide limits of 10 for each category. Provider quotas and billing are independent of these application limits.
- The Render URL retains the project's earlier name. Free hosting may take time to wake up after inactivity.
