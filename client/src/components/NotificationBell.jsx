import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, Check, MessageCircle } from 'lucide-react'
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
  return `${days}d ago`
}

export default function NotificationBell() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(false)
  const panelRef = useRef(null)

  const unreadItems = notifications.filter((n) => !n.read)
  const unread = unreadItems.length
  const preview = unreadItems.slice(0, 8)

  const load = () => {
    if (!user) return
    setLoading(true)
    api.getNotifications()
      .then((d) => setNotifications(d.notifications || []))
      .catch(() => setNotifications([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    if (!user) return undefined
    const timer = setInterval(load, 20000)
    return () => clearInterval(timer)
  }, [user])

  useEffect(() => {
    if (!open) return undefined
    load()
    const onClick = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const markRead = async (id) => {
    try {
      await api.markNotificationRead(id)
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
    } catch {
      /* ignore */
    }
  }

  const openNotification = async (n) => {
    await markRead(n.id)
    const href = notificationHref(n, user?.role)
    if (href) {
      setOpen(false)
      navigate(href)
    }
  }

  if (!user) return null

  const allHref =
    user.role === 'business'
      ? '/business/notifications'
      : user.role === 'admin'
        ? '/admin/notifications'
        : '/dashboard/notifications'

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-11 w-11 items-center justify-center rounded-xl text-velvet-charcoal transition-colors hover:bg-velvet-burgundy/5 hover:text-velvet-burgundy"
        title="Notifications"
        aria-label="Notifications"
        aria-expanded={open}
      >
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-velvet-burgundy px-1 text-[10px] font-semibold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed left-3 right-3 top-16 z-50 overflow-hidden rounded-2xl border border-velvet-gold/25 bg-white shadow-velvet animate-toast-in sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-[min(100vw-1.5rem,22rem)]">
          <div className="flex items-center justify-between border-b border-velvet-gold/15 px-4 py-3">
            <div>
              <p className="font-display text-sm font-semibold text-velvet-charcoal">Notifications</p>
              <p className="text-[11px] text-gray-400">
                {unread > 0 ? `${unread} unread` : 'You are all caught up'}
              </p>
            </div>
            <Bell className="h-4 w-4 text-velvet-burgundy/50" />
          </div>

          <div className="max-h-80 overflow-y-auto">
            {loading && (
              <p className="px-4 py-6 text-center text-sm text-gray-400">Loading...</p>
            )}
            {!loading && preview.length === 0 && (
              <p className="px-4 py-8 text-center text-sm text-gray-500">No unread notifications.</p>
            )}
            {!loading &&
              preview.map((n) => {
                const isMessage = isMessageNotification(n)
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => openNotification(n)}
                    className="flex w-full gap-3 border-b border-velvet-gold/10 bg-velvet-burgundy/[0.03] px-4 py-3 text-left transition-colors hover:bg-velvet-cream"
                  >
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-velvet-burgundy" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-velvet-charcoal">
                          {n.title}
                        </p>
                        <span className="shrink-0 text-[10px] text-gray-400">{timeAgo(n.created_at)}</span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-xs text-gray-500">{n.message}</p>
                      <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-velvet-burgundy">
                        {isMessage ? (
                          <>
                            <MessageCircle className="h-3 w-3" /> Open inbox
                          </>
                        ) : (
                          <>
                            <Check className="h-3 w-3" /> Mark as read
                          </>
                        )}
                      </span>
                    </div>
                  </button>
                )
              })}
          </div>

          <div className="border-t border-velvet-gold/15 bg-velvet-cream/60 p-2">
            <Link
              to={allHref}
              onClick={() => setOpen(false)}
              className="flex w-full items-center justify-center rounded-xl bg-velvet-burgundy px-3 py-2.5 text-sm font-medium text-white transition hover:bg-velvet-burgundy-dark"
            >
              See all notifications
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
