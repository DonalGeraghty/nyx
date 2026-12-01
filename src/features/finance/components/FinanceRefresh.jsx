import { Check, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { isWorkbookConnectionError, useFinanceRefresh } from '../hooks/useFinanceRefresh.js'
import './FinanceRefresh.css'

const ORBIT_DELAY = [0, 1, 2, 7, null, 3, 6, 5, 4]

function RefreshLattice() {
  return <span className="finance-refresh-lattice" aria-hidden="true">
    {ORBIT_DELAY.map((delay, index) => (
      <i key={index} data-centre={delay === null || undefined} style={{ '--cell-delay': `${(delay ?? 0) * 90}ms` }} />
    ))}
  </span>
}

export function FinanceRefreshButton() {
  const { phase, sync, version, refresh, connectionBusy } = useFinanceRefresh()
  const working = phase === 'working'
  const disabled = working || connectionBusy
  const refreshedAt = sync?.fetched_at && new Date(sync.fetched_at).toLocaleString('en-IE', { timeZone: 'Europe/Dublin' })
  return (
    <button
      type="button"
      className="finance-refresh-toolbar"
      aria-label={working ? 'Refreshing finance data' : 'Refresh data'}
      aria-disabled={disabled}
      title={refreshedAt ? `Last refreshed ${refreshedAt}` : 'Refresh data from Google Sheets'}
      onClick={() => { if (!disabled) refresh() }}
    >
      <span className="finance-refresh-toolbar-icon" aria-hidden="true">
        <RefreshCw size={16} className={working ? 'is-spinning' : undefined} />
        {phase === 'done' && <Check size={16} className="finance-refresh-toolbar-check" key={version} />}
      </span>
      <span className="finance-refresh-toolbar-label">{working ? 'Refreshing…' : 'Refresh data'}</span>
    </button>
  )
}

export function FinanceRefreshNotice({ state, needsData = false, hasData = false, updating = false, connectionCode, onRetryQuestion }) {
  const { phase, error, refresh } = state
  if (phase === 'error' || (phase !== 'working' && isWorkbookConnectionError(connectionCode))) {
    const code = isWorkbookConnectionError(error?.code) ? error.code : connectionCode
    const setup = code === 'finance_not_connected'
    const reconnect = code === 'sheets_reconnect_required'
    let message = hasData ? 'Refresh failed. Showing your last import.' : 'Could not refresh the ledger.'
    if (setup) message = 'Connect your Google Sheet to get data.'
    else if (reconnect) message = 'Reconnect your Google Sheet to refresh the ledger.'
    return <div className="finance-refresh-row">
      <p role="alert">{message}</p>
      {setup || reconnect
        ? <Link className="finance-refresh-action" to="/finance/sheets">{setup ? 'Connect Google Sheet' : 'Reconnect in Sheets'}</Link>
        : <button className="finance-refresh-action" type="button" onClick={refresh} disabled={state.connectionBusy}>Try again</button>}
    </div>
  }
  if (phase === 'working' || updating) {
    return <div className="finance-refresh-row" role="status">
      <RefreshLattice />
      <p key={phase === 'working' ? 'import' : 'view'} className="finance-refresh-label">
        {phase === 'working' ? 'Refreshing from Google Sheets…' : 'Updating this view…'}
      </p>
    </div>
  }
  if (onRetryQuestion && !needsData) {
    return <div className="finance-refresh-row">
      <Check size={16} className="finance-refresh-ready-icon" aria-hidden="true" />
      <p role="status">Ledger ready</p>
      <button type="button" className="finance-refresh-action" onClick={onRetryQuestion}>Try question again</button>
    </div>
  }
  if (!needsData) return null
  return <div className="finance-refresh-row">
    <p>Your ledger needs a refresh.</p>
    <button type="button" className="finance-refresh-action" onClick={refresh} disabled={state.connectionBusy}><RefreshCw size={14} aria-hidden="true" />Get data</button>
  </div>
}
