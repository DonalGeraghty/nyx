import { useStoredState, useTabSession } from '../context/TabSessionContext.jsx'
import { financeChat } from '../services/finance.js'

const EMPTY_CHAT = { messages: [], input: '', busy: false, error: '', errorCode: '', meta: null, blockedQuestion: null }

export function useAskConversation(refreshVersion) {
  const session = useTabSession()
  const [chat, setChat] = useStoredState(session, 'ask', EMPTY_CHAT)
  const setInput = (input) => setChat((current) => ({ ...current, input }))
  const newConversation = () => {
    session.requests.ask?.abort()
    session.requests.ask = null
    setChat({ ...EMPTY_CHAT })
    session.positions.delete('ask')
  }
  const send = async (question, consumeInput) => {
    const current = session.get('ask', EMPTY_CHAT)
    if (!question || current.busy) return
    const controller = new AbortController()
    session.requests.ask = controller
    const previous = current.blockedQuestion ? current.messages.slice(0, -1) : current.messages
    const messages = [...previous, { role: 'user', content: question }]
    setChat({ ...current, messages, input: consumeInput ? '' : current.input, busy: true, error: '', errorCode: '', blockedQuestion: null })
    try {
      const history = previous.map(({ role, content }) => ({ role, content }))
      const result = await financeChat(question, history, controller.signal)
      if (!controller.signal.aborted && session.requests.ask === controller) {
        setChat((state) => ({ ...state, messages: [...messages, { role: 'assistant', content: result.answer, meta: result.meta }], meta: result.meta }))
      }
    } catch (error) {
      if (!controller.signal.aborted && session.requests.ask === controller) {
        setChat((state) => ({
          ...state,
          error: error.message || 'Could not get an answer',
          errorCode: error.code || '',
          blockedQuestion: error.code === 'sync_required' ? { question, refreshVersion } : null,
        }))
      }
    } finally {
      if (session.requests.ask === controller) {
        session.requests.ask = null
        setChat((state) => ({ ...state, busy: false }))
      }
    }
  }
  const ask = (event) => {
    event.preventDefault()
    return send(session.get('ask', EMPTY_CHAT).input.trim(), true)
  }
  const retryQuestion = () => send(session.get('ask', EMPTY_CHAT).blockedQuestion?.question, false)
  return { ...chat, setInput, ask, newConversation, retryQuestion }
}
