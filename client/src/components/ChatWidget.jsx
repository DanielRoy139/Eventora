import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  MessageCircle, X, Send, ChevronLeft, Headphones, Building2, Minus,
} from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'

const FAQ_REPLIES = [
  {
    q: 'How do I book a hall?',
    a: 'Open any venue page, pick a date and time slot, then send a booking request. The business will accept or reject it from their dashboard.',
  },
  {
    q: 'How can I message a venue?',
    a: 'Login as a customer, open a venue, and tap Message Business — or start a chat from this widget after signing in.',
  },
  {
    q: 'What cities do you cover?',
    a: 'Eventora lists halls across major Pakistan cities including Karachi, Lahore, Islamabad, and more. Browse Venues to filter by city.',
  },
  {
    q: 'Talk to support',
    a: 'Login and choose Message Admin in this chat to reach Eventora support.',
  },
]

function timeLabel(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  const sameDay = d.toDateString() === new Date().toDateString()
  if (sameDay) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

export default function ChatWidget() {
  const { user, loading: authLoading } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [minimized, setMinimized] = useState(false)
  const [view, setView] = useState('home') // home | inbox | thread | guest | venues
  const [conversations, setConversations] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [active, setActive] = useState(null)
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [busy, setBusy] = useState(false)
  const [venues, setVenues] = useState([])
  const [venueSearch, setVenueSearch] = useState('')
  const [loadingVenues, setLoadingVenues] = useState(false)
  const [guestLog, setGuestLog] = useState([
    {
      id: 'welcome',
      from: 'bot',
      body: 'Hi! I’m the Eventora assistant. Ask a quick question, or login to chat with a venue or support.',
    },
  ])
  const [unread, setUnread] = useState(0)
  const bottomRef = useRef(null)
  const panelRef = useRef(null)

  const venueMatch = location.pathname.match(/^\/venues\/(\d+)/)
  const venueId = venueMatch ? Number(venueMatch[1]) : null

  const loadConversations = useCallback(async () => {
    if (!user) return
    try {
      const data = await api.getConversations()
      const list = data.conversations || []
      setConversations(list)
      setUnread(list.reduce((sum, c) => sum + (c.unread_count || 0), 0))
    } catch {
      setConversations([])
    }
  }, [user])

  const loadThread = useCallback(async (id) => {
    if (!id || !user) return
    try {
      const data = await api.getConversation(id)
      setActive(data.conversation)
      setMessages(data.messages || [])
      setConversations((prev) =>
        prev.map((c) => (Number(c.id) === Number(id) ? { ...c, unread_count: 0 } : c))
      )
      setUnread((u) => {
        const found = conversations.find((c) => Number(c.id) === Number(id))
        return Math.max(0, u - (found?.unread_count || 0))
      })
    } catch {
      setActive(null)
      setMessages([])
    }
  }, [user, conversations])

  useEffect(() => {
    if (!user) return
    loadConversations()
    const t = setInterval(loadConversations, 10000)
    return () => clearInterval(t)
  }, [user, loadConversations])

  useEffect(() => {
    if (!open || !activeId || view !== 'thread') return
    loadThread(activeId)
    const t = setInterval(() => loadThread(activeId), 5000)
    return () => clearInterval(t)
  }, [open, activeId, view, loadThread])

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, guestLog, open, view])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const openWidget = () => {
    setOpen(true)
    setMinimized(false)
    if (!user) setView('guest')
    else if (view === 'guest') setView('home')
  }

  const openThread = (id) => {
    setActiveId(id)
    setView('thread')
    loadThread(id)
  }

  const sendMessage = async (e) => {
    e?.preventDefault()
    const body = draft.trim()
    if (!body || !activeId || sending) return
    setSending(true)
    try {
      const res = await api.sendChatMessage(activeId, body)
      setDraft('')
      setMessages(res.messages || [])
      loadConversations()
    } catch {
      /* keep draft */
    } finally {
      setSending(false)
    }
  }

  const startSupport = async () => {
    if (!user) {
      navigate('/login')
      return
    }
    setBusy(true)
    try {
      const res = await api.startSupportChat('Hello, I need help with Eventora.')
      await loadConversations()
      openThread(res.conversation.id)
    } catch {
      /* ignore */
    } finally {
      setBusy(false)
    }
  }

  const startVenueChat = async (targetVenueId, venueName) => {
    if (!user) {
      navigate('/login')
      return
    }
    if (user.role !== 'customer') return
    const id = Number(targetVenueId)
    if (!id) return
    setBusy(true)
    try {
      const res = await api.startVenueChat(
        id,
        `Hi! I’m interested in ${venueName || 'your venue'} and would like to chat with the owner.`
      )
      await loadConversations()
      openThread(res.conversation.id)
    } catch {
      /* ignore */
    } finally {
      setBusy(false)
    }
  }

  const openVenuePicker = async () => {
    // If customer is already on a venue page, message that owner directly
    if (venueId) {
      await startVenueChat(venueId)
      return
    }
    setView('venues')
    setLoadingVenues(true)
    try {
      const data = await api.getVenues()
      setVenues(data.venues || data || [])
    } catch {
      setVenues([])
    } finally {
      setLoadingVenues(false)
    }
  }

  const askFaq = (item) => {
    setGuestLog((prev) => [
      ...prev,
      { id: `q-${Date.now()}`, from: 'me', body: item.q },
      { id: `a-${Date.now()}`, from: 'bot', body: item.a },
    ])
  }

  const filteredVenues = venues.filter((v) => {
    const q = venueSearch.trim().toLowerCase()
    if (!q) return true
    return `${v.name} ${v.city || ''} ${v.business_name || ''}`.toLowerCase().includes(q)
  })

  const homeActions = (() => {
    if (!user) return []
    if (user.role === 'customer') {
      return [
        {
          key: 'venue',
          label: venueId ? 'Message this venue owner' : 'Message venue owner',
          icon: Building2,
          onClick: openVenuePicker,
        },
        {
          key: 'support',
          label: 'Message Eventora Admin',
          icon: Headphones,
          onClick: startSupport,
        },
        {
          key: 'inbox',
          label: 'Open my chats',
          icon: MessageCircle,
          onClick: () => setView('inbox'),
        },
      ]
    }
    if (user.role === 'business') {
      return [
        {
          key: 'support',
          label: 'Message Admin',
          icon: Headphones,
          onClick: startSupport,
        },
        {
          key: 'inbox',
          label: 'Open my chats',
          icon: MessageCircle,
          onClick: () => setView('inbox'),
        },
      ]
    }
    return [
      {
        key: 'inbox',
        label: 'Open inbox',
        icon: MessageCircle,
        onClick: () => setView('inbox'),
      },
    ]
  })()

  const homeTitle =
    user?.role === 'customer'
      ? 'Chat with venues & support'
      : user?.role === 'business'
        ? 'Customer & admin chats'
        : 'Admin messaging'

  // Hide on auth pages to keep login clean
  if (location.pathname === '/login' || location.pathname === '/register') return null
  if (authLoading) return null

  return (
    <div
      className={`pointer-events-none fixed right-4 z-[80] flex flex-col items-end gap-3 transition-[bottom] duration-300 sm:right-5 ${
        venueId ? 'bottom-24 sm:bottom-5' : 'bottom-5'
      }`}
    >
      {open && !minimized && (
        <div
          ref={panelRef}
          className="pointer-events-auto flex h-[min(560px,calc(100vh-7rem))] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-velvet-gold/20 bg-white shadow-[0_18px_50px_rgba(45,20,30,0.28)]"
          role="dialog"
          aria-label="Eventora chat"
        >
          {/* Header */}
          <div className="flex items-center gap-2 bg-velvet-burgundy px-3 py-3 text-white">
            {view === 'thread' || view === 'inbox' || view === 'venues' ? (
              <button
                type="button"
                className="rounded-lg p-1.5 hover:bg-white/10"
                onClick={() => setView(view === 'thread' ? 'inbox' : 'home')}
                aria-label="Back"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
                <MessageCircle className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {view === 'thread'
                  ? active?.title || active?.subject || 'Conversation'
                  : view === 'inbox'
                    ? 'Your chats'
                    : view === 'venues'
                      ? 'Choose a venue'
                      : 'Eventora Chat'}
              </p>
              <p className="truncate text-[11px] text-white/75">
                {view === 'thread'
                  ? 'Typically replies soon'
                  : user
                    ? `Signed in as ${user.name}`
                    : 'Ask us anything'}
              </p>
            </div>
            <button
              type="button"
              className="rounded-lg p-1.5 hover:bg-white/10"
              onClick={() => setMinimized(true)}
              aria-label="Minimize"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="rounded-lg p-1.5 hover:bg-white/10"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Body */}
          <div className="flex min-h-0 flex-1 flex-col bg-[#faf7f4]">
            {view === 'guest' && (
              <>
                <div className="flex-1 space-y-2 overflow-y-auto p-3">
                  {guestLog.map((m) => (
                    <div
                      key={m.id}
                      className={`flex ${m.from === 'me' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
                          m.from === 'me'
                            ? 'rounded-br-md bg-velvet-burgundy text-white'
                            : 'rounded-bl-md bg-white text-gray-800 shadow-sm'
                        }`}
                      >
                        {m.body}
                      </div>
                    </div>
                  ))}
                  <div ref={bottomRef} />
                </div>
                <div className="space-y-2 border-t border-velvet-gold/15 bg-white p-3">
                  <div className="flex flex-wrap gap-1.5">
                    {FAQ_REPLIES.map((item) => (
                      <button
                        key={item.q}
                        type="button"
                        onClick={() => askFaq(item)}
                        className="rounded-full border border-velvet-gold/30 bg-velvet-cream px-2.5 py-1 text-[11px] font-medium text-velvet-burgundy hover:bg-velvet-gold/20"
                      >
                        {item.q}
                      </button>
                    ))}
                  </div>
                  <Link
                    to="/login"
                    className="btn-primary w-full text-sm"
                    onClick={() => setOpen(false)}
                  >
                    Login to chat with a business
                  </Link>
                </div>
              </>
            )}

            {view === 'home' && user && (
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                <p className="text-sm text-gray-600">{homeTitle}</p>
                <div className="space-y-2">
                  {homeActions.map((action) => (
                    <button
                      key={action.key}
                      type="button"
                      disabled={busy}
                      onClick={action.onClick}
                      className="flex w-full items-center gap-3 rounded-xl border border-velvet-gold/20 bg-white px-3 py-3 text-left text-sm font-medium text-velvet-charcoal shadow-sm transition hover:border-velvet-burgundy/30 hover:bg-velvet-cream"
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-velvet-burgundy/10 text-velvet-burgundy">
                        <action.icon className="h-4 w-4" />
                      </span>
                      {action.label}
                    </button>
                  ))}
                </div>
                {conversations.length > 0 && (
                  <div className="pt-2">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
                      Recent
                    </p>
                    <div className="space-y-1">
                      {conversations.slice(0, 4).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => openThread(c.id)}
                          className="flex w-full items-start justify-between gap-2 rounded-lg px-2 py-2 text-left hover:bg-white"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{c.title || 'Chat'}</p>
                            <p className="truncate text-xs text-gray-500">
                              {c.last_message || 'No messages yet'}
                            </p>
                          </div>
                          {c.unread_count > 0 && (
                            <span className="rounded-full bg-velvet-burgundy px-1.5 text-[10px] font-bold text-white">
                              {c.unread_count}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {view === 'venues' && user && (
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="border-b border-velvet-gold/15 bg-white p-3">
                  <input
                    className="input-velvet !py-2 text-sm"
                    placeholder="Search halls by name or city..."
                    value={venueSearch}
                    onChange={(e) => setVenueSearch(e.target.value)}
                  />
                </div>
                <div className="flex-1 overflow-y-auto">
                  {loadingVenues && (
                    <p className="p-4 text-sm text-gray-400">Loading venues...</p>
                  )}
                  {!loadingVenues && filteredVenues.length === 0 && (
                    <p className="p-6 text-center text-sm text-gray-500">No venues found.</p>
                  )}
                  {filteredVenues.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      disabled={busy}
                      onClick={() => startVenueChat(v.id, v.name)}
                      className="flex w-full items-start gap-3 border-b border-velvet-gold/10 px-4 py-3 text-left hover:bg-white disabled:opacity-60"
                    >
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-velvet-burgundy/10 text-velvet-burgundy">
                        <Building2 className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-gray-900">
                          {v.name}
                        </span>
                        <span className="block truncate text-xs text-gray-500">
                          {[v.city, v.business_name].filter(Boolean).join(' · ') || 'Venue owner'}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {view === 'inbox' && user && (
              <div className="flex-1 overflow-y-auto">
                {conversations.length === 0 && (
                  <p className="p-6 text-center text-sm text-gray-500">No conversations yet.</p>
                )}
                {conversations.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => openThread(c.id)}
                    className="flex w-full items-start justify-between gap-2 border-b border-velvet-gold/10 px-4 py-3 text-left hover:bg-white"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{c.title || 'Chat'}</p>
                      <p className="truncate text-xs text-gray-500">
                        {c.last_message || 'No messages yet'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-gray-400">{timeLabel(c.last_message_at)}</p>
                      {c.unread_count > 0 && (
                        <span className="mt-1 inline-block rounded-full bg-velvet-burgundy px-1.5 text-[10px] font-bold text-white">
                          {c.unread_count}
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {view === 'thread' && user && (
              <>
                <div className="flex-1 space-y-2 overflow-y-auto p-3">
                  {messages.length === 0 && (
                    <p className="py-8 text-center text-sm text-gray-500">
                      Say hello to start the conversation.
                    </p>
                  )}
                  {messages.map((m) => {
                    const mine = Number(m.sender_id) === Number(user.id)
                    return (
                      <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm shadow-sm ${
                            mine
                              ? 'rounded-br-md bg-velvet-burgundy text-white'
                              : 'rounded-bl-md bg-white text-gray-800'
                          }`}
                        >
                          {!mine && (
                            <p className="mb-0.5 text-[10px] font-medium opacity-70">
                              {m.sender_name}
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
                <form
                  onSubmit={sendMessage}
                  className="flex gap-2 border-t border-velvet-gold/15 bg-white p-2.5"
                >
                  <input
                    className="input-velvet flex-1 !py-2.5 text-sm"
                    placeholder="Type a message..."
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    maxLength={2000}
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-velvet-burgundy text-white disabled:opacity-50"
                    aria-label="Send"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* FAB */}
      <button
        type="button"
        onClick={() => {
          if (open && minimized) {
            setMinimized(false)
            return
          }
          if (open) {
            setOpen(false)
            return
          }
          openWidget()
        }}
        className="pointer-events-auto relative flex h-14 w-14 items-center justify-center rounded-full bg-velvet-burgundy text-white shadow-[0_10px_30px_rgba(90,20,40,0.45)] transition hover:scale-105 hover:bg-velvet-burgundy-dark active:scale-95"
        aria-label={open ? 'Close chat' : 'Open chat'}
      >
        {open && !minimized ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
        {!open && unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-velvet-gold px-1 text-[10px] font-bold text-velvet-charcoal">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
    </div>
  )
}
