import os
from pathlib import Path
from typing import Annotated
from urllib.parse import urlsplit
from uuid import UUID

from fastapi import BackgroundTasks, Depends, FastAPI, HTTPException, Query, Request, Response
from fastapi.responses import JSONResponse
from pydantic import TypeAdapter, ValidationError
from .tavily_search import TavilySearchError, search_companies
from .company_extraction import ExtractedCompanies, ExtractionError, extract_companies
from .company_scoring import score_company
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

app = FastAPI(title="ProspectFlow")


@app.middleware("http")
async def check_production_origin(request: Request, call_next):
    environment = os.environ.get("APP_ENV", "development").strip().lower()
    if environment != "production" or request.method in {"GET", "HEAD", "OPTIONS"}:
        return await call_next(request)

    configured_origin = os.environ.get("PUBLIC_ORIGIN", "").strip()
    try:
        parsed = urlsplit(configured_origin)
        valid_origin = (
            parsed.scheme == "https"
            and bool(parsed.hostname)
            and parsed.username is None
            and parsed.password is None
            and parsed.path == ""
            and parsed.query == ""
            and parsed.fragment == ""
        )
        parsed.port
    except ValueError:
        valid_origin = False

    if not valid_origin:
        return JSONResponse(status_code=503, content={"detail": "Production origin is not configured."})
    if request.headers.get("origin") != configured_origin:
        return JSONResponse(status_code=403, content={"detail": "Request origin is not allowed."})
    return await call_next(request)


from .auth import router as auth_router
from .auth import current_user
from .usage_limits import reserve

app.include_router(auth_router)
from .auth_email import router as auth_email_router
app.include_router(auth_email_router)
from .email_drafts import router as email_drafts_router

app.include_router(email_drafts_router)
from .sales_pipeline import router as sales_pipeline_router

app.include_router(sales_pipeline_router)
from .data_connections import router as data_connections_router
app.include_router(data_connections_router)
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
def discover_with_activepieces(query: DiscoveryQuery, user: dict = Depends(current_user)) -> DiscoveryResults:
    reserve(user["id"], "search")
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
        if query.source == "direct":
            sources = search_companies(query.market, query.keyword.strip())
            job_store.update(job_id, status="succeeded", sources=sources)
            return
        if query.source == "live":
            sources = search_live(job_id, query.market, query.keyword.strip())
            job_store.update(job_id, status="succeeded", sources=sources)
            return
        if query.source == "webhook_test":
            results = DiscoveryResults.model_validate(request_discovery(query.market, query.keyword.strip())).results
        else:
            results = list_prospects(query.market, query.keyword)
        job_store.update(job_id, status="succeeded", results=results)
    except HTTPException as error:
        job_store.update(job_id, status="failed", error=str(error.detail))
    except WebhookNotConfigured:
        job_store.update(job_id, status="failed", error="Live search has not been configured.")
    except TavilySearchError as error:
        job_store.update(job_id, status="failed", error=str(error))
    except WebhookUnavailable:
        job_store.update(job_id, status="failed", error="Activepieces could not return the live search results.")
    except Exception:
        job_store.update(job_id, status="failed", error="Discovery failed unexpectedly.")
        raise


@app.post("/api/discovery/jobs", status_code=202)
def submit_discovery_job(
    query: DiscoveryJobRequest,
    tasks: BackgroundTasks,
    response: Response,
    user: dict = Depends(current_user),
) -> DiscoveryJob:
    try:
        job = job_store.create(query, user["id"])
    except TooManyJobs as error:
        raise HTTPException(
            503,
            "Discovery is busy. Please try again shortly.",
        ) from error

    response.headers["Location"] = f"/api/discovery/jobs/{job.id}"
    tasks.add_task(process_discovery_job, job.id, query)

    return job


@app.get("/api/discovery/jobs/{job_id}")
def get_discovery_job(
    job_id: UUID,
    response: Response,
    user: dict = Depends(current_user),
) -> DiscoveryJob:
    job = job_store.get(job_id, user["id"])
    if job is None:
        raise HTTPException(404, "Discovery job not found.")
    response.headers["Cache-Control"] = "no-store"
    return job


@app.post("/api/discovery/jobs/{job_id}/extract", response_model=ExtractedCompanies)
def extract_job_companies(
    job_id: UUID,
    user: dict = Depends(current_user),
) -> ExtractedCompanies:
    job = job_store.get(job_id, user["id"])
    if job is None:
        raise HTTPException(404, "Search job not found.")
    if job.status != "succeeded" or job.sources is None:
        raise HTTPException(400, "A completed web search with sources is required.")
    reserve(user["id"], "gemini")
    try:
        return extract_companies(job.sources)
    except ExtractionError as error:
        raise HTTPException(502, str(error)) from error



@app.get("/api/companies")
def list_companies(user: dict = Depends(current_user)):
    from sqlalchemy import select
    from sqlalchemy.exc import SQLAlchemyError
    from sqlalchemy.orm import Session

    from .database import create_database_engine
    from .db_models import Company

    try:
        engine = create_database_engine()
    except RuntimeError as error:
        raise HTTPException(
            status_code=503,
            detail="Database connection is not configured.",
        ) from error

    try:
        with Session(engine) as session:
            companies = session.scalars(
                select(Company).where(Company.user_id == user["id"]).order_by(Company.id)
            ).all()

            return [
                {
                    "id": company.id,
                    "name": company.name,
                    "domain": company.domain,
                    "market": company.market,
                    "industry": company.industry,
                    "stage": company.stage,
                    "score": company.score,
                    "follow_up": company.follow_up,
                    "description": company.description,
                    "fit_reason": company.fit_reason,
                    "source_url": company.source_url,
                    "created_at": company.created_at,
                }
                for company in companies
            ]
    except SQLAlchemyError as error:
        raise HTTPException(
            status_code=503,
            detail="Could not read companies from the database.",
        ) from error
    finally:
        engine.dispose()


@app.get("/api/companies-export.xlsx")
def export_companies_excel(user: dict = Depends(current_user)):
    from .excel_export import make_workbook

    return Response(
        content=make_workbook(list_companies(user)),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="prospectflow-prospects.xlsx"', "Cache-Control": "no-store"},
    )



from pydantic import BaseModel, Field
from pydantic import field_validator
from urllib.parse import urlsplit


class CompanyCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    domain: str = Field(min_length=1, max_length=255)
    market: str | None = Field(default=None, max_length=100)
    industry: str | None = None
    stage: str | None = None
    score: int | None = Field(default=None, ge=0, le=100)
    follow_up: bool | None = None
    description: str | None = None
    fit_reason: str | None = None
    source_url: str | None = Field(default=None, max_length=2048)

    @field_validator("source_url")
    @classmethod
    def validate_source_url(cls, value: str | None) -> str | None:
        if value is None or not value.strip():
            return None
        value = value.strip()
        try:
            parsed = urlsplit(value)
            if (parsed.scheme.lower() not in ("http", "https") or not parsed.hostname
                    or parsed.username is not None or parsed.password is not None
                    or any(char.isspace() for char in value)):
                raise ValueError("Source must be a valid HTTP or HTTPS URL.")
            parsed.port
        except ValueError as error:
            raise ValueError("Source must be a valid HTTP or HTTPS URL.") from error
        return value

    @field_validator("domain")
    @classmethod
    def normalize_domain(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Domain cannot be empty.")

        url = value if "://" in value else f"https://{value}"

        try:
            parsed = urlsplit(url)
            hostname = parsed.hostname
            port = parsed.port
        except ValueError as error:
            raise ValueError("Invalid domain.") from error

        if (
            parsed.scheme.lower() not in ("http", "https")
            or not hostname
            or parsed.username is not None
            or parsed.password is not None
            or port is not None
            or any(character.isspace() for character in hostname)
        ):
            raise ValueError("Invalid domain.")

        hostname = hostname.lower().rstrip(".")
        if hostname.startswith("www."):
            hostname = hostname[4:]

        try:
            hostname = hostname.encode("idna").decode("ascii")
        except UnicodeError as error:
            raise ValueError("Invalid domain.") from error

        if not hostname or "." not in hostname or len(hostname) > 255:
            raise ValueError("Invalid domain.")

        return hostname


@app.post("/api/companies", status_code=201)
def create_company(company: CompanyCreate, user: dict = Depends(current_user)):
    from sqlalchemy.exc import IntegrityError, SQLAlchemyError
    from sqlalchemy.orm import Session

    from .database import create_database_engine
    from .db_models import Company

    try:
        engine = create_database_engine()
    except RuntimeError as error:
        raise HTTPException(
            status_code=503,
            detail="Database connection is not configured.",
        ) from error

    try:
        with Session(engine) as session:

            new_company = Company(
                user_id=user["id"],
                name=company.name,
                domain=company.domain,
                market=company.market,
                industry=company.industry,
                stage=company.stage,
                score=company.score,
                follow_up=company.follow_up,
                description=company.description,
                fit_reason=company.fit_reason,
                source_url=company.source_url,
            )
            session.add(new_company)
            session.commit()
            session.refresh(new_company)

            return {
                "id": new_company.id,
                "name": new_company.name,
                "domain": new_company.domain,
                "market": new_company.market,
                "created_at": new_company.created_at,
            }
    except IntegrityError as error:
        raise HTTPException(
            status_code=409,
            detail="A company with this domain already exists.",
        ) from error
    except SQLAlchemyError as error:
        raise HTTPException(
            status_code=503,
            detail="Could not save the company.",
        ) from error
    finally:
        engine.dispose()



@app.put("/api/companies/{company_id}")
def update_company(company_id: int, company: CompanyCreate, user: dict = Depends(current_user)):
    from sqlalchemy.exc import IntegrityError, SQLAlchemyError
    from sqlalchemy.orm import Session

    from .database import create_database_engine
    from .db_models import Company

    try:
        engine = create_database_engine()
    except RuntimeError as error:
        raise HTTPException(
            status_code=503,
            detail="Database connection is not configured.",
        ) from error

    try:
        with Session(engine) as session:
            existing = session.get(Company, company_id)
            if existing is None or existing.user_id != user["id"]:
                raise HTTPException(status_code=404, detail="Company not found.")

            existing.name = company.name
            existing.domain = company.domain
            existing.market = company.market
            existing.industry = company.industry
            existing.stage = company.stage
            existing.score = company.score
            existing.follow_up = company.follow_up
            existing.description = company.description
            existing.fit_reason = company.fit_reason
            if "source_url" in company.model_fields_set:
                existing.source_url = company.source_url
            session.commit()
            session.refresh(existing)

            return {
                "id": existing.id,
                "name": existing.name,
                "domain": existing.domain,
                "market": existing.market,
                "created_at": existing.created_at,
            }
    except IntegrityError as error:
        raise HTTPException(
            status_code=409,
            detail="A company with this domain already exists.",
        ) from error
    except SQLAlchemyError as error:
        raise HTTPException(
            status_code=503,
            detail="Could not update the company.",
        ) from error
    finally:
        engine.dispose()


@app.post("/api/companies/{company_id}/score")
def score_saved_company(company_id: int, user: dict = Depends(current_user)):
    from sqlalchemy.exc import SQLAlchemyError
    from sqlalchemy.orm import Session

    from .database import create_database_engine
    from .db_models import Company

    try:
        engine = create_database_engine()
    except RuntimeError as error:
        raise HTTPException(503, "Database connection is not configured.") from error
    try:
        with Session(engine) as session:
            company = session.get(Company, company_id)
            if company is None or company.user_id != user["id"]:
                raise HTTPException(404, "Company not found.")
            company.score, company.fit_reason = score_company(company)
            session.commit()
            return {"id": company.id, "score": company.score, "fit_reason": company.fit_reason}
    except SQLAlchemyError as error:
        raise HTTPException(503, "Could not save the company score.") from error
    finally:
        engine.dispose()


@app.delete("/api/companies/{company_id}", status_code=204)
def delete_company(company_id: int, user: dict = Depends(current_user)):
    from sqlalchemy.exc import SQLAlchemyError
    from sqlalchemy.orm import Session

    from .database import create_database_engine
    from .db_models import Company

    try:
        engine = create_database_engine()
    except RuntimeError as error:
        raise HTTPException(
            status_code=503,
            detail="Database connection is not configured.",
        ) from error

    try:
        with Session(engine) as session:
            existing = session.get(Company, company_id)
            if existing is None or existing.user_id != user["id"]:
                raise HTTPException(status_code=404, detail="Company not found.")

            session.delete(existing)
            session.commit()
            return Response(status_code=204)
    except SQLAlchemyError as error:
        raise HTTPException(
            status_code=503,
            detail="Could not delete the company.",
        ) from error
    finally:
        engine.dispose()



@app.get("/api/search-history")
def list_search_history(user: dict = Depends(current_user)):
    from sqlalchemy import text
    from sqlalchemy.exc import SQLAlchemyError

    from .database import create_database_engine

    try:
        engine = create_database_engine()
    except RuntimeError as error:
        raise HTTPException(
            status_code=503,
            detail="Database connection is not configured.",
        ) from error

    try:
        with engine.connect() as connection:
            rows = connection.execute(
                text(
                    """
                    SELECT id, keyword, market, source, status,
                           created_at, completed_at
                    FROM search_history
                    WHERE user_id = :user_id
                    ORDER BY created_at DESC
                    LIMIT 100
                    """
                ),
                {"user_id": user["id"]},
            ).mappings().all()

            return [dict(row) for row in rows]
    except SQLAlchemyError as error:
        raise HTTPException(
            status_code=503,
            detail="Could not read search history.",
        ) from error
    finally:
        engine.dispose()
class FollowUpUpdate(BaseModel):
    follow_up: bool


@app.put("/api/companies/{company_id}/follow-up")
def update_company_follow_up(
    company_id: int,
    update: FollowUpUpdate,
    user: dict = Depends(current_user),
):
    from sqlalchemy import text
    from sqlalchemy.exc import SQLAlchemyError

    from .database import create_database_engine

    try:
        engine = create_database_engine()
    except RuntimeError as error:
        raise HTTPException(
            503, "Database connection is not configured."
        ) from error

    try:
        with engine.begin() as connection:
            result = connection.execute(
                text("""
                    UPDATE companies
                    SET follow_up = :follow_up
                    WHERE id = :company_id AND user_id = :user_id
                """),
                {
                    "company_id": company_id,
                    "follow_up": update.follow_up,
                    "user_id": user["id"],
                },
            )

            if result.rowcount == 0:
                raise HTTPException(404, "Company not found.")

            return {
                "company_id": company_id,
                "follow_up": update.follow_up,
            }

    except SQLAlchemyError as error:
        raise HTTPException(
            503, "Could not update follow-up status."
        ) from error
    finally:
        engine.dispose()
