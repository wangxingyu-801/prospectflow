import { useEffect, useState } from 'react'

type Company = {
  id: number
  name: string
  domain: string
  market: string | null
  industry: string | null
  stage: string | null
  score: number | null
  follow_up: boolean | null
  source_url: string | null
}

type LoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; companies: Company[] }

export function DatabaseCompanies() {
  const [load, setLoad] = useState<LoadState>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()

    async function loadCompanies() {
      try {
        const response = await fetch('/api/companies', {
          signal: controller.signal,
        })
        if (!response.ok) throw new Error('Could not load companies')

        const companies: Company[] = await response.json()
        if (!controller.signal.aborted) {
          setLoad({ status: 'ready', companies })
        }
      } catch {
        if (!controller.signal.aborted) {
          setLoad({ status: 'error' })
        }
      }
    }

    void loadCompanies()
    return () => controller.abort()
  }, [])

  return (
    <>
      <header className="page-heading">
        <div>
          <h1>Database Companies</h1>
          <p>Companies saved in PostgreSQL</p>
        </div>
      </header>

      <section className="panel" aria-label="Database companies">
        {load.status === 'loading' && (
          <p className="empty-state">Loading companies…</p>
        )}

        {load.status === 'error' && (
          <p className="empty-state" role="alert">
            Could not load companies. Check that the database and backend are running.
          </p>
        )}

        {load.status === 'ready' && (
          <>
            <p className="results-count">
              {load.companies.length} companies
            </p>
            <div className="table-scroll">
              <table className="prospect-table">
                <thead>
                  <tr>
                    <th scope="col">Company</th>
                    <th scope="col">Market</th>
                    <th scope="col">Industry</th>
                    <th scope="col">Stage</th>
                    <th scope="col">Score</th>
                    <th scope="col">Follow-up</th>
                    <th scope="col">Source</th>
                  </tr>
                </thead>
                <tbody>
                  {load.companies.map((company) => (
                    <tr key={company.id}>
                      <th scope="row">
                        <span className="company-name">{company.name}</span>
                        <span className="company-domain">{company.domain}</span>
                      </th>
                      <td>{company.market ?? 'Not set'}</td>
                      <td>{company.industry ?? 'Not set'}</td>
                      <td>{company.stage ?? 'Not set'}</td>
                      <td>{company.score ?? 'Not set'}</td>
                      <td>
                        {company.follow_up === null
                          ? 'Not set'
                          : company.follow_up
                            ? 'Needed'
                            : 'Not needed'}
                      </td>
                      <td>{company.source_url ? <a className="text-link" href={company.source_url} target="_blank" rel="noreferrer">View source</a> : 'Not set'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {load.companies.length === 0 && (
              <p className="empty-state">No companies saved yet.</p>
            )}
          </>
        )}
      </section>
    </>
  )
}
