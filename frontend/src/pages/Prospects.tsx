import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router'
import { ProspectTable, StageLabel } from '../ProspectTable'
import { markets, stages } from '../prospects'
import type { Prospect } from '../prospects'
import { EmailDrafts } from './EmailDrafts'
import { SalesPipeline } from './SalesPipeline'
import { ExportCsvButton } from './ExportCsvButton'
import { ConnectMenu } from './ConnectMenu'

export function ProspectList({ prospects }: { prospects: Prospect[] }) {
  const [filters, setFilters] = useSearchParams()
  const market = markets.find((value) => value === filters.get('market')) ?? ''
  const stageParam = filters.get('stage')
  const stage = stageParam === 'other' ? 'other' : stages.find((value) => value === stageParam) ?? ''
  const followUp = filters.get('followUp') === '1'
  const rows = prospects.filter((company) =>
    (!market || company.market === market) &&
    (!stage || (stage === 'other' ? !stages.some((known) => known === company.stage) : company.stage === stage)) &&
    (!followUp || company.followUp),
  )

  function updateFilter(key: string, value: string) {
    const updated = new URLSearchParams(filters)
    if (value) updated.set(key, value)
    else updated.delete(key)
    setFilters(updated)
  }

  return (
    <>
      <header className="page-heading">
        <div><h1>Prospects</h1><p>{prospects.length} companies in your workspace</p></div>
        <ExportCsvButton />
      </header>
      <ConnectMenu />
      <section className="panel" aria-label="Prospect list">
        <div className="list-filters" aria-label="Prospect filters" role="group">
          <label>Market
            <select value={market} onChange={(event) => updateFilter('market', event.target.value)}>
              <option value="">All markets</option>
              {markets.map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
          <label>Sales stage
            <select value={stage} onChange={(event) => updateFilter('stage', event.target.value)}>
              <option value="">All stages</option>
              {stages.map((value) => <option key={value}>{value}</option>)}
              <option value="other">Not set or other</option>
            </select>
          </label>
          <label className="filter-check">
            <input type="checkbox" checked={followUp} onChange={(event) => updateFilter('followUp', event.target.checked ? '1' : '')} />
            Needs follow-up only
          </label>
          {(market || stage || followUp) && <Link className="text-link clear-filters" to="/prospects">Clear filters</Link>}
        </div>
        <p className="results-count" role="status">Showing {rows.length} of {prospects.length} companies</p>
        <ProspectTable rows={rows} returnSearch={filters.toString()} showCompanyDetails />
      </section>
    </>
  )
}

export function ProspectDetail({ prospects, backTo = '/prospects', onUpdated }: { prospects: Prospect[]; backTo?: string; onUpdated?: () => void }) {
  const { prospectId } = useParams()
  const { state } = useLocation()
  const [scoring, setScoring] = useState(false)
  const [scoreError, setScoreError] = useState('')
  const [updatingFollowUp, setUpdatingFollowUp] = useState(false)
  const [followUpError, setFollowUpError] = useState('')
  const company = prospects.find((item) => item.id === prospectId)

  if (!company) return <NotFound title="Prospect not found" to={backTo} label="Go back" />

  async function updateFollowUp() {
    if (!company || updatingFollowUp) return

    setUpdatingFollowUp(true)
    setFollowUpError('')

    try {
      const response = await fetch(
        `/api/companies/${encodeURIComponent(company.id)}/follow-up`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            follow_up: company.followUp !== true,
          }),
        },
      )

      if (!response.ok) throw new Error()

      onUpdated?.()
    } catch {
      setFollowUpError('Could not update follow-up status.')
    } finally {
      setUpdatingFollowUp(false)
    }
  }
  
  async function calculateScore() {
    if (!company || scoring) return
    setScoring(true)
    setScoreError('')
    try {
      const response = await fetch(`/api/companies/${encodeURIComponent(company.id)}/score`, { method: 'POST' })
      if (!response.ok) throw new Error('Could not calculate the score. Check the backend connection.')
      onUpdated?.()
    } catch (error) {
      setScoreError(error instanceof Error ? error.message : 'Could not calculate the score.')
    } finally {
      setScoring(false)
    }
  }

  return (
    <>
      <Link className="text-link back-link" to={{ pathname: backTo, search: state?.returnSearch ?? '' }}>
        <ArrowLeft size={16} aria-hidden="true" /> {backTo === '/discover' ? 'Back to discover' : 'Back to prospects'}
      </Link>
      <header className="page-heading">
        <div><h1>{company.name}</h1><p>{company.industry} · {company.market}</p></div>
        <StageLabel stage={company.stage} />
      </header>
      <section className="panel company-detail">
        <h2>Company profile</h2>
        <p>{company.description}</p>
        <dl>
        <div><dt>Domain</dt><dd>{company.domain}</dd></div>
        <div><dt>Market</dt><dd>{company.market}</dd></div>
        <div><dt>Source</dt><dd>{company.sourceUrl ? <a className="text-link" href={company.sourceUrl} target="_blank" rel="noreferrer">View source</a> : 'Not set'}</dd></div>
                <div><dt>Fit score</dt><dd>{company.score === null ? 'Not set' : `${company.score} / 100`}</dd></div>
       <div>
         <dt>Follow-up</dt>
         <dd>
           {company.followUp === null
             ? 'Not set'
             : company.followUp
               ? 'Needed'
               : 'None scheduled'}
         </dd>
       </div>
        </dl>
        {backTo === '/prospects' && (
          <>
            <button
              className="button button-primary"
              type="button"
              disabled={updatingFollowUp}
              onClick={() => void updateFollowUp()}
            >
              {updatingFollowUp
                ? 'Saving…'
                : company.followUp
                  ? 'Clear follow-up'
                  : 'Mark for follow-up'}
            </button>

            {followUpError && <p role="alert">{followUpError}</p>}
          </>
        )}        
      </section>
      <section className="panel company-detail detail-section" aria-labelledby="fit-reason-heading">
        <h2 id="fit-reason-heading">Fit rationale</h2>
        <p>{company.fitReason}</p>
        {backTo === '/prospects' && <><p>Illustrative score based on saved profile fields and source availability. Review the evidence yourself.</p>
          <button type="button" className="button button-primary" disabled={scoring} onClick={() => void calculateScore()}>{scoring ? 'Calculating…' : 'Calculate fit score'}</button>
          {scoreError && <p role="alert">{scoreError}</p>}</>}
      </section>
      {backTo === '/prospects' && (
        <EmailDrafts key={company.id} companyId={company.id} />
      )}

      {backTo === '/prospects' && (
        <SalesPipeline
          key={company.id}
          companyId={company.id}
          currentStage={company.stage}
          onUpdated={onUpdated}
        />
      )}
    </>
  )
}

export function NotFound({ title, to, label }: { title: string; to: string; label: string }) {
  return (
    <>
      <header className="page-heading"><h1>{title}</h1></header>
      <Link className="text-link" to={to}><ArrowLeft size={16} aria-hidden="true" /> {label}</Link>
    </>
  )
}
