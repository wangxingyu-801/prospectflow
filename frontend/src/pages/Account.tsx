import { useTranslation } from '../i18n'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'

type User = { id: number; email: string }
type LinkMode = 'register' | 'reset'

export function Account() {
  const t = useTranslation()
  const navigate = useNavigate()
  const emailInput = useRef<HTMLInputElement>(null)
  const passwordInput = useRef<HTMLInputElement>(null)
  const [user, setUser] = useState<User | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [emailEnabled, setEmailEnabled] = useState(false)
  const [preflight, setPreflight] = useState(false)
  const [link, setLink] = useState<{ mode: LinkMode; token: string } | null>(null)
  const [signup, setSignup] = useState(false)
  const [pendingRegistration, setPendingRegistration] = useState(false)

  useEffect(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1))
    const register = fragment.get('register')
    const reset = fragment.get('reset')
    if (register || reset) {
      setLink({ mode: register ? 'register' : 'reset', token: register || reset || '' })
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
    const controller = new AbortController()
    if (register || reset) {
      fetch('/api/auth/email/link-info', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: register || reset }), signal: controller.signal,
      })
        .then(async response => {
          if (!response.ok) throw new Error('This link is invalid or expired. Please request a new link.')
          return response.json()
        })
        .then(data => { if (!controller.signal.aborted) { setEmail(data.email); setPendingRegistration(data.pending_registration === true) } })
        .catch(() => { if (!controller.signal.aborted) setMessage('Could not load this link. Please request a new one.') })
    }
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
    const data = await response.json().catch(() => null)
    if (!response.ok) {
      if (response.status === 429) throw new Error('Too many requests. Please wait a moment and try again.')
      if (response.status === 422) throw new Error('Please check your email and password. Passwords must have at least 10 characters.')
      throw new Error(typeof data?.detail === 'string' ? data.detail : 'Request failed. Please try again later.')
    }
    if (data === null) throw new Error('Unexpected server response. Please try again later.')
    return data
  }

  async function run(action: 'register' | 'login' | 'reset' | 'complete' | 'verify' | 'logout' | 'test') {
    if (busy) return
    setBusy(true)
    setMessage('')
    try {
      // Password managers can fill fields without updating React state in some browsers.
      const currentEmail = emailInput.current?.value ?? email
      const currentPassword = passwordInput.current?.value ?? password
      if (['login', 'register', 'reset', 'complete'].includes(action) && !currentEmail.trim()) {
        throw new Error('Please enter your email address.')
      }
      if ((action === 'login' || action === 'complete' || action === 'register') && currentPassword.length < 10) {
        throw new Error('Please enter a password of at least 10 characters.')
      }
      if (action === 'logout') {
        await post('/api/auth/logout')
        setUser(null)
        setMessage('Logged out.')
      } else if (action === 'test') {
        const result = await post('/api/auth/email/test-delivery')
        setMessage(result.message)
      } else if (action === 'verify' && link) {
        const result = await post('/api/auth/email/verify-registration', { token: link.token })
        setLink(null)
        setMessage(result.message)
      } else if (action === 'complete' && link) {
        const result = await post('/api/auth/email/complete', { token: link.token, email: currentEmail, password: currentPassword })
        setLink(null)
        setUser(null)
        setMessage(result.message)
      } else if (action === 'reset' || (action === 'register' && emailEnabled)) {
        const result = await post(`/api/auth/email/${action}`, action === 'register' ? { email: currentEmail, password: currentPassword } : { email: currentEmail })
        setMessage(result.message)
      } else if (action === 'login' || action === 'register') {
        await post(`/api/auth/${action}`, { email: currentEmail, password: currentPassword })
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
      <header className="page-heading"><div><h1>{t("Account")}</h1><p>{t("Register and log in to your workspace.")}</p></div></header>
      <section className="panel company-detail batch-search-form account-form">
        {link ? (
          <form className="batch-search-form" onSubmit={event => { event.preventDefault(); void run(pendingRegistration ? 'verify' : 'complete') }}>
            <h2>{link.mode === 'register' ? (pendingRegistration ? t("Verify your email") : t("Verify email and create password")) : t("Reset your password")}</h2>
            <p>{pendingRegistration ? t("Confirm your email to activate the account and password you chose.") : t("Choose a password to finish. This link can be used once.")}</p>
            <label htmlFor="verification-email">{t("Email")}</label>
            <input ref={emailInput} id="verification-email" name="username" type="email" autoComplete="username" value={email} readOnly />
            {!pendingRegistration && <><label htmlFor="new-password">{t("New password — at least 10 characters")}</label>
            <input ref={passwordInput} id="new-password" name="new-password" type="password" autoComplete="new-password" placeholder={t("Choose a new password")} value={password} onChange={event => setPassword(event.target.value)} />
            </>}
            <button className="button button-primary" type="submit" disabled={busy || !email}>{pendingRegistration ? t("Verify email") : t("Save password")}</button>
          </form>
        ) : user ? (
          <>
            <h2>{t("Signed in")}</h2><p>{user.email}</p>
            {preflight && <button className="button" type="button" disabled={busy} onClick={() => void run('test')}>{t("Send test email")}</button>}
            <button className="button button-primary" type="button" disabled={busy} onClick={() => void run('logout')}>{t("Log out")}</button>
          </>
        ) : (
          <form className="batch-search-form" onSubmit={event => { event.preventDefault(); void run(signup ? 'register' : 'login') }}>
            <label htmlFor="account-email">{t("Email")}</label>
            <input ref={emailInput} id="account-email" name="username" type="email" autoComplete="username" placeholder={t("Enter your email address")} value={email} onChange={event => setEmail(event.target.value)} />
            <label htmlFor="account-password">{t("Password — at least 10 characters")}</label>
            <input ref={passwordInput} id="account-password" name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} placeholder={t("Enter your password")} value={password} onChange={event => setPassword(event.target.value)} />
            {signup && emailEnabled && <p>{t("Choose a password now. We’ll email you a link to verify your account.")}</p>}
            <button className="button button-primary" type="submit" disabled={busy}>{signup ? t("Sign up") : t("Log in")}</button>
            <button className="button" type="button" onClick={() => { setSignup(!signup); setPassword(''); setMessage('') }}>{signup ? t("Already have an account? Log in") : t("Create an account")}</button>
            {emailEnabled && <button className="button" type="button" disabled={busy} onClick={() => void run('reset')}>{t("Forgot password?")}</button>}
          </form>
        )}
        {message && <p role="status">{t(message)}</p>}
      </section>
    </>
  )
}
