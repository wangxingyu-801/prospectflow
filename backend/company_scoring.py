"""Transparent, illustrative scoring based only on the saved company fields."""


def score_company(company) -> tuple[int, str]:
    text = f"{company.industry or ''} {company.description or ''}".casefold()
    score = 0
    reasons = []
    if (company.market or '').strip().casefold() in {'sweden', 'denmark', 'finland', 'norway'}:
        score += 30
        reasons.append('Nordic market recorded (+30)')
    if any(term in text for term in ('saas', 'software', 'cloud-based', 'cloud based')):
        score += 35
        reasons.append('Software or SaaS mentioned in saved profile (+35)')
    if any(term in text for term in ('pricing', 'subscription', 'recurring revenue', 'monetization', 'monetisation', 'packaging')):
        score += 20
        reasons.append('Pricing or recurring-revenue terms mentioned (+20)')
    if company.source_url:
        score += 15
        reasons.append('Source link saved (+15)')
    if not reasons:
        reasons.append('No scoring signals found in saved fields')
    return score, '; '.join(reasons) + '. Illustrative rule-based score; verify evidence.'
