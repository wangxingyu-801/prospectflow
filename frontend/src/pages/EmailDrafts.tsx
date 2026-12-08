import { useTranslation } from '../i18n'
import { useEffect, useRef, useState } from 'react'
import { Pencil } from 'lucide-react'

type Draft = {
  id: number
  subject: string
  body: string
  created_at: string
}

export function EmailDrafts({ companyId }: { companyId: string }) {
  const t = useTranslation()
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [offering, setOffering] = useState('')
  const subjectRef = useRef<HTMLInputElement>(null)
  const bodyRef = useRef<HTMLTextAreaElement>(null)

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
    <section className="panel company-detail detail-section email-drafts">
      <h2>{t("Email drafts")}</h2>
      <label className="email-field">
        <span>{t("Your product or service")}</span>
        <input
          maxLength={1000}
          value={offering}
          onChange={(event) => setOffering(event.target.value)}
          placeholder={t("e.g. pricing research for B2B SaaS companies")}
        />
      </label>

      <button
        className="button button-primary"
        type="button"
        disabled={generating}
        onClick={() => void generateDraft()}
      >
        {generating ? t("Generating…") : t("Generate with Gemini")}
      </button>

      <form className="email-draft-form" onSubmit={(event) => void saveDraft(event)}>
        <div className="email-field">
          <div className="email-field-heading"><label htmlFor={`draft-subject-${companyId}`}>{t("Subject")}</label>
            <button type="button" className="email-edit-button" aria-label="Edit subject" onClick={() => subjectRef.current?.focus()}><Pencil size={16} aria-hidden="true" /></button></div>
          <input
            id={`draft-subject-${companyId}`}
            ref={subjectRef}
            required
            maxLength={300}
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
          />
        </div>

        <div className="email-field">
          <div className="email-field-heading"><label htmlFor={`draft-body-${companyId}`}>{t("Draft")}</label>
            <button type="button" className="email-edit-button" aria-label="Edit draft" onClick={() => bodyRef.current?.focus()}><Pencil size={16} aria-hidden="true" /></button></div>
          <textarea
            id={`draft-body-${companyId}`}
            ref={bodyRef}
            required
            maxLength={10000}
            rows={8}
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
        </div>

        <button
          className="button button-primary"
          type="submit"
          disabled={saving}
        >
          {saving ? t("Saving…") : t("Save draft")}
        </button>
      </form>

      {message && <p role="status">{t(message)}</p>}

      <h3>{t("Saved drafts")}</h3>

      {drafts.length === 0 && <p>{t("No drafts saved yet.")}</p>}

      {drafts.map((draft) => (
        <article className="detail-section" key={draft.id}>
          <h4>{draft.subject}</h4>
          <p style={{ whiteSpace: 'pre-wrap' }}>{draft.body}</p>
        </article>
      ))}
    </section>
  )
}
