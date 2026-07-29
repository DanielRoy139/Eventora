import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

function toastKey(userId) {
  return `eventora_msg_toast_${userId}`
}

function messagesPath(role) {
  if (role === 'business') return '/business/messages'
  if (role === 'admin') return '/admin/messages'
  return '/dashboard/messages'
}

/**
 * Polls unread chat count, updates badge via onCountChange,
 * and toasts on panel login / when new messages arrive.
 */
export default function UnreadMessagesTracker({ onCountChange }) {
  const { user } = useAuth()
  const { toastInfo } = useToast()
  const navigate = useNavigate()
  const prevUnread = useRef(null)
  const toastInfoRef = useRef(toastInfo)
  toastInfoRef.current = toastInfo

  useEffect(() => {
    if (!user?.id) {
      onCountChange?.(0)
      prevUnread.current = null
      return undefined
    }

    let cancelled = false

    const check = async () => {
      try {
        const data = await api.getConversations()
        if (cancelled) return
        const list = data.conversations || []
        const unread = list.reduce((sum, c) => sum + (Number(c.unread_count) || 0), 0)
        onCountChange?.(unread)

        const key = toastKey(user.id)
        const path = messagesPath(user.role)
        const newest = list.find((c) => (c.unread_count || 0) > 0)
        const preview = newest?.last_message
          ? `"${String(newest.last_message).slice(0, 80)}${newest.last_message.length > 80 ? '…' : ''}"`
          : 'Open Messages to reply.'

        // First load after login / panel open: toast if unread waiting
        if (prevUnread.current === null) {
          if (unread > 0 && !sessionStorage.getItem(key)) {
            toastInfoRef.current(
              unread === 1 ? 'Someone sent you a message' : `You have ${unread} new messages`,
              preview,
              {
                actionLabel: 'Open Messages',
                onAction: () => navigate(path),
                duration: 6000,
              }
            )
            sessionStorage.setItem(key, '1')
          }
          prevUnread.current = unread
          return
        }

        // Live: toast when unread count increases while using the panel
        if (unread > prevUnread.current) {
          const gained = unread - prevUnread.current
          toastInfoRef.current(
            gained === 1 ? 'Someone sent you a message' : `${gained} new messages`,
            preview,
            {
              actionLabel: 'Open Messages',
              onAction: () => navigate(path),
              duration: 5000,
            }
          )
        }
        prevUnread.current = unread
      } catch {
        if (!cancelled) onCountChange?.(0)
      }
    }

    check()
    const t = setInterval(check, 8000)
    return () => {
      cancelled = true
      clearInterval(t)
    }
  }, [user?.id, user?.role, navigate, onCountChange])

  return null
}
