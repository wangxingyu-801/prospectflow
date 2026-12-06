"""Transparent, illustrative scoring based only on the saved company fields."""


def score_company(company) -> tuple[int, str]:
    text = f"{company.industry or ''} {company.description or ''}".casefold()
    score = 0
    reasons = []
    if any(term in text for term in ('saas', 'software', 'cloud-based', 'cloud based')):
        score += 50
        reasons.append('Software or SaaS mentioned in saved profile (+50)')
    if any(term in text for term in ('pricing', 'subscription', 'recurring revenue', 'monetization', 'monetisation', 'packaging')):
        score += 30
        reasons.append('Pricing or recurring-revenue terms mentioned (+30)')
    if company.source_url:
        score += 20
        reasons.append('Source link saved (+20)')
    if not reasons:
        reasons.append('No scoring signals found in saved fields')
    return score, '; '.join(reasons) + '. Illustrative rule-based score; verify evidence.'
