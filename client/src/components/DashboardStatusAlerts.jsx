import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CheckCircle2, XCircle, Bell, X } from 'lucide-react'
import { api } from '../services/api'
import { useToast } from '../context/ToastContext'
import { useAuth } from '../context/AuthContext'
import { notificationHref } from '../utils/notifications'

function sessionKey(userId) {
  return `eventora_alerted_${userId}`
}

function getAlertedIds(userId) {
  try {
    return JSON.parse(sessionStorage.getItem(sessionKey(userId)) || '[]')
  } catch {
    return []
  }
}

function markAlerted(userId, ids) {
  const prev = getAlertedIds(userId)
  sessionStorage.setItem(sessionKey(userId), JSON.stringify([...new Set([...prev, ...ids])]))
}

/**
 * Shows dashboard banner + toast for unread approval/status alerts
 * (business verification, booking accepted/rejected, new booking requests).
 */
export default function DashboardStatusAlerts({ role = 'customer' }) {
  const { user } = useAuth()
  const { toastSuccess, toastError, toastInfo } = useToast()
  const navigate = useNavigate()
  const [alerts, setAlerts] = useState([])

  useEffect(() => {
    if (!user?.id) return

    api.getNotifications()
      .then((d) => {
        const unread = (d.notifications || []).filter((n) => !n.read)
        const important = unread.filter((n) => {
          const t = `${n.title || ''} ${n.message || ''} ${n.type || ''}`.toLowerCase()
          if (role === 'business') {
            return (
              t.includes('verification') ||
              t.includes('business request') ||
              t.includes('approved') ||
              t.includes('accepted') ||
              t.includes('declined') ||
              t.includes('new booking') ||
              n.type === 'verification' ||
              n.type === 'booking'
            )
          }
          // customer
          return (
            t.includes('booking') ||
            t.includes('accepted') ||
            t.includes('declined') ||
            t.includes('rejected') ||
            t.includes('visit') ||
            t.includes('contacted') ||
            n.type === 'booking'
          )
        })

        const already = getAlertedIds(user.id)
        const fresh = important.filter((n) => !already.includes(n.id))
        setAlerts(important.slice(0, 3))

        if (fresh.length) {
          // Toast the newest unread important alerts (max 2)
          fresh.slice(0, 2).forEach((n) => {
            const text = `${n.title || ''} ${n.message || ''}`.toLowerCase()
            const isGood = text.includes('accept') || text.includes('approv') || text.includes('congrat')
            const isBad = text.includes('declin') || text.includes('reject') || text.includes('not approved')
            if (isGood) toastSuccess(n.title, n.message)
            else if (isBad) toastError(n.title, n.message)
            else toastInfo(n.title, n.message)
          })
          markAlerted(user.id, fresh.map((n) => n.id))
        }
      })
      .catch(() => {})
  }, [user?.id, role])

  const dismiss = async (id) => {
    try {
      await api.markNotificationRead(id)
    } catch {
      /* ignore */
    }
    setAlerts((prev) => prev.filter((a) => a.id !== id))
  }

  const dismissAll = async () => {
    await Promise.all(alerts.map((a) => api.markNotificationRead(a.id).catch(() => {})))
    setAlerts([])
  }

  if (!alerts.length) return null

  return (
    <div className="space-y-3">
      {alerts.map((n) => {
        const text = `${n.title || ''} ${n.message || ''}`.toLowerCase()
        const isGood = text.includes('accept') || text.includes('approv') || text.includes('congrat')
        const isBad = text.includes('declin') || text.includes('reject') || text.includes('not approved')
        const Icon = isGood ? CheckCircle2 : isBad ? XCircle : Bell
        const wrap = isGood
          ? 'border-velvet-sage/30 bg-velvet-sage/10'
          : isBad
            ? 'border-red-200 bg-red-50'
            : 'border-velvet-gold/30 bg-velvet-gold/10'

        const href = notificationHref(n, user?.role || role)
        return (
          <div
            key={n.id}
            role="button"
            tabIndex={0}
            onClick={async () => {
              await dismiss(n.id)
              if (href) navigate(href)
            }}
            onKeyDown={async (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                await dismiss(n.id)
                if (href) navigate(href)
              }
            }}
            className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 ${wrap}`}
          >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${isGood ? 'text-velvet-sage' : isBad ? 'text-red-600' : 'text-velvet-burgundy'}`} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-velvet-charcoal">{n.title}</p>
              <p className="mt-0.5 text-sm text-gray-600">{n.message}</p>
              <div className="mt-2 flex flex-wrap gap-3 text-xs font-medium">
                {href && (
                  <span className="text-velvet-burgundy">
                    {role === 'business' && href.includes('/bookings')
                      ? 'View Booking Requests'
                      : role === 'customer' && href.includes('/bookings')
                        ? 'View My Bookings'
                        : 'Open'}
                  </span>
                )}
                <Link
                  to={
                    user.role === 'business'
                      ? '/business/notifications'
                      : user.role === 'admin'
                        ? '/admin/notifications'
                        : '/notifications'
                  }
                  onClick={(e) => e.stopPropagation()}
                  className="text-gray-500 hover:underline"
                >
                  All notifications
                </Link>
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                dismiss(n.id)
              }}
              className="rounded-lg p-1 text-gray-400 hover:bg-white/70 hover:text-velvet-charcoal"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )
      })}
      {alerts.length > 1 && (
        <button type="button" onClick={dismissAll} className="text-xs font-medium text-gray-500 hover:text-velvet-burgundy">
          Dismiss all alerts
        </button>
      )}
    </div>
  )
}
