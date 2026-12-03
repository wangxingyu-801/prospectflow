import { Search } from 'lucide-react'
import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { ProspectTable } from '../ProspectTable'
import { markets, prospects } from '../prospects'

export function Discover() {
  const [results, setResults] = useState(prospects)
  const [searched, setSearched] = useState(false)

  function search(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const keyword = String(values.get('keyword') ?? '').trim().toLowerCase()
    const market = values.get('market')
    setResults(prospects.filter((company) =>
      (!market || company.market === market) &&
      [company.name, company.domain, company.industry, company.description].some((value) =>
        value.toLowerCase().includes(keyword),
      ),
    ))
    setSearched(true)
  }

  return (
    <>
      <header className="page-heading">
        <div><h1>Discover</h1><p>Find companies by market, name, or industry in the demo dataset.</p></div>
      </header>
      <form className="panel search-form" onSubmit={search}>
        <label>Company or industry<input name="keyword" placeholder="e.g. workflow automation" /></label>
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
            <h2 id="results-heading">{searched ? 'Search results' : 'Demo companies'}</h2>
            <p role="status">{results.length} {results.length === 1 ? 'company' : 'companies'}</p>
          </div>
        </div>
        <ProspectTable rows={results} />
      </section>
    </>
  )
}
