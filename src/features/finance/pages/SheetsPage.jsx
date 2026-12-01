import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../../context/AuthContext.jsx'
import { deleteFinanceConnection, getFinanceConnection, saveFinanceConnection } from '../services/financeConnection.js'
import { getSyncStatus } from '../services/finance.js'
import { useFinanceRefresh } from '../hooks/useFinanceRefresh.js'
import { FinanceRefreshNotice } from '../components/FinanceRefresh.jsx'
import { Link } from 'react-router-dom'
import './SheetsPage.css'

export default function SheetsPage() {
  const { user, logout } = useAuth()
  const [connection, setConnection] = useState(null)
  const [workbookId, setWorkbookId] = useState('')
  const [busy, setBusy] = useState(true)
  const [message, setMessage] = useState(null)
  const [initialSync, setSync] = useState(null)
  const refresh = useFinanceRefresh()
  const importing = refresh.phase === 'working'
  const sync = refresh.sync || initialSync
  const [reload, setReload] = useState(0)
  const pending = useRef(null)

  useEffect(() => {
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    setMessage(null)
    const readStatus = user?.isJanusDemo
      ? getSyncStatus(controller.signal).then((result) => ({ connection: { connected: true }, sync: result.sync }))
      : getFinanceConnection(controller.signal)
    readStatus.then(async (result) => {
      if (!controller.signal.aborted) {
        setConnection(result.connection)
        const savedWorkbook = result.connection?.workbook_id || result.connection?.approved_workbook_id
        if (savedWorkbook) setWorkbookId(savedWorkbook)
        if (result.connection?.connected) {
          const status = result.sync ? result : await getSyncStatus(controller.signal)
          if (!controller.signal.aborted) setSync(status.sync)
        } else setSync(null)
      }
    }).catch((error) => {
      if (controller.signal.aborted) return
      if (error.status === 401) logout()
      else setMessage({ error: true, text: error.message })
    }).finally(() => { if (!controller.signal.aborted) setBusy(false) })
    return () => { controller.abort(); pending.current?.abort() }
  }, [user?.accountId, user?.isJanusDemo, logout, reload])

  async function importData(signal) {
    setMessage({ text: 'Importing transactions from your workbook…' })
    const result = await refresh.refresh()
    if (signal.aborted || !result) return
    if (result.error) throw result.error
    setMessage({ text: `Import complete: ${result.sync.row_count} transactions imported.` })
  }

  async function retryImport() {
    pending.current?.abort()
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    try {
      await importData(controller.signal)
    } catch (error) {
      if (controller.signal.aborted) return
      if (error.status === 401) logout()
      else {
        setSync((current) => current ? { ...current, stale: true } : null)
        setMessage({ error: true, text: `Data import failed. ${error.message} You can retry below.` })
      }
    } finally { if (!controller.signal.aborted) setBusy(false) }
  }

  async function change(event, remove = false) {
    event.preventDefault()
    if (importing) return
    if (remove && !window.confirm('Disconnect Google Sheets and clear imported data? Your rules are retained. To revoke Google access too, remove the reader email from the Sheet’s sharing settings.')) return
    pending.current?.abort()
    const controller = new AbortController()
    pending.current = controller
    refresh.setConnectionBusy(true)
    setBusy(true)
    setMessage(null)
    let saved = false
    try {
      const result = remove
        ? await deleteFinanceConnection(controller.signal)
        : await saveFinanceConnection(workbookId.trim(), controller.signal)
      if (!controller.signal.aborted) {
        setConnection(result.connection)
        setSync(null)
        refresh.clearRefresh()
        refresh.setConnectionBusy(false)
        if (remove) setMessage({ text: 'Google Sheets disconnected. Saved rules are retained.' })
        else {
          saved = true
          await importData(controller.signal)
        }
      }
    } catch (error) {
      if (controller.signal.aborted) return
      if (error.status === 401) logout()
      else setMessage({ error: true, text: saved ? `Workbook connected, but data import failed. ${error.message} Retry the import below.` : error.message })
    } finally {
      refresh.setConnectionBusy(false)
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  async function copyReader() {
    try {
      await navigator.clipboard.writeText(connection.service_account_email)
      setMessage({ text: 'Reader address copied. Share your Sheet with this address as Viewer.' })
    } catch {
      setMessage({ text: 'Select the reader address above and copy it manually.' })
    }
  }

  const savedImport = Boolean(sync?.snapshot_id)
  let connectionStatus = 'Unavailable'
  if (user?.isJanusDemo) connectionStatus = 'Demo'
  else if (busy) connectionStatus = 'Working…'
  else if (connection) connectionStatus = connection.connected ? 'Connected' : 'Not connected'

  let importStatus = 'Import needed'
  if (importing) importStatus = 'Import in progress'
  else if (savedImport) importStatus = sync.stale || refresh.phase === 'error' ? 'Saved import · refresh needed' : 'Data imported'

  return (
    <main className="page">
      <section className="app-panel finance-connection" aria-labelledby="finance-connection-title">
        <header>
          <h1 id="finance-connection-title">Google Sheets</h1>
          <span className="status-badge">{connectionStatus}</span>
        </header>
        {user?.isJanusDemo ? <p>This demo already contains synthetic transactions. Demo mode never sends Google credentials.</p> : (
          <>
            <p>Share your finance workbook with the reader below as <strong>Viewer</strong>, then connect it here. Access renews automatically.</p>
            {connection?.service_account_email ? (
              <div className="finance-reader-address">
                <label htmlFor="finance-reader-email">Share with this reader</label>
                <input id="finance-reader-email" value={connection.service_account_email} readOnly onFocus={(event) => event.target.select()} />
                <button className="secondary-button" type="button" onClick={copyReader}>Copy reader email</button>
              </div>
            ) : !busy && connection && <p role="note">Automatic Sheet access has not been configured yet.</p>}
            {connection?.service_account_email && !connection.approved_workbook_id && <p role="note">Your workbook needs approval for this Janus account before you can connect it.</p>}
            {connection?.connected && (
              <p>Workbook <strong>{connection.workbook_id}</strong>. {connection.mode === 'access_token' ? 'Your existing token connection is still active. Connect below to switch to automatic access.' : 'Connected with automatic access.'}</p>
            )}
            <form onSubmit={change}>
              <label htmlFor="finance-workbook-id">Spreadsheet link or ID</label>
              <input id="finance-workbook-id" type="text" autoComplete="off" maxLength={2048} value={workbookId} onChange={(event) => setWorkbookId(event.target.value)} disabled={busy || importing} placeholder="https://docs.google.com/spreadsheets/d/…" required />
              <div className="form-actions">
                <button className="primary-button" disabled={busy || importing || !workbookId.trim() || !connection?.service_account_ready}>{importing ? 'Importing data…' : 'Connect and import'}</button>
                {connection?.connected && <button className="secondary-button" type="button" disabled={busy || importing} onClick={(event) => change(event, true)}>Disconnect</button>}
                {!connection && !busy && <button className="secondary-button" type="button" onClick={() => setReload((value) => value + 1)}>Retry connection status</button>}
              </div>
            </form>
          </>
        )}
        {message && <p className={`settings-message${message.error ? ' is-error' : ''}`} role={message.error ? 'alert' : 'status'}>{message.text}</p>}
        {!message && <FinanceRefreshNotice state={refresh} hasData={savedImport} />}
        {connection?.connected && (
          <div className="finance-import-status" aria-label="Data import status">
            <h2>{importStatus}</h2>
            {savedImport ? (
              <p>
                {sync.row_count} transactions · last imported {new Date(sync.last_success_at || sync.fetched_at).toLocaleString('en-IE', { timeZone: 'Europe/Dublin' })}
                {sync.coverage?.first_month && <> · {sync.coverage.first_month} to {sync.coverage.last_month}</>}
              </p>
            ) : <p>{importing ? 'Reading your Sheet. Completion will be confirmed here.' : 'Import your workbook before reviewing the ledger.'}</p>}
            {sync?.warnings?.length > 0 && <p>{sync.warnings.length} import warning(s). Review the dashboard’s data-quality details.</p>}
            <div className="form-actions">
              <button className="secondary-button" type="button" onClick={retryImport} disabled={busy || importing}>{importing ? 'Importing…' : savedImport ? 'Import latest data' : 'Import data'}</button>
              <Link className="secondary-button" to="/finance/rules">Manage rules</Link>
              <Link className="secondary-button" to="/finance/ledger">View ledger</Link>
            </div>
          </div>
        )}
      </section>
    </main>
  )
}
