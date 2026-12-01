import { useState } from 'react'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import HabitTracker from './HabitTracker'
import { checkinKey } from '../services/habits'

const start = '2026-11-01'
const yesterday = '2026-11-09'
const today = '2026-11-10'
const tomorrow = '2026-11-11'
const habits = [
  { id: 'read', name: 'Read' },
  { id: 'walk', name: 'Walk' },
].map((habit) => ({
  ...habit,
  icon: 'check',
  colour: '#a5c9ad',
  group_id: null,
  start_date: start,
  schedule_history: [{ effective_from: start, days: [0, 1, 2, 3, 4, 5, 6], archived: false }],
}))
const state = { habits, categories: [], groups: [], timezone: 'UTC', stats: {} }
const loadRange = async () => {}

function Tracker({ page = 'calendar', onWrite }) {
  const [checkins, setCheckins] = useState({
    [checkinKey('read', yesterday)]: { completed: true },
    [checkinKey('walk', yesterday)]: { completed: false, note: 'After lunch' },
    [checkinKey('read', today)]: { completed: true, note: 'Today’s note' },
  })
  const mutate = async (path, method, body) => {
    onWrite(path, method, body)
    const [, , , habitId, , date] = path.split('/')
    setCheckins((current) => ({ ...current, [checkinKey(habitId, date)]: body }))
  }
  return <HabitTracker page={page} store={{ state, checkins, mutate, loadRange }} />
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('toggles past statuses and updates the completion shade while today stays read-only', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(`${today}T12:00:00Z`))
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect() {}
  })
  const user = userEvent.setup()
  const onWrite = vi.fn()
  const view = render(<Tracker onWrite={onWrite} />)

  const detail = () => within(screen.getByRole('heading', { name: /Today’s habits|Your record|Coming up/ }).closest('section'))
  await detail().findByText('Incomplete')
  expect(detail().getByText('Complete')).toBeVisible()
  expect(detail().queryByRole('button')).not.toBeInTheDocument()
  expect(detail().queryByText('Today’s note')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: new RegExp(today) })).toHaveStyle('--habit-day-completion: 50%')

  await user.click(screen.getByRole('button', { name: new RegExp(tomorrow) }))
  expect(detail().getAllByText('Upcoming')).toHaveLength(2)
  expect(detail().queryByRole('button')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: new RegExp(tomorrow) })).toHaveStyle('--habit-day-completion: 0%')

  await user.click(screen.getByRole('button', { name: new RegExp(yesterday) }))
  const missed = detail().getByRole('button', { name: 'Missed: Walk. Mark complete' })
  missed.focus()
  await user.keyboard('{Enter}')
  expect(onWrite).toHaveBeenLastCalledWith(`/api/habits/walk/checkins/${yesterday}`, 'PUT', {
    completed: true,
  })
  const complete = detail().getByRole('button', { name: 'Complete: Walk. Mark missed' })
  expect(complete).toHaveFocus()
  expect(detail().queryByText('After lunch')).not.toBeInTheDocument()
  const cell = screen.getByRole('button', { name: new RegExp(yesterday) })
  expect(cell).toHaveTextContent('2/2')
  expect(cell).toHaveStyle('--habit-day-completion: 100%')

  await user.click(complete)
  expect(onWrite).toHaveBeenLastCalledWith(`/api/habits/walk/checkins/${yesterday}`, 'PUT', {
    completed: false,
  })
  expect(cell).toHaveTextContent('1/2')
  expect(cell).toHaveStyle('--habit-day-completion: 50%')

  view.rerender(<Tracker page="today" onWrite={onWrite} />)
  expect(screen.getByRole('button', { name: 'Complete Walk', exact: true })).toBeVisible()
  expect(screen.getByRole('button', { name: 'View history for Walk' })).toBeVisible()
  expect(screen.queryByRole('button', { name: /note/i })).not.toBeInTheDocument()
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  screen.getByRole('button', { name: 'Undo Read', exact: true }).focus()
  await user.keyboard('{Enter}')
  expect(onWrite).toHaveBeenLastCalledWith(`/api/habits/read/checkins/${today}`, 'PUT', {
    completed: false,
  })
  view.rerender(<Tracker onWrite={onWrite} />)
  expect(await screen.findByRole('button', { name: `${today}, Incomplete, 0 of 2 complete` })).toHaveStyle('--habit-day-completion: 0%')
})
