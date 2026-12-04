export const stages = ['Discovered', 'Qualified', 'Contacted', 'Replied'] as const
export const markets = ['Sweden', 'Denmark', 'Finland', 'Norway'] as const

export interface Prospect {
  id: string
  name: string
  domain: string
  market: string
  industry: string
  stage: string
  score: number | null
  followUp: boolean | null
  description: string
  fitReason: string
}
