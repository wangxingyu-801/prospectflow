# Nordic Prospect AI

Nordic Prospect AI is a portfolio project for discovering Nordic SaaS companies, tracking prospects, and drafting personalised outreach for human review.

## First release

A user enters a country and industry in AI Discover, reviews returned companies in a list, and opens a company profile to inspect its sources and any available outreach draft. The Dashboard summarises the results available to the first release. V1 will connect a React and TypeScript frontend to FastAPI over HTTP. FastAPI will call the existing Activepieces workflow, which uses Tavily and Google Sheets.

| Component | Responsibility |
| --- | --- |
| `frontend/` | Vite, React, TypeScript and Tailwind CSS for navigation, search and result views. |
| `backend/` | FastAPI endpoints for browser requests, workflow integration and server-side credentials. |
| `docs/` | Project decisions, progress and verified prototype notes. |

V2 moves the prospecting workflow into Python and uses PostgreSQL for persistence. V3 adds CRM and pipeline workflows, accounts, export, automated testing, cloud deployment and portfolio documentation. Outreach stays under human review across versions.

See [development progress](docs/PROGRESS.md) for the current phase and next check.
