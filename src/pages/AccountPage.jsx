import { useState } from 'react'
import AISettings from '../components/AISettings'
import { useAuth } from '../context/AuthContext'
import FinanceConnectionSettings from '../features/finance/components/FinanceConnectionSettings'
import HabitsSettings from '../features/habits/HabitsSettings'

function AccountPage() {
  const { user, deleteAccount, logout } = useAuth()
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const demo = user?.isDemo || user?.isJanusDemo

  const handleDelete = async (e) => {
    e.preventDefault()
    setError('')
    if (!password) {
      setError('Enter your password to confirm.')
      return
    }
    const confirmed = window.confirm(
      'Permanently delete your Janus account, habits, nutrition history, finance data, and AI settings? This cannot be undone.'
    )
    if (!confirmed) return
    setBusy(true)
    try {
      await deleteAccount(password)
    } catch (err) {
      setError(err.message || 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="content-page account-page">
      <div className="content-inner account-inner">
        <header className="account-header account-toolbar">
          <div>
            <h1 className="account-title">Account</h1>
            <p className="account-email">{user?.email}</p>
          </div>
          <button type="button" className="account-key-remove" data-testid="nav-sign-out" onClick={logout}>Sign out</button>
        </header>

        {demo && (
          <p className="account-demo">This account uses local demo data.</p>
        )}

        <AISettings />
        <div className="account-integrations">
          <HabitsSettings />
          {!user?.isDemo && <div className="feature-finance"><FinanceConnectionSettings /></div>}
        </div>

        {!demo && (
          <section className="account-danger" aria-labelledby="danger-heading">
          <h2 id="danger-heading" className="account-danger-title">
            Delete account
          </h2>
          <p className="account-danger-copy">
            This permanently removes your Janus account, habits, nutrition history, finance data, and AI settings.
          </p>
          <form className="account-delete-form" onSubmit={handleDelete}>
            <label className="account-delete-label" htmlFor="delete-password">
              Confirm with your password
            </label>
            <input
              id="delete-password"
              data-testid="account-delete-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="account-delete-input"
              placeholder="Current password"
              disabled={busy}
            />
            {error && (
              <div className="account-delete-error" role="alert">
                {error}
              </div>
            )}
            <button type="submit" className="account-delete-submit" data-testid="account-delete-submit" disabled={busy}>
              {busy ? 'Deleting…' : 'Delete my account'}
            </button>
          </form>
          </section>
        )}
      </div>
    </main>
  )
}

export default AccountPage
