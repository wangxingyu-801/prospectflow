import { useMarketLabel, useTranslation } from './i18n'
import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import type { Prospect } from './prospects'

export function StageLabel({ stage }: { stage: Prospect['stage'] }) {
  const t = useTranslation()
  return <span className="stage-label" data-stage={stage}>{t(stage)}</span>
}

export function ProspectTable({ rows, returnSearch, detailBase = '/prospects', showCompanyDetails = false }: { rows: Prospect[]; returnSearch?: string; detailBase?: string; showCompanyDetails?: boolean }) {
  const t = useTranslation()
  const marketLabel = useMarketLabel()
  if (!rows.length) {
    return <p className="empty-state">{t("No companies match your criteria.")}</p>
  }

  return (
    <div className="table-scroll">
      <table className="prospect-table">
        <thead>
          <tr>
            <th scope="col">{t("Company")}</th>
            <th scope="col">{t("Market")}</th>
            {showCompanyDetails && <th scope="col">{t("Industry")}</th>}
            <th scope="col">{t("Stage")}</th>
            <th scope="col">{t("Fit score")}</th>
            {showCompanyDetails && <><th scope="col">{t("Follow-up")}</th><th scope="col">{t("Source")}</th></>}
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
              <td>{marketLabel(company.market)}</td>
              {showCompanyDetails && <td>{company.industry}</td>}
              <td><StageLabel stage={company.stage} /></td>
              <td className="score">
                {company.score === null ? t("Not set") : `${company.score} / 100`}
              </td>
              {showCompanyDetails && <><td>{company.followUp === null ? t("Not set") : company.followUp ? t("Needed") : t("Not needed")}</td><td>{company.sourceUrl ? <a className="text-link" href={company.sourceUrl} target="_blank" rel="noreferrer">{t("View source")}</a> : t("Not set")}</td></>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
