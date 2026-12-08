import { useTranslation } from '../i18n'
import { useState } from 'react'

type Candidate = { name: string; description: string; source_url: string; website?: string }

export function ExtractedCompanies({ jobId, market }: { jobId: string; market: string }) {
  const t = useTranslation()
  const [candidates, setCandidates] = useState<Candidate[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  async function extract() {
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`/api/discovery/jobs/${encodeURIComponent(jobId)}/extract`, { method: 'POST' })
      const body = await response.json()
      if (!response.ok) throw new Error(typeof body.detail === 'string' ? body.detail : 'Extraction failed.')
      setCandidates(body.companies)
      setVersion((previous) => previous + 1)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Extraction failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="panel detail-section" aria-labelledby="ai-candidates-heading">
      <div className="panel-heading"><div><h2 id="ai-candidates-heading">{t("AI company candidates")}</h2>
        <p>{t("Extract candidates from these sources and review the evidence before saving.")}</p></div></div>
      <div className="px-5 pb-5">
        <button className="button button-primary" type="button" disabled={loading} onClick={() => void extract()}>
          {loading ? t("Extracting…") : candidates ? t("Extract again") : t("Extract companies with AI")}
        </button>
        {error && <p role="alert">{t(error)}</p>}
        {candidates?.length === 0 && <p>{t("No companies found in these sources.")}</p>}
        {candidates?.map((candidate, index) => <CandidateForm key={`${version}-${index}`} candidate={candidate} market={market} />)}
      </div>
    </section>
  )
}

function CandidateForm({ candidate, market }: { candidate: Candidate; market: string }) {
  const t = useTranslation()
  const [name, setName] = useState(candidate.name)
  const [domain, setDomain] = useState(candidate.website ?? '')
  const [companyMarket, setCompanyMarket] = useState(market)
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving || saved) return
    setSaving(true)
    setStatus('')
    try {
      const response = await fetch('/api/companies', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), domain: domain.trim(), market: companyMarket.trim() || null, description: candidate.description, source_url: candidate.source_url }),
      })
      if (response.status === 409) throw new Error('A company with this domain already exists.')
      if (response.status === 422) throw new Error('Please check the company name and website domain.')
      if (!response.ok) throw new Error('Could not save this company.')
      setSaved(true)
      setStatus('Saved. Open or refresh Prospects to see it.')
    } catch (reason) {
      setStatus(reason instanceof Error ? reason.message : 'Could not save this company.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="search-form border-t border-slate-200 mt-5 pt-5" onSubmit={(event) => void save(event)}>
      <label>{t("Company name")}<input required maxLength={200} value={name} onChange={(event) => setName(event.target.value)} /></label>
      <p>{candidate.description}</p>
      <p>{t("Evidence:")} <a className="text-link break-all" href={candidate.source_url} target="_blank" rel="noreferrer">{candidate.source_url}</a></p>
      <label>{t("Company website domain (verify before saving)")}
        <input required maxLength={255} value={domain} onChange={(event) => setDomain(event.target.value)} placeholder={t("e.g. company.com")} />
      </label>
      <label>{t("Market (verify before saving)")}
        <input maxLength={100} value={companyMarket} onChange={(event) => setCompanyMarket(event.target.value)} placeholder={t("Optional")} />
      </label>
      <p>{t("AI-suggested websites may be incorrect and are not independently verified. Check the website before saving. If none is suggested, enter it manually. The evidence link may be a third-party article.")}</p>
      <button className="button button-primary" type="submit" disabled={saving || saved}>{saved ? t("Saved") : saving ? t("Saving…") : t("Save company")}</button>
      {status && <p role="status">{t(status)}</p>}
    </form>
  )
}
