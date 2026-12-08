import { useTranslation } from '../i18n'
import { useRef, useState } from 'react'

type Provider = 'google_sheets' | 'power_bi' | 'excel'

export function ConnectMenu() {
  const t = useTranslation()
  const [provider, setProvider] = useState<Provider | null>(null)
  const [token, setToken] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const menuRef = useRef<HTMLDetailsElement>(null)
  const url = `${window.location.origin}/api/connections/feed/data.csv`

  function selectProvider(selected: Provider) {
    setProvider(selected)
    setToken('')
    setMessage('')
    if (menuRef.current) menuRef.current.open = false
  }

  async function changeConnection(action: 'create' | 'revoke') {
    if (!provider) return
    setBusy(true)
    setMessage('')
    setToken('')
    try {
      const response = await fetch(`/api/connections/${provider}`, { method: action === 'create' ? 'POST' : 'DELETE' })
      if (!response.ok) throw new Error()
      if (action === 'create') {
        const result: { token: string } = await response.json()
        setToken(result.token)
      } else {
        setMessage('Connection revoked. Previous keys no longer work.')
      }
    } catch {
      setMessage('Could not update the connection. Please try again or contact the administrator.')
    } finally {
      setBusy(false)
    }
  }

  const script = `function refreshProspectFlow() {\n  const key = PropertiesService.getScriptProperties().getProperty('PROSPECTFLOW_KEY');\n  if (!key) throw new Error('Set PROSPECTFLOW_KEY in project settings first');\n  const response = UrlFetchApp.fetch(${JSON.stringify(url)}, {headers: {Authorization: 'Bearer ' + key}});\n  const rows = Utilities.parseCsv(response.getContentText('UTF-8').replace(/^\\uFEFF/, ''));\n  const book = SpreadsheetApp.getActiveSpreadsheet();\n  const sheet = book.getSheetByName('ProspectFlow') || book.insertSheet('ProspectFlow');\n  sheet.clearContents();\n  if (rows.length) sheet.getRange(1, 1, rows.length, rows[0].length).setValues(rows);\n}`
  const powerQuery = `let\n  Source = Csv.Document(Web.Contents(${JSON.stringify(url)}, [Headers=[Authorization="Bearer YOUR_CONNECTION_KEY"]]), [Delimiter=",", Encoding=65001, QuoteStyle=QuoteStyle.Csv]),\n  Prospects = Table.PromoteHeaders(Source, [PromoteAllScalars=true])\nin\n  Prospects`

  return (
    <div className="connect-wrap">
      <details className="export-menu" ref={menuRef}>
        <summary className="button button-primary">{t("Connect to ▾")}</summary>
        <div className="export-options">
          <button type="button" onClick={() => selectProvider('google_sheets')}>Google Sheets</button>
          <button type="button" onClick={() => selectProvider('power_bi')}>Power BI</button>
          <button type="button" onClick={() => selectProvider('excel')}>Excel</button>
        </div>
      </details>
      {provider && <section className="panel connection-panel" aria-label="Connection setup">
        <h2>{t("Connect to")} {provider === 'google_sheets' ? 'Google Sheets' : provider === 'excel' ? 'Excel' : 'Power BI'}</h2>
        <p>{t("Generate a read-only key for your prospects. Generating a new key replaces the previous key for this tool.")}</p>
        <p>{t("Keep this key private. Anyone with it can read your prospect data. Sharing a spreadsheet or query can expose it.")}</p>
        <div className="connection-actions">
          <button type="button" className="button button-primary" disabled={busy} onClick={() => void changeConnection('create')}>{t("Generate key")}</button>
          <button type="button" className="button" disabled={busy} onClick={() => void changeConnection('revoke')}>{t("Revoke key")}</button>
          <button type="button" className="button" onClick={() => { setProvider(null); setToken(''); setMessage('') }}>{t("Close")}</button>
        </div>
        {message && <p role="status">{t(message)}</p>}
        {token && <label>{t("Connection key (shown only once)")}
          <input readOnly value={token} onFocus={(event) => event.currentTarget.select()} />
        </label>}
        {provider === 'google_sheets' ? <>
          <ol>
            <li>{t("In Google Sheets, open Extensions → Apps Script and paste the script below.")}</li>
            <li>{t("In Apps Script project settings, add a script property named")} <strong>PROSPECTFLOW_KEY</strong> {t("with your connection key.")}</li>
            <li>{t("Run")} <strong>refreshProspectFlow</strong> {t("and approve the requested permissions. It replaces the contents of the sheet named ProspectFlow. Optionally add a time-driven trigger.")}</li>
          </ol>
          <textarea readOnly aria-label="Google Sheets connection script" value={script} rows={8} onFocus={(event) => event.currentTarget.select()} />
        </> : provider === 'excel' ? <>
          <ol>
            <li>{t("In Excel, open Data → Get Data → Blank Query or Power Query Editor (availability varies by Excel version).")}</li>
            <li>{t("Open Advanced Editor, paste the query below, and replace YOUR_CONNECTION_KEY with your key. Choose Anonymous if asked for web credentials.")}</li>
            <li>{t("Load the query into a worksheet. Use Data → Refresh All to update it; automatic refresh settings depend on your Excel version.")}</li>
          </ol>
          <textarea readOnly aria-label="Excel connection query" value={powerQuery} rows={6} onFocus={(event) => event.currentTarget.select()} />
        </> : <>
          <ol>
            <li>{t("In Power BI Desktop, choose Get data → Blank query, then open Advanced Editor.")}</li>
            <li>{t("Paste the query below and replace YOUR_CONNECTION_KEY with your key. Choose Anonymous if asked for web credentials.")}</li>
            <li>{t("Apply the query and use Refresh to load updated prospects. Scheduled refresh depends on Power BI service authentication and must be configured separately.")}</li>
          </ol>
          <textarea readOnly aria-label="Power BI connection query" value={powerQuery} rows={6} onFocus={(event) => event.currentTarget.select()} />
        </>}
      </section>}
    </div>
  )
}
