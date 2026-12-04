from pathlib import Path
from typing import Annotated
from uuid import UUID

from fastapi import BackgroundTasks, FastAPI, HTTPException, Query, Response
from pydantic import TypeAdapter, ValidationError

from .activepieces import WebhookNotConfigured, WebhookUnavailable, request_discovery, search_live
from .discovery_jobs import DiscoveryJobStore, TooManyJobs
from .models import (
    DiscoveryJob,
    DiscoveryJobRequest,
    DiscoveryQuery,
    DiscoveryResults,
    Market,
    Prospect,
)


fixture_path = Path(__file__).parent / "data" / "prospects.json"
demo_prospects = TypeAdapter(list[Prospect]).validate_json(fixture_path.read_bytes())

app = FastAPI(title="Nordic Prospect AI")
job_store = DiscoveryJobStore()


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/prospects")
def list_prospects(
    market: Market | None = None,
    keyword: Annotated[str, Query(max_length=100)] = "",
) -> list[Prospect]:
    term = keyword.strip().casefold()
    return [
        prospect
        for prospect in demo_prospects
        if (market is None or prospect.market == market)
        and prospect.matches_keyword(term)
    ]


@app.post("/api/discovery/activepieces")
def discover_with_activepieces(query: DiscoveryQuery) -> DiscoveryResults:
    try:
        response = request_discovery(query.market, query.keyword.strip())
        return DiscoveryResults.model_validate(response)
    except WebhookNotConfigured as error:
        raise HTTPException(503, "Activepieces webhook is not configured.") from error
    except (WebhookUnavailable, ValidationError) as error:
        raise HTTPException(502, "Activepieces did not return valid discovery results.") from error


def process_discovery_job(job_id: UUID, query: DiscoveryJobRequest) -> None:
    job_store.update(job_id, status="running")
    try:
        if query.source == "live":
            sources = search_live(job_id, query.market, query.keyword.strip())
            job_store.update(job_id, status="succeeded", sources=sources)
            return
        if query.source == "webhook_test":
            results = discover_with_activepieces(query).results
        else:
            results = list_prospects(query.market, query.keyword)
        job_store.update(job_id, status="succeeded", results=results)
    except HTTPException as error:
        job_store.update(job_id, status="failed", error=str(error.detail))
    except WebhookNotConfigured:
        job_store.update(job_id, status="failed", error="Live search has not been configured.")
    except WebhookUnavailable:
        job_store.update(job_id, status="failed", error="Activepieces could not return the live search results.")
    except Exception:
        job_store.update(job_id, status="failed", error="Discovery failed unexpectedly.")
        raise


@app.post("/api/discovery/jobs", status_code=202)
def submit_discovery_job(
    query: DiscoveryJobRequest, tasks: BackgroundTasks, response: Response
) -> DiscoveryJob:
    try:
        job = job_store.create()
    except TooManyJobs as error:
        raise HTTPException(503, "Discovery is busy. Please try again shortly.") from error
    response.headers["Location"] = f"/api/discovery/jobs/{job.id}"
    tasks.add_task(process_discovery_job, job.id, query)
    return job


@app.get("/api/discovery/jobs/{job_id}")
def get_discovery_job(job_id: UUID, response: Response) -> DiscoveryJob:
    job = job_store.get(job_id)
    if job is None:
        raise HTTPException(404, "Discovery job not found.")
    response.headers["Cache-Control"] = "no-store"
    return job
