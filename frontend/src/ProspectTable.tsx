import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import type { Prospect } from './prospects'

export function StageLabel({ stage }: { stage: Prospect['stage'] }) {
  return <span className="stage-label" data-stage={stage}>{stage}</span>
}

export function ProspectTable({ rows, returnSearch, detailBase = '/prospects', showCompanyDetails = false }: { rows: Prospect[]; returnSearch?: string; detailBase?: string; showCompanyDetails?: boolean }) {
  if (!rows.length) {
    return <p className="empty-state">No companies match your criteria.</p>
  }

  return (
    <div className="table-scroll">
      <table className="prospect-table">
        <thead>
          <tr>
            <th scope="col">Company</th>
            <th scope="col">Market</th>
            {showCompanyDetails && <th scope="col">Industry</th>}
            <th scope="col">Stage</th>
            <th scope="col">Fit score</th>
            {showCompanyDetails && <><th scope="col">Follow-up</th><th scope="col">Source</th></>}
          </tr>
        </thead>
        <tbody>
          {rows.map((company) => (
            <tr key={company.id}>
              <th scope="row">
                <Link className="company-link" to={`${detailBase}/${company.id}`} state={{ returnSearch }}>
                  <span className="company-initial" aria-hidden="true">{company.name.slice(0, 1)}</span>
                  <span>
                    <span className="company-name">{company.name} <ArrowUpRight size={13} aria-hidden="true" /></span>
                    <span className="company-domain">{company.domain}</span>
                  </span>
                </Link>
              </th>
              <td>{company.market}</td>
              {showCompanyDetails && <td>{company.industry}</td>}
              <td><StageLabel stage={company.stage} /></td>
              <td className="score">
                {company.score === null ? 'Not set' : `${company.score} / 100`}
              </td>
              {showCompanyDetails && <><td>{company.followUp === null ? 'Not set' : company.followUp ? 'Needed' : 'Not needed'}</td><td>{company.sourceUrl ? <a className="text-link" href={company.sourceUrl} target="_blank" rel="noreferrer">View source</a> : 'Not set'}</td></>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
