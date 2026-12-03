from pathlib import Path
from typing import Annotated, Literal

from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field, TypeAdapter, ValidationError

from .activepieces import WebhookNotConfigured, WebhookUnavailable, request_discovery

Market = Literal["Sweden", "Denmark", "Finland", "Norway"]
Stage = Literal["Discovered", "Qualified", "Contacted", "Replied"]


class Prospect(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    name: str
    domain: str
    market: Market
    industry: str
    stage: Stage
    score: int = Field(ge=0, le=100)
    follow_up: bool = Field(alias="followUp")
    description: str
    fit_reason: str = Field(alias="fitReason")

    def matches_keyword(self, keyword: str) -> bool:
        fields = (self.name, self.domain, self.industry, self.description)
        return any(keyword in value.casefold() for value in fields)


class DiscoveryQuery(BaseModel):
    market: Market | None = None
    keyword: str = Field(default="", max_length=100)


class DiscoveryResults(BaseModel):
    results: list[Prospect]


fixture_path = Path(__file__).parent / "data" / "prospects.json"
demo_prospects = TypeAdapter(list[Prospect]).validate_json(fixture_path.read_bytes())

app = FastAPI(title="Nordic Prospect AI")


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
