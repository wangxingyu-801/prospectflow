import { useMarketLabel, useTranslation } from '../i18n'
import { ArrowRight, Bell, Building2, Compass, Globe2, Layers3 } from 'lucide-react'
import { Link } from 'react-router'
import { ProspectTable } from '../ProspectTable'
import { stages } from '../prospects'
import type { Prospect } from '../prospects'

export function Dashboard({ prospects }: { prospects: Prospect[] }) {
  const t = useTranslation()
  const marketLabel = useMarketLabel()
  const followUps = prospects.filter((company) => company.followUp)
  const metrics = [
    { label: 'Total prospects', value: prospects.length, icon: Building2 },
    { label: 'Markets covered', value: new Set(prospects.map((company) => company.market).filter((market) => market !== 'Not set')).size, icon: Globe2 },
    { label: 'Qualified', value: prospects.filter((company) => company.stage === 'Qualified').length, icon: Layers3 },
    { label: 'Needs follow-up', value: followUps.length, icon: Bell },
  ]

  return (
    <>
      <header className="page-heading">
        <div>
          <h1>{t("Dashboard")}</h1>
          <p>{t("Monitor your prospects and see who needs a follow-up.")}</p>
        </div>
        <Link className="button button-primary" to="/discover">
          <Compass size={17} aria-hidden="true" /> {t("Discover companies")}
        </Link>
      </header>

      <div className="metric-grid">
        {metrics.map(({ label, value, icon: Icon }) => (
          <section className="metric panel" key={label} aria-label={t(label)}>
            <span className="metric-icon"><Icon size={18} aria-hidden="true" /></span>
            <span className="metric-label">{t(label)}</span>
            <strong>{value}</strong>
          </section>
        ))}
      </div>

      <div className="dashboard-grid">
        <section className="panel" aria-labelledby="pipeline-heading">
          <div className="panel-heading">
            <div><h2 id="pipeline-heading">{t("Sales stages")}</h2><p>{t("Companies by current stage")}</p></div>
          </div>
          <ul className="stage-chart">
            {[...stages, ...Array.from(new Set(prospects.map((company) => company.stage))).filter((stage) => !stages.some((known) => known === stage))].map((stage) => {
              const count = prospects.filter((company) => company.stage === stage).length
              return (
                <li key={stage}>
                  <span>{t(stage)}</span>
                  <span className="bar-track" aria-hidden="true">
                    <span data-stage={stage} style={{ width: `${100 * count / (prospects.length || 1)}%` }} />
                  </span>
                  <strong>{count}</strong>
                </li>
              )
            })}
          </ul>
        </section>

        <section className="panel" aria-labelledby="follow-up-heading">
          <div className="panel-heading">
            <div><h2 id="follow-up-heading">{t("Needs follow-up")}</h2><p>{t("Prospects with an outstanding action")}</p></div>
            <Link className="text-link" to="/prospects?followUp=1">{t("View follow-ups")} <ArrowRight size={15} aria-hidden="true" /></Link>
          </div>
          <ul className="follow-up-list">
            {followUps.map((company) => (
              <li key={company.id}>
                <Link to={`/prospects/${company.id}`}>
                  <span className="company-initial" aria-hidden="true">{company.name.slice(0, 1)}</span>
                  <span><strong>{company.name}</strong><small>{marketLabel(company.market)} · {t(company.stage)}</small></span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="panel" aria-labelledby="recent-heading">
        <div className="panel-heading">
          <div><h2 id="recent-heading">{t("Recent prospects")}</h2><p>{t("Latest companies in the workspace")}</p></div>
          <Link className="text-link" to="/prospects">{t("View all")} <ArrowRight size={15} aria-hidden="true" /></Link>
        </div>
        <ProspectTable rows={prospects.slice(0, 4)} />
      </section>
    </>
  )
}
