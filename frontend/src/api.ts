import type { Prospect } from './prospects'

export type DiscoveryFilters = { market?: string; keyword?: string }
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
  filters: DiscoveryFilters & { source: 'demo' | 'live' },
  signal: AbortSignal,
): Promise<DiscoveryJob> {
  const response = await fetch('/api/discovery/jobs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(filters),
    signal,
  })
  if (!response.ok) throw new Error(`Discovery submission failed with status ${response.status}`)
  return response.json()
}

export async function fetchDiscoveryJob(id: string, signal: AbortSignal): Promise<DiscoveryJob> {
  const response = await fetch(`/api/discovery/jobs/${encodeURIComponent(id)}`, { signal })
  if (response.status === 404) throw new Error('This search is no longer available. Submit it again to get new results.')
  if (!response.ok) throw new Error('Could not read the search status. Reload the page to try again.')
  return response.json()
}
