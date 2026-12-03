import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { SubmitEvent } from 'react'
import { fetchProspects } from '../api'
import { ProspectTable } from '../ProspectTable'
import { markets } from '../prospects'
import type { Prospect } from '../prospects'

export function Discover({ prospects }: { prospects: Prospect[] }) {
  const [filters, setFilters] = useState<{ market: string; keyword: string } | null>(null)
  const [result, setResult] = useState<{ status: 'loading' | 'error' } | { status: 'ready'; rows: Prospect[] }>(
    { status: 'ready', rows: prospects },
  )

  useEffect(() => {
    if (!filters) return
    const request = new AbortController()
    fetchProspects(filters, request.signal).then(
      (rows) => { if (!request.signal.aborted) setResult({ status: 'ready', rows }) },
      () => { if (!request.signal.aborted) setResult({ status: 'error' }) },
    )
    return () => request.abort()
  }, [filters])

  function search(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    setResult({ status: 'loading' })
    setFilters({
      keyword: String(values.get('keyword') ?? '').trim(),
      market: String(values.get('market') ?? ''),
    })
  }

  return (
    <>
      <header className="page-heading">
        <div><h1>Discover</h1><p>Find companies by market, name, or industry in the demo dataset.</p></div>
      </header>
      <form className="panel search-form" onSubmit={search}>
        <label>Company or industry<input name="keyword" maxLength={100} placeholder="e.g. workflow automation" /></label>
        <label>Market
          <select name="market" defaultValue="">
            <option value="">All markets</option>
            {markets.map((market) => <option key={market}>{market}</option>)}
          </select>
        </label>
        <button className="button button-primary" type="submit"><Search size={16} aria-hidden="true" /> Search</button>
      </form>
      <section className="panel" aria-labelledby="results-heading">
        <div className="panel-heading">
          <div>
            <h2 id="results-heading">{filters ? 'Search results' : 'Demo companies'}</h2>
            {result.status === 'ready' && (
              <p role="status">{result.rows.length} {result.rows.length === 1 ? 'company' : 'companies'}</p>
            )}
          </div>
        </div>
        {result.status === 'loading' && <p className="empty-state" role="status">Searching…</p>}
        {result.status === 'error' && <p className="empty-state" role="alert">Search failed. Submit the search again to retry.</p>}
        {result.status === 'ready' && <ProspectTable rows={result.rows} />}
      </section>
    </>
  )
}
