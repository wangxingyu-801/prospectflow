"""Build consistent company search queries for all search providers."""


def build_company_query(market: str | None, keyword: str) -> str:
    region = market.strip() if market and market.strip() else "worldwide"
    industry = keyword.strip()
    if industry:
        return f"{industry} companies in {region}" if region != "worldwide" else f"{industry} companies worldwide"
    return f"companies based in {region}"
