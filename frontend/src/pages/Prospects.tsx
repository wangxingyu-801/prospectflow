import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { ProspectTable, StageLabel } from '../ProspectTable'
import { prospects } from '../prospects'

export function ProspectList() {
  return (
    <>
      <header className="page-heading">
        <div><h1>Prospects</h1><p>{prospects.length} companies in your workspace</p></div>
      </header>
      <section className="panel" aria-label="All prospects"><ProspectTable rows={prospects} /></section>
    </>
  )
}

export function ProspectDetail() {
  const { prospectId } = useParams()
  const company = prospects.find((item) => item.id === prospectId)

  if (!company) return <NotFound title="Prospect not found" to="/prospects" label="Back to prospects" />

  return (
    <>
      <Link className="text-link back-link" to="/prospects"><ArrowLeft size={16} aria-hidden="true" /> Back to prospects</Link>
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
          <div><dt>Fit score</dt><dd>{company.score} / 100</dd></div>
          <div><dt>Follow-up</dt><dd>{company.followUp ? 'Needed' : 'None scheduled'}</dd></div>
        </dl>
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
