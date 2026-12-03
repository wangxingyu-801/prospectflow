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
}

export const prospects: Prospect[] = [
  { id: 'birchflow', name: 'Birchflow', domain: 'birchflow.example', market: 'Sweden', industry: 'Workflow automation', stage: 'Qualified', score: 92, followUp: true, description: 'Workflow software for operations teams that coordinate approvals across departments.' },
  { id: 'fjordledger', name: 'Fjordledger', domain: 'fjordledger.example', market: 'Norway', industry: 'Finance', stage: 'Contacted', score: 88, followUp: true, description: 'Financial reporting software for businesses that standardise month-end close.' },
  { id: 'northsignal', name: 'Northsignal', domain: 'northsignal.example', market: 'Denmark', industry: 'Analytics', stage: 'Discovered', score: 81, followUp: false, description: 'Product analytics software for B2B teams that monitor account adoption.' },
  { id: 'sisucloud', name: 'Sisucloud', domain: 'sisucloud.example', market: 'Finland', industry: 'Cloud infrastructure', stage: 'Discovered', score: 76, followUp: false, description: 'Cloud cost monitoring software for platform engineering teams.' },
  { id: 'mossdesk', name: 'Mossdesk', domain: 'mossdesk.example', market: 'Sweden', industry: 'Customer support', stage: 'Replied', score: 85, followUp: true, description: 'Customer support software for teams that handle shared inboxes and service requests.' },
  { id: 'havnstudio', name: 'Havnstudio', domain: 'havnstudio.example', market: 'Denmark', industry: 'Workflow automation', stage: 'Qualified', score: 83, followUp: false, description: 'Collaboration software for agencies that manage client assets and approvals.' },
  { id: 'arcticops', name: 'Arcticops', domain: 'arcticops.example', market: 'Finland', industry: 'Cloud infrastructure', stage: 'Discovered', score: 74, followUp: false, description: 'Incident response software for engineering and on-call teams.' },
  { id: 'pinebooks', name: 'Pinebooks', domain: 'pinebooks.example', market: 'Norway', industry: 'Finance', stage: 'Contacted', score: 80, followUp: false, description: 'Invoice reconciliation software for small business finance teams.' },
]
