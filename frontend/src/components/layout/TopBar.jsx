import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import useWebSocket from '@/hooks/useWebSocket'
import { useCartStore, selectTotalItems } from '@/store/cartStore'
import {
  useNotificationStore,
  selectUnreadCount,
} from '@/store/notificationStore'
import { ROLE_LABELS } from '@/lib/constants'
import { Button } from '@/components/ui/button'
import CartDrawer from '@/components/CartDrawer'
import { LogOut, ShoppingCart, Bell } from 'lucide-react'

export default function TopBar() {
  const { user, logout, isCustomer } = useAuth()
  const totalItems = useCartStore(selectTotalItems)
  const [cartOpen, setCartOpen] = useState(false)
  const [bellOpen, setBellOpen] = useState(false)
  const bellRef = useRef(null)
  const navigate = useNavigate()

  const notifications = useNotificationStore((s) => s.notifications)
  const unreadCount = useNotificationStore(selectUnreadCount)
  const addNotification = useNotificationStore((s) => s.addNotification)
  const markAllRead = useNotificationStore((s) => s.markAllRead)

  // Subscribe to notifications WebSocket
  const { lastMessage } = useWebSocket('/ws/notifications/')

  useEffect(() => {
    if (!lastMessage) return
    addNotification({
      type: lastMessage.type,
      title: lastMessage.title || 'Notification',
      message: lastMessage.message || '',
      data: lastMessage,
    })
  }, [lastMessage, addNotification])

  // Close bell dropdown on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setBellOpen(false)
      }
    }
    if (bellOpen) document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [bellOpen])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <>
      <header className="h-16 border-b bg-background flex items-center justify-between px-6 shrink-0">
        <div />
        <div className="flex items-center gap-4">
          {isCustomer && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCartOpen(true)}
              className="relative"
              title="Cart"
            >
              <ShoppingCart size={18} />
              {totalItems > 0 && (
                <span className="absolute -top-1 -right-1 h-5 min-w-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center px-1">
                  {totalItems}
                </span>
              )}
            </Button>
          )}

          {/* Notification bell */}
          <div className="relative" ref={bellRef}>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setBellOpen((v) => !v)}
              className="relative"
              title="Notifications"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-5 min-w-5 rounded-full bg-destructive text-destructive-foreground text-xs flex items-center justify-center px-1">
                  {unreadCount}
                </span>
              )}
            </Button>

            {bellOpen && (
              <div className="absolute right-0 top-full mt-2 w-80 bg-background border rounded-lg shadow-lg z-50">
                <div className="flex items-center justify-between px-4 py-3 border-b">
                  <p className="text-sm font-medium">Notifications</p>
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllRead}
                      className="text-xs text-primary hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-72 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-6">
                      No notifications
                    </p>
                  ) : (
                    notifications.slice(0, 20).map((n) => (
                      <div
                        key={n.id}
                        className={`px-4 py-3 border-b last:border-0 text-sm ${
                          n.read ? 'opacity-60' : ''
                        }`}
                      >
                        <p className="font-medium">{n.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {n.message}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="text-right">
            <p className="text-sm font-medium">
              {user?.first_name} {user?.last_name}
            </p>
            <p className="text-xs text-muted-foreground">
              {ROLE_LABELS[user?.role]}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleLogout}
            title="Logout"
          >
            <LogOut size={18} />
          </Button>
        </div>
      </header>

      {isCustomer && (
        <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
      )}
    </>
  )
}
