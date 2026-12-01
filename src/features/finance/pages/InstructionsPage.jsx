import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTabState, useTabScroll } from '../context/TabSessionContext.jsx'
import { downloadText } from '../lib/download.js'
import { EXAMPLE_RULES, LLM_RULE_BRIEF, SHEET_HEADER } from '../lib/ruleGuide.js'
import './InstructionsPage.css'

const providers = [
  ['OpenAI', 'https://platform.openai.com/api-keys', 'https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform', 'API billing help'],
  ['Anthropic', 'https://platform.claude.com/settings/keys', 'https://platform.claude.com/docs/en/get-api-key', 'API key setup'],
  ['Mistral', 'https://console.mistral.ai/api-keys', 'https://docs.mistral.ai/getting-started/quickstarts/studio/activate-and-generate-api-key', 'API key setup'],
]

const chapters = [
  ['sheet', 'Connect your workbook'],
  ['overview', 'Review your cash flow'],
  ['rules', 'Create and import rules'],
  ['ai', 'Set up Ask'],
  ['routine', 'Troubleshoot an import'],
]

function Chapter({ id, title, children }) {
  return (
    <section className="guide-chapter" id={id} aria-labelledby={id + '-title'}>
      <h2 id={id + '-title'}>{title}</h2>
      {children}
    </section>
  )
}

export default function InstructionsPage() {
  const [audience, setAudience] = useTabState('instructions.audience', 'people')
  const [notice, setNotice] = useState('')
  const brief = useRef(null)
  useTabScroll('instructions', true)

  function showAudience(next) {
    setAudience(next)
    setNotice('')
  }

  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(LLM_RULE_BRIEF)
      setNotice('AI rule brief copied.')
    } catch {
      brief.current?.focus()
      brief.current?.select()
      setNotice('Copy the selected brief or download the text file.')
    }
  }

  return (
    <main className="page instructions-page">
      <header className="guide-hero">
        <h1>Finance guide</h1>
        <p>Connect your Google Sheet, review your cash flow, and learn how to use Rules and Ask.</p>
      </header>

      <div className="guide-toolbar">
        <div className="guide-audience" role="group" aria-label="Guide view">
          <button type="button" aria-pressed={audience === 'people'} onClick={() => showAudience('people')}>Setup guide</button>
          <button type="button" aria-pressed={audience === 'llms'} onClick={() => showAudience('llms')}>AI rule brief</button>
        </div>
      </div>

      {audience === 'people' ? (
        <div className="guide-layout">
          <nav className="guide-contents" aria-label="Guide contents">
            {chapters.map(([id, title]) => <a key={id} href={'#' + id}>{title}</a>)}
          </nav>

          <div>
            <Chapter id="sheet" title="Connect your workbook">
              <p>Your Google Sheet is the source ledger. Janus reads it and uses the latest successful import to build reports in Nyx.</p>
              <ol>
                <li>In Finance, open <Link to="/finance/sheets">Sheets</Link> and select <strong>Copy reader email</strong>.</li>
                <li>In Google Sheets, open <strong>Share</strong> and give that reader <strong>Viewer</strong> access.</li>
                <li>Ask your administrator to approve the workbook for the email you use to sign in to Nyx.</li>
                <li>Paste the spreadsheet link or ID and select <strong>Connect and import</strong>. Wait for <strong>Import complete</strong> and check the transaction count.</li>
              </ol>
              <p className="guide-note">Start with the workbook. Rules are optional for your first import. You only need an AI provider key for Ask.</p>
              <details>
                <summary>Workbook format</summary>
                <p>Name the ledger tab <code>combined data</code>. Janus maps columns by heading.</p>
                <pre className="guide-code">{SHEET_HEADER}</pre>
                <p>Include at least <strong>Transaction ID</strong>, <strong>Date</strong>, <strong>Amount EUR</strong>, <strong>Type</strong>, and <strong>Include provisional totals</strong>. Use stable transaction IDs and native Sheets dates or YYYY-MM-DD. When you supply <strong>Month</strong>, use YYYY-MM.</p>
                <p>Use signed EUR amounts with positive inflows and negative outflows. Set the type to Income, Expense, Refund, or Transfer. Use <strong>YES</strong> for transactions eligible for totals and <strong>NO</strong> for explicit exclusions. Leave unknown values blank.</p>
                <p>Janus can read balances from an optional <code>snapshot</code> tab. Keep raw bank tabs as supporting evidence for the combined ledger.</p>
              </details>
            </Chapter>

            <Chapter id="overview" title="Review your cash flow">
              <ol>
                <li>Open <Link to="/finance">Dashboard</Link> and choose a period. Select a month in the cash-flow chart to see its category breakdown.</li>
                <li>Open <Link to="/finance/ledger">Ledger</Link> to filter the transactions and inspect the source amounts, adjusted values, and any applied rules.</li>
                <li>Check <strong>Data notes</strong> when shown. A gap means the import has no recorded coverage for that month. Provisional figures may change when more information becomes available.</li>
              </ol>
            </Chapter>

            <Chapter id="rules" title="Create and import rules">
              <p>Rules change how Nyx interprets imported transactions. For example, a rule can assign transactions from Example Market to Groceries. The original Sheet entries stay intact.</p>
              <ol>
                <li>In <Link to="/finance/rules">Rules</Link>, choose <strong>Add rule</strong> for a manual change. Give it a stable ID, choose a condition and action, set the scope to <strong>Janus</strong>, and start with status <strong>Review</strong>.</li>
                <li>For a UTF-8 CSV, choose <strong>Import CSV</strong>. Check the preview for new, updated, unchanged, held, and conflicting rows.</li>
                <li>Select <strong>Commit import</strong>. Activate the rules after reviewing them, then check their effect in Ledger and Dashboard. Rule changes apply to the existing import.</li>
              </ol>
              <p>Use <strong>Delete all rules</strong> to clear the whole rule set, including rules hidden by filters. You can restore the previous version from <strong>History</strong>.</p>
              <div className="guide-actions">
                <button className="secondary-button" type="button" onClick={() => showAudience('llms')}>Open the AI rule brief</button>
                <button className="secondary-button" type="button" onClick={() => downloadText('nyx-example-rules.csv', EXAMPLE_RULES)}>Download example CSV</button>
              </div>
              <details>
                <summary>Rule actions, priority, and history</summary>
                <p><strong>Set category</strong> assigns a category. <strong>Classify</strong> assigns a transaction type. <strong>Exclude</strong> removes a row from adjusted totals. <strong>Flag</strong> marks it for review while keeping it in totals. Allocate and Reverse require supporting sinking-fund evidence.</p>
                <p>Higher priority wins within each effect. Rule ID breaks ties. Rules match the source interpretation without chaining through changes made by other rules. Source exclusions and integrity checks still apply. The Allow and Include actions are reserved for reference policies.</p>
                <p>CSV rows with existing IDs update those rules. Use <strong>Export</strong> to save a copy before making substantial changes or <strong>History</strong> to restore an earlier version.</p>
              </details>
            </Chapter>

            <Chapter id="ai" title="Set up Ask">
              <p>After importing your workbook, connect one AI provider to ask questions about the ledger. Nyx uses the account’s selected provider and model for both Finance Ask and Nutrition meal analysis.</p>
              <ol>
                <li>Create a key in your provider’s console. Check API access and billing with that provider.</li>
                <li>Open <Link to="/account">Account</Link> and save the key in the matching provider card. Janus verifies and encrypts the key.</li>
                <li>Under <strong>AI profile</strong>, select the provider and model, then choose <strong>Save AI profile</strong>.</li>
                <li>Open <Link to="/finance/ask">Ask</Link> and try “What changed in my cash flow between the last two completed months?” Review the sources checked and compare the answer with the Ledger.</li>
              </ol>
              <div className="guide-provider-grid">
                {providers.map(([name, keys, docs, help]) => (
                  <div key={name}>
                    <strong>{name}</strong>
                    <a href={keys} target="_blank" rel="noreferrer">Open API keys</a>
                    <a href={docs} target="_blank" rel="noreferrer">{help}</a>
                  </div>
                ))}
              </div>
              <p>If Ask reports a provider error, check the key and selected model in Account, then check API credit and model access with the provider.</p>
              <p className="guide-note">Ask is read-only. Janus sends your question, relevant conversation history, and financial results needed to answer it to the selected provider. Enter API keys only in Account. The local demo uses synthetic data and keeps external AI calls disabled.</p>
            </Chapter>

            <Chapter id="routine" title="Troubleshoot an import">
              <p>When the workbook changes, open <Link to="/finance/sheets">Sheets</Link> and choose <strong>Import latest data</strong>. If a refresh fails, Dashboard marks the saved data as stale. Check the last import time before relying on the figures.</p>
              <p>If access is denied, verify the reader still has Viewer access and the workbook is approved for your Janus account. Then retry the import in Sheets.</p>
              <p><strong>Disconnect</strong> clears the imported data and keeps your rules. To revoke the reader’s access in Google Sheets, remove it from the sharing settings there.</p>
            </Chapter>
          </div>
        </div>
      ) : (
        <section className="guide-llm-panel" aria-label="AI rule brief">
          <div>
            <h2>Draft a rules CSV</h2>
            <p>Paste this brief into a separate AI chat. Add your preferences, any existing rules you want to revise, and a small anonymised ledger sample. Keep API keys, private Sheet links, and full statements out of the chat.</p>
            <p>Save the result as a UTF-8 CSV. Preview it in <Link to="/finance/rules">Rules</Link>, check the changes, and activate only the rules you agree with.</p>
            <div className="guide-actions">
              <button className="primary-button" type="button" onClick={copyBrief}>Copy brief</button>
              <button className="secondary-button" type="button" onClick={() => downloadText('nyx-finance-rule-brief.txt', LLM_RULE_BRIEF, 'text/plain')}>Download brief</button>
            </div>
            {notice && <p className="guide-notice" role="status">{notice}</p>}
          </div>
          <div>
            <label htmlFor="llm-rule-brief">Nyx Finance rule brief</label>
            <textarea id="llm-rule-brief" ref={brief} readOnly value={LLM_RULE_BRIEF} spellCheck={false} />
          </div>
        </section>
      )}
    </main>
  )
}
