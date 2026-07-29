import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { CheckCircle2, Heart, Info, X, XCircle } from 'lucide-react'

const ToastContext = createContext(null)

const VARIANTS = {
  success: {
    icon: CheckCircle2,
    wrap: 'border-velvet-sage/30 bg-white',
    accent: 'bg-velvet-sage',
    iconColor: 'text-velvet-sage',
    titleColor: 'text-velvet-charcoal',
  },
  wishlist: {
    icon: Heart,
    wrap: 'border-velvet-burgundy/25 bg-white',
    accent: 'bg-velvet-burgundy',
    iconColor: 'text-velvet-burgundy',
    titleColor: 'text-velvet-charcoal',
  },
  error: {
    icon: XCircle,
    wrap: 'border-red-200 bg-white',
    accent: 'bg-red-500',
    iconColor: 'text-red-500',
    titleColor: 'text-velvet-charcoal',
  },
  info: {
    icon: Info,
    wrap: 'border-velvet-gold/40 bg-white',
    accent: 'bg-velvet-gold',
    iconColor: 'text-velvet-gold',
    titleColor: 'text-velvet-charcoal',
  },
}

function ToastItem({ toast, onClose }) {
  const variant = VARIANTS[toast.variant] || VARIANTS.info
  const Icon = variant.icon

  return (
    <div
      role="status"
      className={`pointer-events-auto flex w-[min(100vw-2rem,22rem)] overflow-hidden rounded-2xl border shadow-velvet animate-toast-in ${variant.wrap}`}
    >
      <div className={`w-1.5 shrink-0 ${variant.accent}`} />
      <div className="flex flex-1 items-start gap-3 p-4">
        <div className={`mt-0.5 rounded-full bg-velvet-cream p-2 ${variant.iconColor}`}>
          <Icon className={`h-4 w-4 ${toast.variant === 'wishlist' ? 'fill-current' : ''}`} />
        </div>
        <div className="min-w-0 flex-1">
          <p className={`text-sm font-semibold ${variant.titleColor}`}>{toast.title}</p>
          {toast.message && <p className="mt-0.5 text-xs leading-relaxed text-gray-500">{toast.message}</p>}
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={() => {
                toast.onAction()
                onClose(toast.id)
              }}
              className="mt-2 text-xs font-semibold text-velvet-burgundy hover:underline"
            >
              {toast.actionLabel}
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => onClose(toast.id)}
          className="rounded-lg p-1 text-gray-400 transition hover:bg-velvet-cream hover:text-velvet-charcoal"
          aria-label="Dismiss"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const showToast = useCallback((opts) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    const toast = {
      id,
      title: opts.title || 'Notification',
      message: opts.message || '',
      variant: opts.variant || 'info',
      actionLabel: opts.actionLabel,
      onAction: opts.onAction,
      duration: opts.duration ?? 3500,
    }
    setToasts((prev) => [...prev.slice(-3), toast])
    if (toast.duration > 0) {
      setTimeout(() => dismiss(id), toast.duration)
    }
    return id
  }, [dismiss])

  const value = useMemo(() => ({
    showToast,
    toastSuccess: (title, message, extra = {}) => showToast({ title, message, variant: 'success', ...extra }),
    toastWishlist: (title, message, extra = {}) => showToast({ title, message, variant: 'wishlist', ...extra }),
    toastError: (title, message, extra = {}) => showToast({ title, message, variant: 'error', ...extra }),
    toastInfo: (title, message, extra = {}) => showToast({ title, message, variant: 'info', ...extra }),
    dismiss,
  }), [showToast, dismiss])

  return (
    <ToastContext.Provider value={value}>
      {children}
      {typeof document !== 'undefined' && createPortal(
        <div className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-4 sm:items-end">
          {toasts.map((t) => (
            <ToastItem key={t.id} toast={t} onClose={dismiss} />
          ))}
        </div>,
        document.body
      )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
