import type { Prospect } from './prospects'

export async function fetchProspects(
  filters: { market?: string; keyword?: string },
  signal: AbortSignal,
): Promise<Prospect[]> {
  const params = new URLSearchParams()
  if (filters.market) params.set('market', filters.market)
  if (filters.keyword) params.set('keyword', filters.keyword)

  const response = await fetch(`/api/prospects?${params}`, { signal })
  if (!response.ok) throw new Error(`Prospects request failed with status ${response.status}`)
  return response.json()
}
