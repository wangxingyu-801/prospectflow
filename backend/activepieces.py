import json
import os
from urllib.error import URLError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener


class WebhookNotConfigured(Exception):
    pass


class WebhookUnavailable(Exception):
    pass


class RejectRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


webhook_client = build_opener(RejectRedirects())


def request_discovery(market: str | None, keyword: str) -> object:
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
        url,
        method="POST",
        data=json.dumps({"market": market, "keyword": keyword}).encode(),
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "NordicProspectAI/0.1",
            "X-Nordic-Webhook-Secret": secret,
        },
    )
    try:
        with webhook_client.open(request, timeout=25) as response:
            return json.load(response)
    except (TimeoutError, URLError, ValueError) as error:
        raise WebhookUnavailable from error
