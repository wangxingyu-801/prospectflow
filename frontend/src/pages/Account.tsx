import { useEffect, useState } from 'react'

type User = {
  id: number
  email: string
}

export function Account() {
  const [user, setUser] = useState<User | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    fetch('/api/auth/me', { signal: controller.signal })
      .then(async (response) => {
        if (response.ok) {
          const current: User = await response.json()

          if (!controller.signal.aborted) {
            setUser(current)
          }
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setMessage('Could not check the current session.')
        }
      })

    return () => controller.abort()
  }, [])

  async function submit(action: 'register' | 'login') {
    if (busy) return

    setBusy(true)
    setMessage('')

    try {
      const response = await fetch(`/api/auth/${action}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      })

      if (!response.ok) {
        const error: { detail?: string } = await response.json()
        setMessage(error.detail ?? 'Request failed.')
        return
      }

      if (action === 'register') {
        setMessage('Account created. You can now log in.')
      } else {
        const current: User = await response.json()
        setUser(current)
        setPassword('')
        setMessage('Logged in successfully.')
      }
    } catch {
      setMessage('Could not reach the backend.')
    } finally {
      setBusy(false)
    }
  }

  async function logout() {
    setBusy(true)
    setMessage('')

    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
      })

      if (!response.ok) {
        setMessage('Could not log out.')
        return
      }

      setUser(null)
      setPassword('')
      setMessage('Logged out.')
    } catch {
      setMessage('Could not reach the backend.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <header className="page-heading">
        <div>
          <h1>Account</h1>
          <p>Register and log in to your local workspace.</p>
        </div>
      </header>

      <section className="panel company-detail batch-search-form">
        {user ? (
          <>
            <h2>Signed in</h2>

            <p>{user.email}</p>

            <button
              className="button button-primary"
              type="button"
              disabled={busy}
              onClick={() => void logout()}
            >
              Log out
            </button>
          </>
        ) : (
          <>
            <label htmlFor="account-email">Email</label>

            <input
              id="account-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />

            <label htmlFor="account-password">
              Password — at least 10 characters
            </label>

            <input
              id="account-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />

            <button
              className="button button-primary"
              type="button"
              disabled={busy}
              onClick={() => void submit('register')}
            >
              Create account
            </button>

            <button
              className="button button-primary"
              type="button"
              disabled={busy}
              onClick={() => void submit('login')}
            >
              Log in
            </button>
          </>
        )}

        {message && <p role="status">{message}</p>}
      </section>
    </>
  )
}