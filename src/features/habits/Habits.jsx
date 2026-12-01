import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import useHabits from './hooks/useHabits'
import HabitTracker from './pages/HabitTracker'
import './habits.css'

const paths = { today: '/habits', habits: '/habits/manage', calendar: '/habits/calendar' }

export default function Habits() {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const store = useHabits(user, logout)
  const page = Object.keys(paths).find((key) => paths[key] === pathname.replace(/\/$/, '')) || 'today'

  return <div className="feature-habits">
    {store.error && <div className="habit-sync-error" role="status">
      <p>{store.error}</p>
      <button type="button" className="text-button" onClick={store.retry}>Retry</button>
    </div>}
    <HabitTracker page={page} store={store} onPage={(next) => navigate(paths[next])} />
  </div>
}
