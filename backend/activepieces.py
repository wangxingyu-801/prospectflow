import json
import os
from time import monotonic, sleep
from urllib.error import URLError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from uuid import UUID, uuid4

from pydantic import ValidationError

from .models import LiveSearchResults, SearchSource


class WebhookNotConfigured(Exception):
    pass


class WebhookUnavailable(Exception):
    pass


class RejectRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


webhook_client = build_opener(RejectRedirects())


def call_webhook(payload: dict, *, synchronous: bool = True) -> object:
    url = os.getenv("ACTIVEPIECES_WEBHOOK_URL", "")
    secret = os.getenv("ACTIVEPIECES_WEBHOOK_SECRET", "")
    address = urlsplit(url)
    if (
        not secret
        or address.scheme != "https"
        or address.netloc != "cloud.activepieces.com"
        or not address.path.startswith("/api/v1/webhooks/")
        or not address.path.endswith("/sync")
        or address.query
        or address.fragment
    ):
        raise WebhookNotConfigured

    request = Request(
        url if synchronous else url.removesuffix("/sync"),
        method="POST",
        data=json.dumps(payload).encode(),
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "NordicProspectAI/0.1",
            "X-Nordic-Webhook-Secret": secret,
        },
    )
    try:
        with webhook_client.open(request, timeout=25) as response:
            if not synchronous:
                return None
            data = response.read(1_000_001)
            if len(data) > 1_000_000:
                raise WebhookUnavailable
            return json.loads(data)
    except (TimeoutError, URLError, ValueError) as error:
        raise WebhookUnavailable from error


def request_discovery(market: str | None, keyword: str) -> object:
    reply = decode_webhook_response(call_webhook({
        "action": "status",
        "jobId": str(uuid4()),
        "market": market,
        "keyword": keyword,
    }))
    return {"results": []} if reply == {"status": "pending"} else reply


def decode_webhook_response(reply: object) -> object:
    try:
        return json.loads(reply) if isinstance(reply, str) else reply
    except ValueError as error:
        raise WebhookUnavailable from error


def search_live(job_id: UUID, market: str | None, keyword: str) -> list[SearchSource]:
    region = market or "the Nordic countries"
    query = f"B2B SaaS companies based in {region}"
    if keyword:
        query += f" offering {keyword}"
    key = str(job_id)
    call_webhook({"action": "start", "jobId": key, "query": query}, synchronous=False)

    deadline = monotonic() + 420
    delay = 2
    consecutive_errors = 0
    while monotonic() < deadline:
        try:
            reply = decode_webhook_response(call_webhook({"action": "status", "jobId": key}))
            consecutive_errors = 0
        except WebhookUnavailable:
            consecutive_errors += 1
            if consecutive_errors >= 3:
                raise
            reply = None
        if reply is None or reply == {"status": "pending"}:
            sleep(min(delay, max(0, deadline - monotonic())))
            delay = min(delay + 2, 15)
            continue
        try:
            rows = LiveSearchResults.model_validate(reply).results
        except ValidationError as error:
            raise WebhookUnavailable from error
        return list({str(row.url): row for row in rows}.values())
    raise WebhookUnavailable
