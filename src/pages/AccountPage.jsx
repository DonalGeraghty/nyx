import { useEffect, useRef, useState } from 'react'
import ExternalLLMNutrition from '../components/ExternalLLMNutrition'
import AISettings from '../components/AISettings'
import { useAuth } from '../context/AuthContext'
import { API_ENDPOINTS, authFetch } from '../config/api'
import { downloadText } from '../features/finance/lib/download'
import HabitsSettings from '../features/habits/HabitsSettings'

function AccountPage() {
  const { user, deleteAccount, logout } = useAuth()
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [exporting, setExporting] = useState(false)
  const [exportNotice, setExportNotice] = useState(null)
  const exportRequest = useRef(null)
  const demo = user?.isDemo || user?.isJanusDemo

  useEffect(() => () => exportRequest.current?.abort(), [])

  const handleExport = async () => {
    const controller = new AbortController()
    exportRequest.current = controller
    setExporting(true)
    setExportNotice(null)
    try {
      const response = await authFetch(API_ENDPOINTS.AUTH_EXPORT_ACCOUNT, { signal: controller.signal })
      if (response.status === 401) {
        if (!controller.signal.aborted) logout()
        return
      }
      const data = await response.json().catch(() => null)
      if (!response.ok || typeof data?.exported_at !== 'string') {
        throw new Error(data?.error || 'Could not download your data. Try again.')
      }
      if (controller.signal.aborted) return
      downloadText(`nyx-data-${data.exported_at.slice(0, 10)}.json`, JSON.stringify(data, null, 2), 'application/json')
      setExportNotice({ text: data.finance.ledger_included
        ? 'Download started with your imported ledger.'
        : 'Download started. No imported ledger was available.' })
    } catch (requestError) {
      if (!controller.signal.aborted) {
        setExportNotice({ error: true, text: requestError instanceof TypeError
          ? 'Could not download your data. Check your connection and try again.'
          : requestError.message })
      }
    } finally {
      if (!controller.signal.aborted) setExporting(false)
    }
  }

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

        {!user?.isDemo && (
          <section className="account-section" aria-labelledby="account-export-heading">
            <h2 id="account-export-heading">Your data</h2>
            <p className="account-section-copy">
              Download a JSON copy of your account settings, habits, nutrition history, and finance rules.
              The export includes your ledger when an imported copy is available.
            </p>
            <button type="button" className="ai-profile-submit" onClick={handleExport} disabled={exporting || busy}>
              {exporting ? 'Preparing download…' : 'Download all my data'}
            </button>
            {exportNotice && (
              <p className={`account-key-message ${exportNotice.error ? 'account-key-error' : 'account-key-success'}`} role={exportNotice.error ? 'alert' : 'status'}>
                {exportNotice.text}
              </p>
            )}
          </section>
        )}

        <AISettings />
        {!demo && <ExternalLLMNutrition key={user?.email} />}
        <div className="account-integrations">
          <HabitsSettings />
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
            <button type="submit" className="account-delete-submit" data-testid="account-delete-submit" disabled={busy || exporting}>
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
