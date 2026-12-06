from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, HttpUrl, StringConstraints

Market = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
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



class DiscoveryJobRequest(DiscoveryQuery):
    source: Literal["demo", "webhook_test", "live", "direct"] = "demo"


class SearchSource(BaseModel):
    title: str
    url: HttpUrl
    content: str


class LiveSearchResults(BaseModel):
    results: list[SearchSource]


class DiscoveryJob(BaseModel):
    id: UUID
    status: Literal["queued", "running", "succeeded", "failed"]
    results: list[Prospect] | None = None
    sources: list[SearchSource] | None = None
    error: str | None = None
