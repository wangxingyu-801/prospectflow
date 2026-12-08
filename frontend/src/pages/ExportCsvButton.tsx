import { useTranslation } from '../i18n'
import { useState } from 'react'

const columns = ['id', 'name', 'domain', 'market', 'industry', 'stage', 'score', 'follow_up', 'description', 'fit_reason', 'source_url'] as const
type Company = Partial<Record<(typeof columns)[number], string | number | boolean | null>>

function csvCell(value: string | number | boolean | null | undefined) {
  let text = value == null ? '' : String(value)
  if (/^[\s]*[=+\-@\t\r]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

export function ExportCsvButton() {
  const t = useTranslation()
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState('')

  async function exportFile(format: 'csv' | 'xlsx') {
    setExporting(true)
    setError('')
    try {
      const response = await fetch(format === 'csv' ? '/api/companies' : '/api/companies-export.xlsx')
      if (!response.ok) throw new Error('Export failed')
      let blob: Blob
      if (format === 'csv') {
        const companies: Company[] = await response.json()
        const lines = [columns.join(','), ...companies.map((company) => columns.map((key) => csvCell(company[key])).join(','))]
        blob = new Blob(['\ufeff', lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
      } else {
        blob = await response.blob()
      }
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `prospectflow-prospects.${format}`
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

  return (
    <>
      <details className="export-menu">
        <summary className="button button-primary">{exporting ? t("Exporting…") : t("Export ▾")}</summary>
        <div className="export-options">
          <button type="button" disabled={exporting} onClick={() => void exportFile('csv')}>CSV (.csv)</button>
          <button type="button" disabled={exporting} onClick={() => void exportFile('xlsx')}>Excel (.xlsx)</button>
        </div>
      </details>
      {error && <p role="alert">{t(error)}</p>}
    </>
  )
}
