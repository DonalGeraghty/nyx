import { useEffect, useState } from 'react'
import { API_BASE_URL, authFetch } from '../config/api'

const path = '/api/user/external-llm-nutrition-token'

export default function ExternalLLMNutrition() {
  const [active, setActive] = useState(null)
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    authFetch(path, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error('Integration unavailable')
        const data = await response.json()
        if (!controller.signal.aborted) setActive(data.active)
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('Could not load integration status.')
      })
    return () => controller.abort()
  }, [])

  async function change(method) {
    if (active && !window.confirm(method === 'DELETE'
      ? 'Revoke external LLM access?' : 'Replace the existing token? Existing integrations will stop working.')) return
    setBusy(true)
    setError('')
    setToken('')
    try {
      const response = await authFetch(path, { method })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Integration request failed')
      setActive(data.active)
      setToken(data.token || '')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="account-section" aria-labelledby="external-llm-heading">
      <h2 id="external-llm-heading">External LLM nutrition API</h2>
      <p className="account-section-copy">
        Give compatible AI clients read-only access to your recorded food, calories and protein.
        This token cannot access finance, habits or change meals.
      </p>
      <p>{active === null ? 'Status unavailable' : active ? 'Token active' : 'Not configured'}</p>
      <p className="account-section-copy">Daily endpoint:</p>
      <code style={{ overflowWrap: 'anywhere' }}>{API_BASE_URL}/api/v1/external-llm/nutrition/daily?date=YYYY-MM-DD</code>
      <p className="account-section-copy">Use the token in the Authorization: Bearer header. Only share it with a trusted, authenticated integration.</p>
      <button type="button" className="ai-profile-submit" disabled={busy || active === null} onClick={() => change('POST')}>
        {active ? 'Replace token' : 'Generate token'}
      </button>
      {active && <button type="button" className="account-key-remove" disabled={busy} onClick={() => change('DELETE')}>Revoke token</button>}
      {token && <div>
        <p role="status">Copy this token now. It cannot be retrieved again.</p>
        <input aria-label="Nutrition integration token" readOnly value={token} autoComplete="off" />
        <button type="button" onClick={async () => {
          try { await navigator.clipboard.writeText(token) } catch { setError('Copy failed. Select and copy the token manually.') }
        }}>Copy token</button>
        <button type="button" onClick={() => setToken('')}>Hide token</button>
      </div>}
      {error && <p role="alert" className="account-key-error">{error}</p>}
    </section>
  )
}
