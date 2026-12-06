import { useEffect, useState } from 'react'
import { Link } from 'react-router'

type SearchRecord = {
  id: string
  keyword: string
  market: string | null
  source: string
  status: string
  created_at: string
  completed_at: string | null
}

type LoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; records: SearchRecord[] }

export function SearchHistory() {
  const [load, setLoad] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadHistory() {
      try {
        const response = await fetch('/api/search-history', {
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error('Could not load search history.')
        }

        const records: SearchRecord[] = await response.json()

        if (!controller.signal.aborted) {
          setLoad({ status: 'ready', records: records.filter(record => record.source !== 'demo') })
        }
      } catch {
        if (!controller.signal.aborted) {
          setLoad({ status: 'error' })
        }
      }
    }

    void loadHistory()
    return () => controller.abort()
  }, [attempt])

  function retry() {
    setLoad({ status: 'loading' })
    setAttempt((previous) => previous + 1)
  }

  return (
    <>
      <header className="page-heading">
        <div>
          <h1>Search History</h1>
          <p>Previously submitted searches</p>
        </div>
      </header>

      <section className="panel" aria-label="Search history">
        {load.status === 'loading' && (
          <p className="empty-state">Loading search history…</p>
        )}

        {load.status === 'error' && (
          <div className="empty-state">
            <p role="alert">Could not load search history.</p>
            <button
              className="button button-primary mt-3"
              type="button"
              onClick={retry}
            >
              Try again
            </button>
          </div>
        )}

        {load.status === 'ready' && load.records.length === 0 && (
          <p className="empty-state">No searches yet.</p>
        )}

        {load.status === 'ready' && load.records.length > 0 && (
          <div className="table-scroll">
            <table className="prospect-table">
              <thead>
                <tr>
                  <th scope="col">Keyword</th>
                  <th scope="col">Market</th>
                  <th scope="col">Source</th>
                  <th scope="col">Status</th>
                  <th scope="col">Created</th>
                  <th scope="col">Result</th>
                </tr>
              </thead>
              <tbody>
                {load.records.map((record) => {
                  const params = new URLSearchParams({
                    job: record.id,
                    keyword: record.keyword,
                    market: record.market ?? '',
                    source: record.source,
                  })

                  return (
                    <tr key={record.id}>
                      <td>{record.keyword || 'Not specified'}</td>
                      <td>{record.market ?? 'All markets'}</td>
                      <td>{record.source}</td>
                      <td>{record.status}</td>
                      <td>{new Date(record.created_at).toLocaleString()}</td>
                      <td>
                        {record.status === 'succeeded' ? (
                          <Link
                            className="text-link"
                            to={`/discover?${params.toString()}`}
                          >
                            View result
                          </Link>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}
