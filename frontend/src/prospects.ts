export const stages = ['Discovered', 'Qualified', 'Contacted', 'Replied'] as const
export const markets = ['Sweden', 'Denmark', 'Finland', 'Norway'] as const

export interface Prospect {
  id: string
  name: string
  domain: string
  market: (typeof markets)[number]
  industry: string
  stage: (typeof stages)[number]
  score: number
  followUp: boolean
  description: string
  fitReason: string
}
