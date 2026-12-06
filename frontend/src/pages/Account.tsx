import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'

type User = { id: number; email: string }
type LinkMode = 'register' | 'reset'

export function Account() {
  const navigate = useNavigate()
  const [user, setUser] = useState<User | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [emailEnabled, setEmailEnabled] = useState(false)
  const [preflight, setPreflight] = useState(false)
  const [link, setLink] = useState<{ mode: LinkMode; token: string } | null>(null)

  useEffect(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1))
    const register = fragment.get('register')
    const reset = fragment.get('reset')
    if (register || reset) {
      setLink({ mode: register ? 'register' : 'reset', token: register || reset || '' })
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
    const controller = new AbortController()
    fetch('/api/auth/email/status', { signal: controller.signal })
      .then(async response => response.ok ? response.json() : { enabled: false })
      .then(data => { if (!controller.signal.aborted) { setEmailEnabled(data.enabled === true); setPreflight(data.preflight === true) } })
      .catch(() => {})
    fetch('/api/auth/me', { signal: controller.signal })
      .then(async response => { if (response.ok && !controller.signal.aborted) setUser(await response.json()) })
      .catch(() => { if (!controller.signal.aborted) setMessage('Could not check the current session.') })
    return () => controller.abort()
  }, [])

  async function post(path: string, body?: object) {
    const response = await fetch(path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    })
    const data = await response.json()
    if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Request failed.')
    return data
  }

  async function run(action: 'register' | 'login' | 'reset' | 'complete' | 'logout' | 'test') {
    if (busy) return
    setBusy(true)
    setMessage('')
    try {
      if (action === 'logout') {
        await post('/api/auth/logout')
        setUser(null)
        setMessage('Logged out.')
      } else if (action === 'test') {
        const result = await post('/api/auth/email/test-delivery')
        setMessage(result.message)
      } else if (action === 'complete' && link) {
        const result = await post('/api/auth/email/complete', { token: link.token, password })
        setLink(null)
        setUser(null)
        setMessage(result.message)
      } else if (action === 'reset' || (action === 'register' && emailEnabled)) {
        const result = await post(`/api/auth/email/${action}`, { email })
        setMessage(result.message)
      } else if (action === 'login' || action === 'register') {
        await post(`/api/auth/${action}`, { email, password })
        if (action === 'login') navigate('/discover', { replace: true })
        else setMessage('Account created. You can now log in.')
      }
      setPassword('')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not reach the backend.')
    } finally { setBusy(false) }
  }

  return (
    <>
      <header className="page-heading"><div><h1>Account</h1><p>Register and log in to your workspace.</p></div></header>
      <section className="panel company-detail batch-search-form account-form">
        {link ? (
          <>
            <h2>{link.mode === 'register' ? 'Verify email and create password' : 'Reset your password'}</h2>
            <p>Choose a password to finish. This link can be used once.</p>
            <label htmlFor="new-password">New password — at least 10 characters</label>
            <input id="new-password" type="password" autoComplete="new-password" placeholder="Choose a new password" value={password} onChange={event => setPassword(event.target.value)} />
            <button className="button button-primary" type="button" disabled={busy} onClick={() => void run('complete')}>Save password</button>
          </>
        ) : user ? (
          <>
            <h2>Signed in</h2><p>{user.email}</p>
            {preflight && <button className="button" type="button" disabled={busy} onClick={() => void run('test')}>Send test email</button>}
            <button className="button button-primary" type="button" disabled={busy} onClick={() => void run('logout')}>Log out</button>
          </>
        ) : (
          <>
            <label htmlFor="account-email">Email</label>
            <input id="account-email" type="email" autoComplete="email" placeholder="Enter your email address" value={email} onChange={event => setEmail(event.target.value)} />
            <label htmlFor="account-password">Password — at least 10 characters</label>
            <input id="account-password" type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={event => setPassword(event.target.value)} />
            {emailEnabled && <p>To register, enter your email and request a link. You will choose your password after opening it.</p>}
            <button className="button button-primary" type="button" disabled={busy} onClick={() => void run('register')}>{emailEnabled ? 'Send registration link' : 'Create account'}</button>
            <button className="button button-primary" type="button" disabled={busy} onClick={() => void run('login')}>Log in</button>
            {emailEnabled && <button className="button" type="button" disabled={busy} onClick={() => void run('reset')}>Forgot password?</button>}
          </>
        )}
        {message && <p role="status">{message}</p>}
      </section>
    </>
  )
}
