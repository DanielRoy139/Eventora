import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { MessageCircle, Send, Plus, Headphones } from 'lucide-react'
import { api } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

function timeLabel(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  const now = new Date()
  const sameDay = d.toDateString() === now.toDateString()
  if (sameDay) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

export default function MessagesPage({
  title = 'Messages',
  subtitle = 'Chat with venues, customers, and support',
}) {
  const { user } = useAuth()
  const { toastSuccess, toastError, toastInfo } = useToast()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const openId = searchParams.get('c')

  const [conversations, setConversations] = useState([])
  const [activeId, setActiveId] = useState(openId ? Number(openId) : null)
  const [messages, setMessages] = useState([])
  const [active, setActive] = useState(null)
  const [draft, setDraft] = useState('')
  const [loadingList, setLoadingList] = useState(true)
  const [loadingThread, setLoadingThread] = useState(false)
  const [sending, setSending] = useState(false)
  const [startingSupport, setStartingSupport] = useState(false)
  const [showNewAdmin, setShowNewAdmin] = useState(false)
  const [contacts, setContacts] = useState({ customers: [], businesses: [] })
  const [contactSearch, setContactSearch] = useState('')
  const bottomRef = useRef(null)

  const loadConversations = useCallback(async () => {
    try {
      const data = await api.getConversations()
      setConversations(data.conversations || [])
    } catch {
      setConversations([])
    } finally {
      setLoadingList(false)
    }
  }, [])

  const loadThread = useCallback(async (id) => {
    if (!id) return
    setLoadingThread(true)
    try {
      const data = await api.getConversation(id)
      setActive(data.conversation)
      setMessages(data.messages || [])
      setConversations((prev) =>
        prev.map((c) => (Number(c.id) === Number(id) ? { ...c, unread_count: 0 } : c))
      )
    } catch (err) {
      toastError('Chat unavailable', err.message || 'Could not open conversation')
      setActive(null)
      setMessages([])
    } finally {
      setLoadingThread(false)
    }
  }, [toastError])

  useEffect(() => {
    loadConversations()
    const t = setInterval(loadConversations, 8000)
    return () => clearInterval(t)
  }, [loadConversations])

  useEffect(() => {
    if (openId) setActiveId(Number(openId))
  }, [openId])

  useEffect(() => {
    if (activeId) loadThread(activeId)
  }, [activeId, loadThread])

  useEffect(() => {
    if (!activeId) return
    const t = setInterval(() => loadThread(activeId), 5000)
    return () => clearInterval(t)
  }, [activeId, loadThread])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const selectConversation = (id) => {
    setActiveId(id)
    setSearchParams(id ? { c: String(id) } : {})
  }

  const send = async (e) => {
    e.preventDefault()
    const body = draft.trim()
    if (!body || !activeId || sending) return
    setSending(true)
    try {
      const res = await api.sendChatMessage(activeId, body)
      setDraft('')
      setMessages(res.messages || [])
      loadConversations()
    } catch (err) {
      toastError('Send failed', err.message || 'Could not send message')
    } finally {
      setSending(false)
    }
  }

  const startSupport = async () => {
    setStartingSupport(true)
    try {
      const res = await api.startSupportChat('Hello, I need help with Eventora.')
      toastSuccess('Support chat ready', 'You can message the admin team now.')
      await loadConversations()
      selectConversation(res.conversation.id)
    } catch (err) {
      toastError('Could not start chat', err.message)
    } finally {
      setStartingSupport(false)
    }
  }

  const openAdminComposer = async () => {
    setShowNewAdmin(true)
    try {
      const data = await api.getChatContacts()
      setContacts(data)
    } catch {
      setContacts({ customers: [], businesses: [] })
    }
  }

  const startAdminChat = async (target) => {
    try {
      const res = await api.startAdminChat(
        target.id,
        target.role,
        `Hello ${target.name}, this is Eventora admin.`
      )
      setShowNewAdmin(false)
      toastSuccess('Chat started', `Conversation with ${target.name}`)
      await loadConversations()
      selectConversation(res.conversation.id)
    } catch (err) {
      toastError('Could not start chat', err.message)
    }
  }

  const filteredContacts = useMemo(() => {
    const q = contactSearch.trim().toLowerCase()
    const all = [
      ...(contacts.customers || []),
      ...(contacts.businesses || []),
    ]
    if (!q) return all
    return all.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(q))
  }, [contacts, contactSearch])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold">{title}</h2>
          <p className="text-sm text-gray-500">{subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(user?.role === 'customer' || user?.role === 'business') && (
            <button
              type="button"
              onClick={startSupport}
              disabled={startingSupport}
              className="btn-secondary text-sm"
            >
              <Headphones className="h-4 w-4" />
              {startingSupport ? 'Opening...' : 'Message Admin'}
            </button>
          )}
          {user?.role === 'admin' && (
            <button type="button" onClick={openAdminComposer} className="btn-primary text-sm">
              <Plus className="h-4 w-4" /> New Chat
            </button>
          )}
        </div>
      </div>

      {showNewAdmin && (
        <div className="card-velvet p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="font-medium">Start chat with a user</p>
            <button
              type="button"
              className="text-sm text-gray-500 hover:text-velvet-burgundy"
              onClick={() => setShowNewAdmin(false)}
            >
              Close
            </button>
          </div>
          <input
            className="input-velvet mb-3"
            placeholder="Search customers or businesses..."
            value={contactSearch}
            onChange={(e) => setContactSearch(e.target.value)}
          />
          <div className="max-h-48 space-y-1 overflow-y-auto">
            {filteredContacts.length === 0 && (
              <p className="py-4 text-center text-sm text-gray-500">No contacts found.</p>
            )}
            {filteredContacts.map((u) => (
              <button
                key={`${u.role}-${u.id}`}
                type="button"
                onClick={() => startAdminChat(u)}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-velvet-cream"
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium">{u.name}</span>
                  <span className="block truncate text-xs text-gray-500">{u.email}</span>
                </span>
                <span className="rounded-full bg-velvet-burgundy/10 px-2 py-0.5 text-xs capitalize text-velvet-burgundy">
                  {u.role}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="card-velvet grid min-h-[70dvh] overflow-hidden md:min-h-[520px] md:grid-cols-[280px_1fr]">
        <aside className={`border-b border-velvet-gold/15 md:border-b-0 md:border-r ${activeId ? 'hidden md:block' : 'block'}`}>
          <div className="border-b border-velvet-gold/15 px-4 py-3 text-sm font-medium text-gray-600">
            Inbox
          </div>
          <div className="max-h-[60dvh] overflow-y-auto md:max-h-[480px]">
            {loadingList && <p className="p-4 text-sm text-gray-400">Loading chats...</p>}
            {!loadingList && conversations.length === 0 && (
              <div className="p-6 text-center">
                <MessageCircle className="mx-auto h-8 w-8 text-velvet-burgundy/40" />
                <p className="mt-2 text-sm text-gray-500">No conversations yet.</p>
                {user?.role === 'customer' && (
                  <button
                    type="button"
                    className="mt-3 text-sm text-velvet-burgundy hover:underline"
                    onClick={() => {
                      toastInfo('Tip', 'Open a venue page and tap Message Business to start chatting.')
                      navigate('/venues')
                    }}
                  >
                    Browse venues to chat
                  </button>
                )}
              </div>
            )}
            {conversations.map((c) => {
              const selected = Number(c.id) === Number(activeId)
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => selectConversation(c.id)}
                  className={`block w-full border-b border-velvet-gold/10 px-4 py-3 text-left transition ${
                    selected ? 'bg-velvet-burgundy/5' : 'hover:bg-velvet-cream/80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-gray-900">
                      {c.title || c.subject || 'Chat'}
                    </p>
                    {c.unread_count > 0 && (
                      <span className="rounded-full bg-velvet-burgundy px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {c.unread_count}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-gray-500">
                    {c.last_message || 'No messages yet'}
                  </p>
                  <p className="mt-1 text-[10px] text-gray-400">{timeLabel(c.last_message_at)}</p>
                </button>
              )
            })}
          </div>
        </aside>

        <section className={`flex min-h-[60dvh] flex-col md:min-h-[320px] ${activeId ? 'flex' : 'hidden md:flex'}`}>
          {!activeId && (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-gray-500">
              <MessageCircle className="h-10 w-10 text-velvet-burgundy/30" />
              <p className="mt-3 text-sm">Select a conversation to start chatting.</p>
            </div>
          )}

          {activeId && (
            <>
              <div className="border-b border-velvet-gold/15 px-4 py-3">
                <button
                  type="button"
                  onClick={() => {
                    setActiveId(null)
                    setSearchParams({})
                  }}
                  className="mb-2 text-sm font-medium text-velvet-burgundy md:hidden"
                >
                  ← Back to inbox
                </button>
                <p className="font-semibold">{active?.title || active?.subject || 'Conversation'}</p>
                <p className="text-xs text-gray-500">
                  {active?.type?.replace(/_/g, ' · ') || 'Direct message'}
                </p>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto bg-velvet-cream/30 p-4">
                {loadingThread && <p className="text-sm text-gray-400">Loading messages...</p>}
                {!loadingThread && messages.length === 0 && (
                  <p className="text-center text-sm text-gray-500">Say hello to start the conversation.</p>
                )}
                {messages.map((m) => {
                  const mine = Number(m.sender_id) === Number(user?.id)
                  return (
                    <div
                      key={m.id}
                      className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm shadow-sm sm:max-w-[80%] ${
                          mine
                            ? 'rounded-br-md bg-velvet-burgundy text-white'
                            : 'rounded-bl-md bg-white text-gray-800'
                        }`}
                      >
                        {!mine && (
                          <p className="mb-0.5 text-[10px] font-medium opacity-70">
                            {m.sender_name}
                            {m.sender_role ? ` · ${m.sender_role}` : ''}
                          </p>
                        )}
                        <p className="whitespace-pre-wrap break-words">{m.body}</p>
                        <p className={`mt-1 text-[10px] ${mine ? 'text-white/70' : 'text-gray-400'}`}>
                          {timeLabel(m.created_at)}
                        </p>
                      </div>
                    </div>
                  )
                })}
                <div ref={bottomRef} />
              </div>

              <form onSubmit={send} className="flex gap-2 border-t border-velvet-gold/15 p-3">
                <input
                  className="input-velvet min-w-0 flex-1"
                  placeholder="Type your message..."
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={2000}
                />
                <button type="submit" disabled={sending || !draft.trim()} className="btn-primary shrink-0 px-3 sm:px-4">
                  <Send className="h-4 w-4" />
                  <span className="hidden sm:inline">{sending ? '...' : 'Send'}</span>
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
