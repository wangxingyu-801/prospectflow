import { Compass, LayoutDashboard, Orbit, UsersRound } from 'lucide-react'
import { Link, NavLink, Navigate, Route, Routes } from 'react-router'
import { Dashboard } from './pages/Dashboard'
import { Discover } from './pages/Discover'
import { NotFound, ProspectDetail, ProspectList } from './pages/Prospects'

const navigation = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/discover', label: 'Discover', icon: Compass },
  { to: '/prospects', label: 'Prospects', icon: UsersRound },
]

function App() {
  return (
    <div className="workspace">
      <aside className="sidebar">
        <Link className="brand" to="/dashboard">
          <span className="brand-icon"><Orbit size={23} aria-hidden="true" /></span>
          <span>Nordic Prospect AI</span>
        </Link>
        <nav className="workspace-nav" aria-label="Main navigation">
          {navigation.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to}><Icon size={18} aria-hidden="true" /> {label}</NavLink>
          ))}
        </nav>
      </aside>

      <main className="main-content">
        <div className="topbar"><span className="demo-label"><span aria-hidden="true" /> Demo data</span></div>
        <div className="page-content">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/discover" element={<Discover />} />
            <Route path="/prospects" element={<ProspectList />} />
            <Route path="/prospects/:prospectId" element={<ProspectDetail />} />
            <Route path="*" element={<NotFound title="Page not found" to="/dashboard" label="Back to dashboard" />} />
          </Routes>
        </div>
      </main>
    </div>
  )
}

export default App
