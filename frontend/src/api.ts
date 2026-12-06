import type { Prospect } from './prospects'

export type DiscoveryFilters = { market?: string; keyword?: string }
export class SignInRequiredError extends Error {}
export type SearchSource = { title: string; url: string; content: string }
export type DiscoveryJob = {
  id: string
  status: 'queued' | 'running' | 'succeeded' | 'failed'
  results: Prospect[] | null
  sources: SearchSource[] | null
  error: string | null
}

export async function fetchProspects(
  filters: DiscoveryFilters,
  signal: AbortSignal,
): Promise<Prospect[]> {
  const params = new URLSearchParams()
  if (filters.market) params.set('market', filters.market)
  if (filters.keyword) params.set('keyword', filters.keyword)

  const response = await fetch(`/api/prospects?${params}`, { signal })
  if (!response.ok) throw new Error(`Prospects request failed with status ${response.status}`)
  return response.json()
}

export async function submitDiscoveryJob(
  filters: DiscoveryFilters & { source: 'demo' | 'live' | 'direct' },
  signal: AbortSignal,
): Promise<DiscoveryJob> {
  const response = await fetch('/api/discovery/jobs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(filters),
    signal,
  })
  if (response.status === 429) {
    const body = await response.json().catch(() => ({}))
    throw new Error(typeof body.detail === 'string' ? body.detail : 'Daily search limit reached.')
  }
  if (!response.ok) throw new Error(`Discovery submission failed with status ${response.status}`)
  return response.json()
}

export async function fetchDiscoveryJob(id: string, signal: AbortSignal): Promise<DiscoveryJob> {
  const response = await fetch(`/api/discovery/jobs/${encodeURIComponent(id)}`, { signal })
  if (response.status === 404) throw new Error('This search is no longer available. Submit it again to get new results.')
  if (!response.ok) throw new Error('Could not read the search status. Reload the page to try again.')
  return response.json()
}


type DatabaseCompany = {
  id: number
  name: string
  domain: string
  market: string | null
  industry: string | null
  stage: string | null
  score: number | null
  follow_up: boolean | null
  description: string | null
  fit_reason: string | null
  source_url: string | null
}

export async function fetchDatabaseProspects(
  signal: AbortSignal,
): Promise<Prospect[]> {
  const response = await fetch('/api/companies', { signal })

  if (response.status === 401) throw new SignInRequiredError('Please sign in.')
  if (!response.ok) {
    throw new Error('Could not load database companies.')
  }

  const companies: DatabaseCompany[] = await response.json()

  return companies.map((company) => ({
    id: String(company.id),
    name: company.name,
    domain: company.domain,
    market: company.market ?? 'Not set',
    industry: company.industry ?? 'Not set',
    stage: company.stage ?? 'Not set',
    score: company.score,
    followUp: company.follow_up,
    description: company.description ?? 'Not set',
    fitReason: company.fit_reason ?? 'Not set',
    sourceUrl: company.source_url,
  }))
}
