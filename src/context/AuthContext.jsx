import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  API_BASE_URL,
  API_ENDPOINTS,
  authFetch,
  getStoredToken,
  setStoredToken,
} from '../config/api'

const AuthContext = createContext(null)
const DEMO_TOKEN = 'local-demo-session'
const DEMO_USER = {
  email: 'demo@nyx.local',
  accountId: 'local-demo-account',
  isDemo: true,
}

export const localJanusDemoEnabled = import.meta.env.DEV && import.meta.env.VITE_LOCAL_DEMO === 'true'

function verifiedProfile(user, email = user.email) {
  return {
    email: user.email || email,
    accountId: user.account_id,
    isJanusDemo: localJanusDemoEnabled && user.is_demo === true,
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [sessionState, setSessionState] = useState('loading')

  const logout = useCallback(async () => {
    setStoredToken('')
    setUser(null)
    setSessionState('anonymous')
  }, [])

  const bootstrap = useCallback(async () => {
    const token = getStoredToken()
    if (import.meta.env.DEV && token === DEMO_TOKEN) {
      if (localJanusDemoEnabled) {
        setStoredToken('')
        setUser(null)
        setSessionState('anonymous')
      } else {
        setUser(DEMO_USER)
        setSessionState('verified')
      }
      setLoading(false)
      return
    }
    if (!token) {
      setUser(null)
      setSessionState('anonymous')
      setLoading(false)
      return
    }
    try {
      const response = await authFetch(API_ENDPOINTS.AUTH_ME, { method: 'GET' })
      const data = await response.json().catch(() => ({}))
      if (response.ok && data.user?.email && data.user?.account_id) {
        setUser(verifiedProfile(data.user))
        setSessionState('verified')
      } else {
        if (response.status === 401 || response.status === 403) setStoredToken('')
        setUser(null)
        setSessionState('anonymous')
      }
    } catch {
      setUser(null)
      setSessionState('anonymous')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    bootstrap()
  }, [bootstrap])

  const login = useCallback(async (email, password) => {
    const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.AUTH_LOGIN}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(data.error || 'Login failed')
    if (!data.user?.account_id) throw new Error('Login response did not include an account ID')
    setStoredToken(data.token)
    setUser(verifiedProfile(data.user, email))
    setSessionState('verified')
    return data
  }, [])

  const loginAsDemo = useCallback(async () => {
    if (!import.meta.env.DEV) return
    if (localJanusDemoEnabled) {
      const { protocol, hostname } = new URL(API_BASE_URL)
      if (protocol !== 'http:' || hostname !== '127.0.0.1') throw new Error('The Janus demo needs a loopback API URL.')
      const { DEMO_EMAIL, DEMO_PASSWORD } = await import('../features/finance/services/demoAccount')
      await login(DEMO_EMAIL, DEMO_PASSWORD)
      return
    }
    setStoredToken(DEMO_TOKEN)
    setUser(DEMO_USER)
    setSessionState('verified')
  }, [login])

  const register = useCallback(async (email, password) => {
    const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.AUTH_REGISTER}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(data.error || 'Registration failed')
    if (!data.user?.account_id) {
      throw new Error('Registration response did not include an account ID')
    }
    setStoredToken(data.token)
    setUser(verifiedProfile(data.user, email))
    setSessionState('verified')
    return data
  }, [])

  const deleteAccount = useCallback(async (password) => {
    if (!user?.email) throw new Error('Not signed in')
    if (user.isDemo || user.isJanusDemo) throw new Error('Demo accounts cannot be deleted.')
    const response = await authFetch(API_ENDPOINTS.AUTH_DELETE_ACCOUNT, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(data.error || 'Could not delete account')
    setStoredToken('')
    setUser(null)
    setSessionState('anonymous')
  }, [user])

  const value = useMemo(
    () => ({
      user,
      loading,
      sessionState,
      login,
      loginAsDemo,
      register,
      logout,
      deleteAccount,
      refreshSession: bootstrap,
    }),
    [
      user,
      loading,
      sessionState,
      login,
      loginAsDemo,
      register,
      logout,
      deleteAccount,
      bootstrap,
    ]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
