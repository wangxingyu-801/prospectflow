import os
import time

from pydantic import ValidationError
from requests.exceptions import HTTPError
from tavily import TavilyClient

from .models import SearchSource


class TavilySearchError(Exception):
    pass


def search_companies(market: str | None, keyword: str) -> list[SearchSource]:
    api_key = os.environ.get("TAVILY_API_KEY")
    if not api_key:
        raise TavilySearchError("Tavily API key is not configured.")

    region = market or "the Nordic countries"
    query = f"B2B SaaS companies based in {region}"

    if keyword.strip():
        query += f" offering {keyword.strip()}"

    try:
        client = TavilyClient(api_key=api_key)
        for attempt in range(2):
            try:
                response = client.search(
                    query=query,
                    search_depth="basic",
                    max_results=5,
                    timeout=30,
                )
                break
            except HTTPError as error:
                status = error.response.status_code if error.response is not None else None
                if status not in {500, 502, 503, 504} or attempt == 1:
                    raise
                time.sleep(1)

        sources = [
            SearchSource.model_validate(
                {
                    "title": item.get("title") or "Untitled source",
                    "url": item["url"],
                    "content": item.get("content") or "",
                }
            )
            for item in response.get("results", [])
        ]
    except (KeyError, TypeError, ValidationError) as error:
        raise TavilySearchError("Tavily returned invalid results.") from error
    except Exception as error:
        raise TavilySearchError("Tavily search failed.") from error

    return list({str(source.url): source for source in sources}.values())
