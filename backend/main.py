from pathlib import Path
from typing import Annotated, Literal

from fastapi import FastAPI, Query
from pydantic import BaseModel, ConfigDict, Field, TypeAdapter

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
