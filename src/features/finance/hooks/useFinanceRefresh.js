import { useCallback } from 'react'
import { useStoredState, useTabSession } from '../context/TabSessionContext.jsx'
import { syncNow } from '../services/finance.js'

const INITIAL_REFRESH = { phase: 'idle', version: 0, sync: null, error: null }
export const isWorkbookConnectionError = (code) => code === 'finance_not_connected' || code === 'sheets_reconnect_required'

export function useFinanceRefresh() {
  const session = useTabSession()
  const [state, setState] = useStoredState(session, 'finance.refresh', INITIAL_REFRESH)
  const [connectionBusy, setConnectionBusy] = useStoredState(session, 'finance.connectionBusy', false)

  const refresh = useCallback(() => {
    if (session.get('finance.connectionBusy', false)) return Promise.resolve(null)
    if (session.requests.financeRefresh) return session.requests.financeRefresh.result
    const controller = new AbortController()
    const request = { abort: () => controller.abort() }
    session.setRequest('financeRefresh', request)
    setState((current) => ({ ...current, phase: 'working', error: null }))

    request.result = Promise.resolve()
      .then(() => syncNow(controller.signal))
      .then(({ sync }) => {
        if (controller.signal.aborted) return null
        setState((current) => ({ phase: 'done', version: current.version + 1, sync, error: null }))
        return { sync }
      })
      .catch((error) => {
        if (controller.signal.aborted) return null
        setState((current) => ({ ...current, phase: 'error', error }))
        return { error }
      })
      .finally(() => {
        if (session.requests.financeRefresh === request) session.setRequest('financeRefresh', null)
      })

    return request.result
  }, [session, setState])

  const clearRefresh = useCallback(() => {
    session.requests.financeRefresh?.abort()
    session.setRequest('financeRefresh', null)
    setState((current) => ({ ...INITIAL_REFRESH, version: current.version }))
  }, [session, setState])

  return { ...state, refresh, clearRefresh, connectionBusy, setConnectionBusy }
}
