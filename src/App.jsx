import { lazy, Suspense, useEffect } from 'react'
import { ChartNoAxesCombined, ListChecks, UserRound, Utensils } from 'lucide-react'
import { BrowserRouter, Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import AmbientBackground from './components/AmbientBackground'
import LoginSplash from './pages/LoginSplash'
import NyxHome from './pages/NyxHome'
import { AuthProvider, useAuth } from './context/AuthContext'
import { TabSessionProvider } from './features/finance/context/TabSessionContext'
import { FinanceRefreshButton, FinanceRefreshNotice } from './features/finance/components/FinanceRefresh'
import { useFinanceRefresh } from './features/finance/hooks/useFinanceRefresh'
import './features/finance/finance.css'

const DataPage = lazy(() => import('./pages/DataPage'))
const ChartsPage = lazy(() => import('./pages/ChartsPage'))
const AccountPage = lazy(() => import('./pages/AccountPage'))
const Habits = lazy(() => import('./features/habits/Habits'))
const DashboardPage = lazy(() => import('./features/finance/pages/DashboardPage'))
const TransactionsPage = lazy(() => import('./features/finance/pages/TransactionsPage'))
const RulesPage = lazy(() => import('./features/finance/pages/RulesPage'))
const AskPage = lazy(() => import('./features/finance/pages/AskPage'))
const SheetsPage = lazy(() => import('./features/finance/pages/SheetsPage'))
const InstructionsPage = lazy(() => import('./features/finance/pages/InstructionsPage'))

const areas = [
  { path: '/habits', label: 'Habits', icon: ListChecks, pages: [['', 'Today'], ['/manage', 'Manage'], ['/calendar', 'Calendar']] },
  { path: '/nutrition', label: 'Nutrition', icon: Utensils, pages: [['', 'Food log'], ['/data', 'Data'], ['/charts', 'Charts']] },
  { path: '/finance', label: 'Finance', icon: ChartNoAxesCombined, pages: [['/ask', 'Ask'], ['', 'Dashboard'], ['/ledger', 'Ledger'], ['/rules', 'Rules'], ['/sheets', 'Sheets'], ['/guide', 'Guide']] },
]

const legacyRoutes = {
  '/data': '/nutrition/data',
  '/charts': '/nutrition/charts',
  '/recommendations': '/nutrition',
  '/transactions': '/finance/ledger',
  '/rules': '/finance/rules',
  '/ask': '/finance/ask',
  '/instructions': '/finance/guide',
  '/budget': '/finance',
}

function areaFor(pathname) {
  return areas.find(({ path }) => pathname === path || pathname.startsWith(path + '/'))
}

function accountAreaKey(accountId) {
  return 'nyx:last-area:' + accountId
}

function ResumeArea() {
  const { user } = useAuth()
  let saved
  try { saved = localStorage.getItem(accountAreaKey(user.accountId)) } catch { /* Storage is optional. */ }
  return <Navigate to={areas.some(({ path }) => path === saved) ? saved : '/nutrition'} replace />
}

function LegacyRedirect({ to }) {
  const { search, hash } = useLocation()
  return <Navigate to={{ pathname: to, search, hash }} replace />
}

function AppNavigation({ accountId }) {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const area = areaFor(pathname)
  useEffect(() => {
    if (area?.pages.some(([suffix]) => area.path + suffix === pathname)) {
      try { localStorage.setItem(accountAreaKey(accountId), area.path) } catch { /* Storage is optional. */ }
    }
    if (pathname !== '/' && !legacyRoutes[pathname] && area?.path !== '/finance') window.scrollTo(0, 0)
  }, [accountId, area, pathname])

  const links = area?.pages.map(([suffix, label]) => <NavLink key={suffix} to={area.path + suffix} end>{label}</NavLink>)
  const financeToolbar = area?.path === '/finance' && !user?.isDemo
  return <header className="workspace-header">
    <div className="workspace-header-main">
      <NavLink className="workspace-brand" to="/" aria-label="Nyx home">
        <img src="/icons/nyx-192.png" alt="" width="32" height="32" />
        <span>Nyx</span>
      </NavLink>
      <nav className="workspace-areas" aria-label="Primary navigation">
        <div className="workspace-switcher">
          {areas.map(({ path, label, icon: Icon }) => (
            <NavLink key={path} to={path}>
              <Icon size={16} strokeWidth={1.7} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
        <NavLink className="workspace-account" to="/account" aria-label="Account">
          <UserRound size={17} strokeWidth={1.7} aria-hidden="true" />
          <span>Account</span>
        </NavLink>
      </nav>
    </div>
    {area && <nav className={`workspace-pages${financeToolbar ? ' workspace-finance-pages' : ''}`} aria-label={area.label + ' navigation'}>
      {financeToolbar ? <><div className="workspace-finance-links">{links}</div><FinanceRefreshButton /></> : links}
    </nav>}
  </header>
}

function AccountWorkspace({ accountId }) {
  return <TabSessionProvider key={accountId}>
    <div className="app">
      <AmbientBackground />
      <AppNavigation accountId={accountId} />
      <Suspense fallback={<div className="page-loading" role="status">Loading page&hellip;</div>}>
        <Outlet />
      </Suspense>
    </div>
  </TabSessionProvider>
}

function ProtectedLayout() {
  const { user, loading } = useAuth()
  if (loading) return <div className="auth-loading" role="status">Restoring your session&hellip;</div>
  if (!user) return <LoginSplash />
  return <AccountWorkspace key={user.accountId} accountId={user.accountId} />
}

function FinanceLayout() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const refresh = useFinanceRefresh()
  if (user.isDemo) return <main className="content-page"><div className="content-inner">
    <h1>Finance</h1>
    <p>Sign in with a Janus account, or start the local Janus demo to explore Finance.</p>
  </div></main>
  const showStatus = /^\/finance\/(guide|rules)\/?$/.test(pathname) && ['working', 'error'].includes(refresh.phase)
  return <div className="feature-finance">
    {showStatus && <div className="finance-refresh-global"><FinanceRefreshNotice state={refresh} hasData={Boolean(refresh.sync)} /></div>}
    <Outlet />
  </div>
}

export default function App() {
  return <AuthProvider>
    <BrowserRouter>
      <Routes>
        <Route element={<ProtectedLayout />}>
          <Route index element={<ResumeArea />} />
          <Route path="nutrition">
            <Route index element={<NyxHome />} />
            <Route path="data" element={<DataPage />} />
            <Route path="charts" element={<ChartsPage />} />
          </Route>
          <Route path="habits" element={<Habits />}>
            <Route index element={null} />
            <Route path="manage" element={null} />
            <Route path="calendar" element={null} />
          </Route>
          <Route path="finance" element={<FinanceLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="ledger" element={<TransactionsPage />} />
            <Route path="rules" element={<RulesPage />} />
            <Route path="ask" element={<AskPage />} />
            <Route path="sheets" element={<SheetsPage />} />
            <Route path="guide" element={<InstructionsPage />} />
          </Route>
          <Route path="account" element={<AccountPage />} />
          {Object.entries(legacyRoutes).map(([path, to]) => <Route key={path} path={path} element={<LegacyRedirect to={to} />} />)}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </AuthProvider>
}
