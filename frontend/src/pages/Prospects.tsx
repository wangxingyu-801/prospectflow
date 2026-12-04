import { ArrowLeft } from 'lucide-react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router'
import { ProspectTable, StageLabel } from '../ProspectTable'
import { markets, stages } from '../prospects'
import type { Prospect } from '../prospects'

export function ProspectList({ prospects }: { prospects: Prospect[] }) {
  const [filters, setFilters] = useSearchParams()
  const market = markets.find((value) => value === filters.get('market')) ?? ''
  const stage = stages.find((value) => value === filters.get('stage')) ?? ''
  const followUp = filters.get('followUp') === '1'
  const rows = prospects.filter((company) =>
    (!market || company.market === market) &&
    (!stage || company.stage === stage) &&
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
      </header>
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
            </select>
          </label>
          <label className="filter-check">
            <input type="checkbox" checked={followUp} onChange={(event) => updateFilter('followUp', event.target.checked ? '1' : '')} />
            Needs follow-up only
          </label>
          {(market || stage || followUp) && <Link className="text-link clear-filters" to="/prospects">Clear filters</Link>}
        </div>
        <p className="results-count" role="status">Showing {rows.length} of {prospects.length} companies</p>
        <ProspectTable rows={rows} returnSearch={filters.toString()} />
      </section>
    </>
  )
}

export function ProspectDetail({ prospects, backTo = '/prospects' }: { prospects: Prospect[]; backTo?: string }) {
  const { prospectId } = useParams()
  const { state } = useLocation()
  const company = prospects.find((item) => item.id === prospectId)

  if (!company) return <NotFound title="Prospect not found" to={backTo} label="Go back" />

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
      </section>
      <section className="panel company-detail detail-section" aria-labelledby="fit-reason-heading">
        <h2 id="fit-reason-heading">Fit rationale</h2>
        <p>{company.fitReason}</p>
      </section>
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
