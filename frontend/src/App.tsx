import { Compass, LayoutDashboard, Orbit, UsersRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router'
import { fetchDatabaseProspects, fetchProspects, SignInRequiredError } from './api'
import { Dashboard } from './pages/Dashboard'
import { Discover } from './pages/Discover'
import { NotFound, ProspectDetail, ProspectList } from './pages/Prospects'
import type { Prospect } from './prospects'
import { SearchHistory } from './pages/SearchHistory'
import { Account } from './pages/Account'
import { Landing } from './pages/Landing'
import { LanguageSelector, useTranslation } from './i18n'

const navigation = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/discover', label: 'Discover', icon: Compass },
  { to: '/prospects', label: 'Prospects', icon: UsersRound },
  { to: '/search-history', label: 'Search History', icon: Compass },
  { to: '/account', label: 'Account', icon: UsersRound },
]

function App() {
  const t = useTranslation()
  const location = useLocation()
  const [load, setLoad] = useState<
    | { status: 'loading' | 'error' | 'sign-in-required' }
    | { status: 'ready'; rows: Prospect[]; demoRows: Prospect[] }
  >({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (location.pathname === '/' || location.pathname === '/account') return
    setLoad({ status: 'loading' })
    const request = new AbortController()
    Promise.all([
      fetchDatabaseProspects(request.signal),
      fetchProspects({}, request.signal),
    ]).then(
      ([rows, demoRows]) => {
        if (!request.signal.aborted) {
          setLoad({ status: 'ready', rows, demoRows })
        }
      },
      (error: unknown) => {
        if (!request.signal.aborted) setLoad({ status: error instanceof SignInRequiredError ? 'sign-in-required' : 'error' })
      },
    )
    return () => request.abort()
  }, [attempt, location.pathname])

  function retry() {
    setLoad({ status: 'loading' })
    setAttempt((previous) => previous + 1)
  }

  if (location.pathname === '/') return <Landing />

  return (
    <div className="workspace">
      <aside className="sidebar">
        <Link className="brand" to="/" aria-label="ProspectFlow home">
          <span className="brand-icon"><Orbit size={23} aria-hidden="true" /></span>
          <span>ProspectFlow</span>
        </Link>
        <nav className="workspace-nav" aria-label="Main navigation">
          {navigation.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to}><Icon size={18} aria-hidden="true" /> {t(label)}</NavLink>
          ))}
        </nav>
      </aside>

      <main className="main-content">
        <div className="topbar">
          <span className="demo-label">
            <span aria-hidden="true" />
            {t(location.pathname === '/discover' ? 'Web search' : 'Database data')}
          </span>
          <LanguageSelector />
        </div>
        <div className="page-content">
                    {location.pathname === '/account' ? <Account /> : (
            <>
          {load.status === 'loading' && <p className="panel empty-state" role="status">{t('Loading prospects…')}</p>}
          {load.status === 'sign-in-required' && (
            <div className="panel empty-state">
              <h1>{t('Welcome to ProspectFlow')}</h1>
              <p>{t('Log in or create an account to find and manage company prospects.')}</p>
              <Link className="button button-primary mt-3" to="/account">{t('Log in or sign up')}</Link>
            </div>
          )}
          {load.status === 'error' && (
            <div className="panel empty-state">
              <p role="alert">{t('Could not reach the prospects API.')}</p>
              <button className="button button-primary mt-3" type="button" onClick={retry}>{t('Try again')}</button>
            </div>
          )}
          {load.status === 'ready' && (
            <Routes>
              <Route path="/dashboard" element={<Dashboard prospects={load.rows} />} />
              <Route path="/discover" element={<Discover />} />
              <Route path="/prospects" element={<ProspectList prospects={load.rows} />} />
              <Route path="/pipeline" element={<Navigate to="/prospects" replace />} />
              <Route path="/batch-search" element={<Navigate to="/discover" replace />} />
              <Route path="/database-companies" element={<Navigate to="/prospects" replace />} />
              <Route path="/search-history" element={<SearchHistory />} />
              <Route path="/prospects/:prospectId" element={<ProspectDetail prospects={load.rows} onUpdated={retry} />} />
              <Route path="/demo-prospects/:prospectId" element={<ProspectDetail prospects={load.demoRows} backTo="/discover" />} />
              <Route path="*" element={<NotFound title={t("Page not found")} to="/dashboard" label={t("Back to dashboard")} />} />
            </Routes>
          )}
                      </>
          )}  
        </div>
      </main>
    </div>
  )
}

export default App
