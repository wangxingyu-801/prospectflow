import { useMarketLabel, useTranslation } from '../i18n'
import { ArrowUpRight, Search } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { fetchDiscoveryJob, submitDiscoveryJob } from '../api'
import type { DiscoveryJob } from '../api'
import { ProspectTable } from '../ProspectTable'
import { markets } from '../prospects'
import { ExtractedCompanies } from './ExtractedCompanies'

export function Discover() {
  const t = useTranslation()
  const marketLabel = useMarketLabel()
  const [params, setParams] = useSearchParams()
  const jobId = params.get('job')
  const liveSearchEnabled = import.meta.env.VITE_LIVE_SEARCH === '1'
  const [job, setJob] = useState<DiscoveryJob | null>(null)
  const [pollError, setPollError] = useState<{ id: string; message: string } | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const submission = useRef<AbortController | null>(null)

  useEffect(() => () => submission.current?.abort(), [])

  useEffect(() => {
    if (!jobId) return
    const request = new AbortController()
    let timer: number | undefined

    async function poll(id: string) {
      try {
        const next = await fetchDiscoveryJob(id, request.signal)
        if (request.signal.aborted) return
        setJob(next)
        setPollError(null)
        if (next.status === 'queued' || next.status === 'running') {
          timer = window.setTimeout(() => void poll(id), 1200)
        }
      } catch (error) {
        if (!request.signal.aborted) {
          const message = error instanceof Error ? error.message : 'Could not read the search status.'
          setPollError({ id, message })
        }
      }
    }

    void poll(jobId)
    return () => {
      request.abort()
      window.clearTimeout(timer)
    }
  }, [jobId])

  async function search(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submission.current) return

    const values = new FormData(event.currentTarget)
    const keyword = String(values.get('keyword') ?? '').trim()
    const market = String(values.get('market') ?? '')
    if (!liveSearchEnabled) return
    const source = 'direct'
    const request = new AbortController()
    submission.current = request
    setSubmitting(true)
    setSubmitError('')

    try {
      const queued = await submitDiscoveryJob({ keyword, market: market || undefined, source }, request.signal)
      if (!request.signal.aborted) {
        setJob(queued)
        setPollError(null)
        setParams({ job: queued.id, keyword, market, source })
      }
    } catch (reason) {
      if (!request.signal.aborted) setSubmitError(reason instanceof Error ? reason.message : 'Could not submit the search. Please try again.')
    } finally {
      submission.current = null
      if (!request.signal.aborted) setSubmitting(false)
    }
  }

  const currentJob = jobId && job?.id === jobId ? job : null
  const error = pollError?.id === jobId ? pollError.message : currentJob?.error
  const rows = jobId ? currentJob?.results : null
  const sources = currentJob?.sources
  const pending = jobId && !error && !rows && !sources
  const waitingLabel = currentJob?.status === 'running' ? 'Searching in the background…' : 'Search submitted. Waiting for results…'

  return (
    <>
      <header className="page-heading">
        <div><h1>{t("Discover")}</h1><p>{t("Search the web for companies worldwide. Check company locations and sources before saving.")}</p></div>
      </header>
      <form className="panel search-form" onSubmit={(event) => void search(event)}>
        <label>{t("Company or industry")}
          <input key={jobId} name="keyword" maxLength={100} defaultValue={params.get('keyword') ?? ''} placeholder={t("e.g. workflow automation")} />
        </label>
        <label>{t("Market")}
          <select key={jobId} name="market" defaultValue={params.get('market') ?? ''}>
            <option value="">{t("Worldwide")}</option>
            {markets.map((market) => <option key={market} value={market}>{marketLabel(market)}</option>)}
          </select>
        </label>
        <button className="button button-primary disabled:opacity-65" type="submit" disabled={submitting || !liveSearchEnabled}>
          <Search size={16} aria-hidden="true" /> {submitting ? t("Submitting…") : t("Search")}
        </button>
      </form>
      {!liveSearchEnabled && <p className="panel empty-state mb-4" role="status">{t("Web search is currently unavailable.")}</p>}
      {submitError && <p className="panel empty-state mb-4" role="alert">{t(submitError)}</p>}
      <section className="panel" aria-labelledby="results-heading">
        <div className="panel-heading">
          <div>
            <h2 id="results-heading">{sources ? t("Web sources") : t("Search results")}</h2>
            {rows && <p role="status">{rows.length} {rows.length === 1 ? t("company") : t("companies")}</p>}
            {sources && <p role="status">{sources.length} {sources.length === 1 ? t("source") : t("sources")}</p>}
          </div>
        </div>
        {!jobId && <p className="empty-state">{t("Enter a company or industry and choose a market to start.")} <Link className="text-link" to="/search-history">{t("View search history")}</Link></p>}
        {pending && <p className="empty-state" role="status">{t(waitingLabel)}</p>}
        {error && <p className="empty-state" role="alert">{t(error)}</p>}
        {rows && <ProspectTable rows={rows} detailBase="/demo-prospects" />}
        {sources?.length === 0 && <p className="empty-state">{t("No web sources found.")}</p>}
        {!!sources?.length && (
          <ul className="divide-y divide-slate-200 px-5">
            {sources.map((source) => (
              <li key={source.url} className="py-4">
                <a className="text-link" href={source.url} target="_blank" rel="noreferrer">
                  {source.title} <ArrowUpRight size={14} aria-hidden="true" />
                </a>
                <p className="mt-1 break-all text-xs text-slate-500">{source.url}</p>
                <p className="mt-2 text-sm text-slate-700">{source.content}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
      {jobId && currentJob?.status === 'succeeded' && !!sources?.length && (
        <ExtractedCompanies key={jobId} jobId={jobId} market={params.get('market') ?? ''} />
      )}
    </>
  )
}
