import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, Check, CheckCheck, MessageCircle } from 'lucide-react'
import { api } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import { useAuth } from '../../context/AuthContext'
import { isMessageNotification, notificationHref } from '../../utils/notifications'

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

export default function NotificationsPage({ title = 'Notifications', subtitle = 'Updates from Eventora' }) {
  const { toastSuccess, toastError } = useToast()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [markingAll, setMarkingAll] = useState(false)

  const load = () => {
    setLoading(true)
    api.getNotifications()
      .then((d) => setNotifications(d.notifications || []))
      .catch(() => setNotifications([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  )

  const filtered = useMemo(() => {
    if (filter === 'unread') return notifications.filter((n) => !n.read)
    if (filter === 'read') return notifications.filter((n) => n.read)
    return notifications
  }, [notifications, filter])

  const markRead = async (id) => {
    try {
      await api.markNotificationRead(id)
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
    } catch (err) {
      toastError('Failed', err.message || 'Could not mark as read')
    }
  }

  const openNotification = async (n) => {
    if (!n.read) await markRead(n.id)
    const href = notificationHref(n, user?.role)
    if (href) navigate(href)
  }

  const markAllRead = async () => {
    if (!unreadCount) return
    setMarkingAll(true)
    try {
      const res = await api.markAllNotificationsRead()
      setNotifications(res.notifications || notifications.map((n) => ({ ...n, read: true })))
      toastSuccess('All caught up', 'All notifications marked as read.')
    } catch (err) {
      toastError('Failed', err.message || 'Could not mark all as read')
    } finally {
      setMarkingAll(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold">{title}</h2>
          <p className="text-sm text-gray-500">
            {subtitle} · all notifications are listed here
            {unreadCount > 0 ? ` · ${unreadCount} unread` : ' · All caught up'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={load} className="btn-ghost text-sm">Refresh</button>
          <button
            type="button"
            onClick={markAllRead}
            disabled={!unreadCount || markingAll}
            className="btn-primary text-sm disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCheck className="h-4 w-4" />
            {markingAll ? 'Updating...' : 'Mark all as read'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: 'All' },
          { id: 'unread', label: 'Unread' },
          { id: 'read', label: 'Read' },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              filter === f.id
                ? 'bg-velvet-burgundy text-white'
                : 'bg-velvet-cream text-gray-600 hover:bg-velvet-burgundy/10'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="card-velvet overflow-hidden">
        {loading && <p className="p-8 text-center text-gray-400">Loading notifications...</p>}

        {!loading && filtered.length === 0 && (
          <div className="p-12 text-center">
            <Bell className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-gray-500">
              {filter === 'unread' ? 'No unread notifications.' : 'No notifications yet.'}
            </p>
          </div>
        )}

        <div className="divide-y divide-velvet-gold/15">
          {filtered.map((n) => {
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
                  {n.type && (
                    <span className="mt-2 inline-block rounded-full bg-velvet-cream px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-gray-500">
                      {n.type}
                    </span>
                  )}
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
