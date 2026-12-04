import { useEffect, useState } from 'react'

type Draft = {
  id: number
  subject: string
  body: string
  created_at: string
}

export function EmailDrafts({ companyId }: { companyId: string }) {
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [offering, setOffering] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadDrafts() {
      try {
        const response = await fetch(
          `/api/companies/${encodeURIComponent(companyId)}/drafts`,
          { signal: controller.signal },
        )

        if (!response.ok) throw new Error()

        const data: Draft[] = await response.json()
        setDrafts(data)
      } catch {
        if (!controller.signal.aborted) {
          setMessage('Could not load drafts.')
        }
      }
    }

    void loadDrafts()

    return () => controller.abort()
  }, [companyId])

    async function generateDraft() {
    if (generating) return

    setGenerating(true)
    setMessage('')

    try {
      const response = await fetch(
        `/api/companies/${encodeURIComponent(companyId)}/drafts/generate`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ offering: offering.trim() }),
        },
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          typeof data.detail === 'string'
            ? data.detail
            : 'Could not generate the draft.',
        )
      }

      setSubject(data.subject)
      setBody(data.body)
      setMessage('Draft generated. Review it before saving.')
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Could not generate the draft.',
      )
    } finally {
      setGenerating(false)
    }
  }

  async function saveDraft(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (saving) return

    setSaving(true)
    setMessage('')

    try {
      const response = await fetch(
        `/api/companies/${encodeURIComponent(companyId)}/drafts`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subject: subject.trim(),
            body: body.trim(),
          }),
        },
      )

      if (!response.ok) throw new Error()

      const saved: Draft = await response.json()

      setDrafts((previous) => [saved, ...previous])
      setSubject('')
      setBody('')
      setMessage('Draft saved.')
    } catch {
      setMessage('Could not save the draft.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="panel company-detail detail-section">
      <h2>Email drafts</h2>
      <p>Write and save drafts for review. Emails are not sent.</p>
            <label>
        Your product or service
        <input
          maxLength={1000}
          value={offering}
          onChange={(event) => setOffering(event.target.value)}
          placeholder="e.g. pricing research for B2B SaaS companies"
        />
      </label>

      <p>Generating will replace the current subject and draft text.</p>

      <button
        className="button button-primary"
        type="button"
        disabled={generating}
        onClick={() => void generateDraft()}
      >
        {generating ? 'Generating…' : 'Generate with Gemini'}
      </button>

      <form className="search-form" onSubmit={(event) => void saveDraft(event)}>
        <label>
          Subject
          <input
            required
            maxLength={300}
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
          />
        </label>

        <label>
          Draft
          <textarea
            required
            maxLength={10000}
            rows={8}
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
        </label>

        <button
          className="button button-primary"
          type="submit"
          disabled={saving}
        >
          {saving ? 'Saving…' : 'Save draft'}
        </button>
      </form>

      {message && <p role="status">{message}</p>}

      <h3>Saved drafts</h3>

      {drafts.length === 0 && <p>No drafts saved yet.</p>}

      {drafts.map((draft) => (
        <article className="detail-section" key={draft.id}>
          <h4>{draft.subject}</h4>
          <p style={{ whiteSpace: 'pre-wrap' }}>{draft.body}</p>
        </article>
      ))}
    </section>
  )
}