import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import type { Prospect } from './prospects'

export function StageLabel({ stage }: { stage: Prospect['stage'] }) {
  return <span className="stage-label" data-stage={stage}>{stage}</span>
}

export function ProspectTable({ rows, returnSearch, detailBase = '/prospects' }: { rows: Prospect[]; returnSearch?: string; detailBase?: string }) {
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
            <th scope="col">Stage</th>
            <th scope="col">Fit score</th>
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
              <td><StageLabel stage={company.stage} /></td>
              <td className="score">
                {company.score === null ? 'Not set' : `${company.score} / 100`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
