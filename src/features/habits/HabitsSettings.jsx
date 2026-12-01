import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import useHabits from './hooks/useHabits'
import './habits.css'

export default function HabitsSettings() {
  const { user, logout } = useAuth()
  const { state, loading, busy, error, mutate, retry } = useHabits(user, logout)
  const [timezone, setTimezone] = useState('')
  const [message, setMessage] = useState('')
  const zones = Intl.supportedValuesOf?.('timeZone') || ['Europe/Dublin']

  async function save(event) {
    event.preventDefault()
    setMessage('')
    try {
      await mutate('/api/habits/settings', 'PUT', { timezone: timezone.trim() })
      setTimezone('')
      setMessage('Timezone saved.')
    } catch (failure) {
      setMessage(failure.message)
    }
  }

  return <section className="account-settings-panel" aria-labelledby="habits-settings-title">
    <h2 id="habits-settings-title" className="account-danger-title">Habit timezone</h2>
    <p>{state.timezone ? 'Habits and streaks follow ' + state.timezone + '.' : 'Set the timezone used for habit schedules and streaks.'}</p>
    <div className="feature-habits"><form className="habit-account-settings" onSubmit={save}>
      <label htmlFor="habit-timezone">Timezone</label>
      <input id="habit-timezone" list="habit-timezones" required value={timezone} onChange={(event) => setTimezone(event.target.value)} placeholder={state.timezone || 'Europe/Dublin'} disabled={busy || loading} />
      <datalist id="habit-timezones">{['UTC', ...zones].map((zone) => <option key={zone} value={zone} />)}</datalist>
      <button type="submit" className="primary-button" disabled={busy || loading}>Save timezone</button>
    </form></div>
    {message && <p role="status">{message}</p>}
    {error && !message && <p role="alert">{error} <button type="button" className="account-key-remove" onClick={retry}>Retry</button></p>}
  </section>
}
