import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { markets } from '../prospects'

type SubmittedJob = { id: string; keyword: string }

export function BatchSearch() {
  const [keywords, setKeywords] = useState('')
  const [market, setMarket] = useState('Sweden')
  const liveSearchEnabled = import.meta.env.VITE_LIVE_SEARCH === '1'
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState<SubmittedJob[]>([])
  const [message, setMessage] = useState('')
  const active = useRef(false)

  async function submitBatch() {
    if (active.current || !liveSearchEnabled) return
    const words = keywords.split('\n').map((word) => word.trim()).filter(Boolean)
    if (words.length === 0 || words.length > 5) {
      setMessage('Enter between 1 and 5 keywords, one per line.')
      return
    }

    active.current = true
    setSubmitting(true)
    setSubmitted([])
    setMessage('')
    const completed: SubmittedJob[] = []

    try {
      for (const keyword of words) {
        try {
          const response = await fetch('/api/discovery/jobs', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ keyword, market, source: 'direct' }),
          })
          if (response.status === 429) {
            const body = await response.json().catch(() => ({}))
            throw new Error(typeof body.detail === 'string' ? body.detail : 'Daily search limit reached.')
          }
          if (!response.ok) throw new Error('Submission failed')
          const job: { id: string } = await response.json()
          completed.push({ id: job.id, keyword })
          setSubmitted([...completed])
        } catch (reason) {
          const detail = reason instanceof Error ? reason.message : 'Submission failed.'
          setMessage(`${detail} ${completed.length} task(s) confirmed. Check Search History before trying again.`)
          return
        }
      }
      setMessage(`${completed.length} search task(s) submitted. Open Search History to check their results.`)
    } finally {
      active.current = false
      setSubmitting(false)
    }
  }

  return (
    <>
      <header className="page-heading">
        <div><h1>Batch Search</h1><p>Submit up to five searches at once.</p></div>
      </header>
      <section className="panel company-detail batch-search-form">
        <label htmlFor="batch-market">Market</label>
        <select id="batch-market" value={market} onChange={(event) => setMarket(event.target.value)} disabled={submitting}>
          {markets.map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
        <label htmlFor="batch-keywords">Keywords — one per line, up to 5</label>
        <textarea id="batch-keywords" rows={6} value={keywords} onChange={(event) => setKeywords(event.target.value)} placeholder={'workflow\nfintech\nsales'} disabled={submitting} />
        <p>Each keyword creates a web search and counts toward your daily search limit.</p>
        {!liveSearchEnabled && <p role="status">Web search is currently unavailable.</p>}
        <button className="button button-primary" type="button" disabled={submitting || !liveSearchEnabled} onClick={() => void submitBatch()}>
          {submitting ? 'Submitting…' : 'Submit batch'}
        </button>
        {message && <p role="status">{message}</p>}
      </section>
      {submitted.length > 0 && (
        <section className="panel company-detail detail-section">
          <h2>Submitted searches</h2>
          <ul>{submitted.map((job) => <li key={job.id}>{job.keyword}</li>)}</ul>
          <p><Link className="text-link" to="/search-history">Open Search History</Link></p>
        </section>
      )}
    </>
  )
}
