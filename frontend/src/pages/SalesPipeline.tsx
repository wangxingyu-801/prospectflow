import { useEffect, useState } from 'react'

type PipelineEvent = {
  id: number
  stage: string
  notes: string | null
  created_at: string
}

type Props = {
  companyId: string
  currentStage: string
  onUpdated?: () => void
}

export function SalesPipeline({
  companyId,
  currentStage,
  onUpdated,
}: Props) {
  const validStages = ['Discovered', 'Qualified', 'Contacted', 'Replied']

  const [stage, setStage] = useState(
    validStages.includes(currentStage) ? currentStage : 'Discovered',
  )
  const [events, setEvents] = useState<PipelineEvent[]>([])
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    async function loadEvents() {
      try {
        const response = await fetch(
          `/api/companies/${encodeURIComponent(companyId)}/pipeline`,
          { signal: controller.signal },
        )

        if (!response.ok) throw new Error()

        const data: PipelineEvent[] = await response.json()
        setEvents(data)
      } catch {
        if (!controller.signal.aborted) {
          setMessage('Could not load sales history.')
        }
      }
    }

    void loadEvents()

    return () => controller.abort()
  }, [companyId])

  async function saveStage() {
    if (saving) return

    setSaving(true)
    setMessage('')

    try {
      const response = await fetch(
        `/api/companies/${encodeURIComponent(companyId)}/pipeline`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ stage }),
        },
      )

      if (!response.ok) throw new Error()

      setMessage('Sales stage saved.')
      onUpdated?.()
    } catch {
      setMessage('Could not save the sales stage.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="panel company-detail detail-section">
      <h2>Sales progress</h2>

      <p>Current stage: {currentStage}</p>

      <label>
        Update stage
        <select
          value={stage}
          onChange={(event) => setStage(event.target.value)}
        >
          {validStages.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>

      <button
        className="button button-primary"
        type="button"
        disabled={saving}
        onClick={() => void saveStage()}
      >
        {saving ? 'Saving…' : 'Save stage'}
      </button>

      {message && <p role="status">{message}</p>}

      <h3>Stage history</h3>

      {events.length === 0 && <p>No stage changes recorded yet.</p>}

      {events.map((event) => (
        <p key={event.id}>
          {event.stage} · {new Date(event.created_at).toLocaleString()}
        </p>
      ))}
    </section>
  )
}