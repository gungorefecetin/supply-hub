import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { useCartStore, selectTotalItems } from '@/store/cartStore'
import { ROLE_LABELS } from '@/lib/constants'
import { Button } from '@/components/ui/button'
import CartDrawer from '@/components/CartDrawer'
import { LogOut, ShoppingCart } from 'lucide-react'

export default function TopBar() {
  const { user, logout, isCustomer } = useAuth()
  const totalItems = useCartStore(selectTotalItems)
  const [cartOpen, setCartOpen] = useState(false)
  const navigate = useNavigate()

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
          <div className="text-right">
            <p className="text-sm font-medium">{user?.first_name} {user?.last_name}</p>
            <p className="text-xs text-muted-foreground">{ROLE_LABELS[user?.role]}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={handleLogout} title="Logout">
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
