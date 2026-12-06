import { useState } from 'react'
import { Link } from 'react-router'
import { stages } from '../prospects'
import type { Prospect } from '../prospects'

const columns = ['id', 'name', 'domain', 'market', 'industry', 'stage', 'score', 'follow_up', 'description', 'fit_reason', 'source_url'] as const
type Company = Partial<Record<(typeof columns)[number], string | number | boolean | null>>

function csvCell(value: string | number | boolean | null | undefined) {
  let text = value == null ? '' : String(value)
  if (/^[\s]*[=+\-@\t\r]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

export function PipelineBoard({ prospects }: { prospects: Prospect[] }) {
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState('')

  async function exportCsv() {
    setExporting(true)
    setError('')
    try {
      const response = await fetch('/api/companies')
      if (!response.ok) throw new Error('Export failed')
      const companies: Company[] = await response.json()
      const lines = [columns.join(','), ...companies.map((company) => columns.map((key) => csvCell(company[key])).join(','))]
      const url = URL.createObjectURL(new Blob(['\ufeff', lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }))
      const link = document.createElement('a')
      link.href = url
      link.download = 'prospectflow-prospects.csv'
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setError('Could not export companies. Check that the backend is running and try again.')
    } finally {
      setExporting(false)
    }
  }

  const groups = [
    ...stages.map((stage) => ({ label: stage, rows: prospects.filter((company) => company.stage === stage) })),
    { label: 'Not set or other', rows: prospects.filter((company) => !stages.some((stage) => company.stage === stage)) },
  ]

  return (
    <>
      <header className="page-heading">
        <div><h1>Follow-up Pipeline</h1><p>Companies grouped by follow-up stage. Open a company to update its stage.</p></div>
        <button className="button button-primary" type="button" disabled={exporting} onClick={() => void exportCsv()}>
          {exporting ? 'Exporting…' : 'Export CSV'}
        </button>
      </header>
      {error && <p role="alert">{error}</p>}
      <div className="pipeline-grid">
        {groups.map(({ label, rows }) => (
          <section className="panel pipeline-column" key={label} aria-label={label}>
            <h2>{label} <span>({rows.length})</span></h2>
            {rows.length === 0 ? <p className="pipeline-empty">No companies</p> : (
              <ul>
                {rows.map((company) => (
                  <li key={company.id}>
                    <Link className="pipeline-card" to={`/prospects/${encodeURIComponent(company.id)}`}>
                      <strong>{company.name}</strong>
                      <span>{company.market} · {company.domain}</span>
                      <span>Score: {company.score ?? 'Not set'}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </>
  )
}
