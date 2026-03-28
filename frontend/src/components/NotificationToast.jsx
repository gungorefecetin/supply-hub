import { useEffect, useState } from 'react'
import { useNotificationStore } from '@/store/notificationStore'
import { ShoppingCart, Package, AlertTriangle, Info, X } from 'lucide-react'

const ICONS = {
  new_order: ShoppingCart,
  order_status: Package,
  low_stock: AlertTriangle,
  default: Info,
}

const AUTO_DISMISS_MS = 5000

export default function NotificationToast() {
  const [toasts, setToasts] = useState([])
  const lastNotification = useNotificationStore(
    (s) => s.notifications[0] ?? null
  )

  // When a new notification arrives, show it as a toast
  useEffect(() => {
    if (!lastNotification) return

    const id = lastNotification.id
    setToasts((prev) => {
      if (prev.some((t) => t.id === id)) return prev
      return [...prev, { ...lastNotification, visible: true }]
    })

    // Auto-dismiss
    const timer = setTimeout(() => {
      setToasts((prev) =>
        prev.map((t) => (t.id === id ? { ...t, visible: false } : t))
      )
      // Remove from DOM after fade-out
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, 300)
    }, AUTO_DISMISS_MS)

    return () => clearTimeout(timer)
  }, [lastNotification])

  const dismiss = (id) => {
    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, visible: false } : t))
    )
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 300)
  }

  if (toasts.length === 0) return null

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 w-80">
      {toasts.map((toast) => {
        const Icon = ICONS[toast.type] || ICONS.default
        return (
          <div
            key={toast.id}
            className={`bg-background border rounded-lg shadow-lg p-4 flex items-start gap-3 transition-all duration-300 ${
              toast.visible
                ? 'translate-x-0 opacity-100'
                : 'translate-x-full opacity-0'
            }`}
          >
            <div className="shrink-0 mt-0.5 text-primary">
              <Icon size={18} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">{toast.title}</p>
              <p className="text-xs text-muted-foreground mt-0.5 truncate">
                {toast.message}
              </p>
            </div>
            <button
              onClick={() => dismiss(toast.id)}
              className="shrink-0 text-muted-foreground hover:text-foreground transition-colors"
            >
              <X size={14} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
