import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Bell, Check, MessageCircle } from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { isMessageNotification, notificationHref } from '../utils/notifications'

function timeAgo(dateStr) {
  if (!dateStr) return ''
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Date(dateStr).toLocaleDateString()
}

export default function SiteNotifications() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = () => {
    setLoading(true)
    setError('')
    api.getNotifications()
      .then((d) => setNotifications(d.notifications || []))
      .catch((err) => {
        setNotifications([])
        setError(err.message || 'Please login to view notifications.')
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    if (!user) {
      setLoading(false)
      setError('Please login to view notifications.')
      return
    }
    load()
  }, [user])

  const markRead = async (id) => {
    await api.markNotificationRead(id)
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
  }

  const openNotification = async (n) => {
    if (!n.read) await markRead(n.id).catch(() => {})
    const href = notificationHref(n, user?.role)
    if (href) navigate(href)
  }

  const markAllRead = async () => {
    const unread = notifications.filter((n) => !n.read)
    await Promise.all(unread.map((n) => api.markNotificationRead(n.id).catch(() => {})))
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center lg:px-8">
        <Bell className="mx-auto h-10 w-10 text-velvet-burgundy/40" />
        <h1 className="mt-4 font-display text-2xl font-semibold">Notifications</h1>
        <p className="mt-2 text-gray-500">Login to see your booking alerts and updates.</p>
        <button type="button" onClick={() => navigate('/login')} className="btn-primary mt-6 text-sm">
          Login
        </button>
      </div>
    )
  }

  const unread = notifications.filter((n) => !n.read).length

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-velvet-burgundy">
            <ArrowLeft className="h-4 w-4" /> Back to site
          </Link>
          <h1 className="mt-2 font-display text-3xl font-semibold text-velvet-charcoal">Notifications</h1>
          <p className="mt-1 text-sm text-gray-500">
            {unread > 0 ? `${unread} unread update${unread === 1 ? '' : 's'}` : 'All caught up'}
          </p>
        </div>
        <div className="flex gap-2">
          {unread > 0 && (
            <button type="button" onClick={markAllRead} className="btn-ghost text-sm">
              Mark all read
            </button>
          )}
          <button type="button" onClick={load} className="btn-secondary text-sm">
            Refresh
          </button>
        </div>
      </div>

      {error && <div className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</div>}

      <div className="card-velvet overflow-hidden">
        {loading && <p className="p-8 text-center text-gray-400">Loading notifications...</p>}

        {!loading && notifications.length === 0 && (
          <div className="p-12 text-center">
            <Bell className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-gray-500">No notifications yet.</p>
            <p className="mt-1 text-sm text-gray-400">Booking updates will appear here.</p>
          </div>
        )}

        <div className="divide-y divide-velvet-gold/15">
          {notifications.map((n) => {
            const isMessage = isMessageNotification(n)
            return (
              <div
                key={n.id}
                role={isMessage ? 'button' : undefined}
                tabIndex={isMessage ? 0 : undefined}
                onClick={isMessage ? () => openNotification(n) : undefined}
                onKeyDown={isMessage ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    openNotification(n)
                  }
                } : undefined}
                className={`flex gap-4 p-5 transition-colors ${n.read ? 'bg-white' : 'bg-velvet-burgundy/[0.03]'} ${isMessage ? 'cursor-pointer hover:bg-velvet-cream' : ''}`}
              >
                <span className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${n.read ? 'bg-gray-300' : 'bg-velvet-burgundy'}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className={`text-base ${n.read ? 'font-medium text-gray-700' : 'font-semibold text-velvet-charcoal'}`}>
                      {n.title}
                    </p>
                    <span className="text-xs text-gray-400">{timeAgo(n.created_at)}</span>
                  </div>
                  <p className="mt-1 text-sm text-gray-600">{n.message}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    {isMessage && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-velvet-burgundy">
                        <MessageCircle className="h-3.5 w-3.5" /> Open inbox
                      </span>
                    )}
                    {!n.read && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          markRead(n.id)
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-velvet-burgundy hover:underline"
                      >
                        <Check className="h-3.5 w-3.5" /> Mark as read
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
