import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import InstructionsPage from './InstructionsPage.jsx'
import { LLM_RULE_BRIEF, RULE_CSV_HEADER } from '../lib/ruleGuide.js'

it('explains setup and provides a copyable, review-first LLM contract', async () => {
  const user = userEvent.setup()
  render(<MemoryRouter><InstructionsPage /></MemoryRouter>)
  const setup = screen.getByRole('region', { name: 'Connect your workbook' })
  expect(within(setup).getByRole('link', { name: 'Sheets' })).toHaveAttribute('href', '/finance/sheets')
  expect(within(screen.getByRole('region', { name: 'Set up Ask' }))
    .getByRole('link', { name: 'Ask', exact: true })).toHaveAttribute('href', '/finance/ask')
  await user.click(screen.getByRole('button', { name: 'Open the AI rule brief' }))
  expect(screen.getByRole('button', { name: 'AI rule brief' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByLabelText('Nyx Finance rule brief')).toHaveValue(LLM_RULE_BRIEF)
  await user.click(screen.getByRole('button', { name: 'Copy brief' }))
  expect(await navigator.clipboard.readText()).toContain(RULE_CSV_HEADER)
  expect(screen.getByRole('status')).toHaveTextContent('AI rule brief copied')
  expect(LLM_RULE_BRIEF).toContain('HOW NYX FINANCE WORKS')
  expect(LLM_RULE_BRIEF).toContain('Save AI profile')
  expect(LLM_RULE_BRIEF).toContain('Default new suggestions to review')
  expect(LLM_RULE_BRIEF).toContain('Ask is read-only')
})
