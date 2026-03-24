import { NavLink } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import {
  LayoutDashboard, Package, Users, ShoppingCart, KanbanSquare, UserCircle, Store,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const navByRole = {
  admin: [
    { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/admin/products', label: 'Products', icon: Package },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  ],
  sales_rep: [
    { to: '/sales/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/sales/pipeline', label: 'Pipeline', icon: KanbanSquare },
    { to: '/sales/customers', label: 'Customers', icon: UserCircle },
  ],
  customer: [
    { to: '/customer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/customer/catalog', label: 'Catalog', icon: Store },
    { to: '/customer/orders', label: 'My Orders', icon: ShoppingCart },
  ],
}

export default function Sidebar() {
  const { user } = useAuth()
  const links = navByRole[user?.role] || []

  return (
    <aside className="w-64 bg-primary text-primary-foreground min-h-screen flex flex-col shrink-0">
      <div className="p-6 border-b border-primary-foreground/10">
        <h1 className="text-xl font-bold tracking-tight">SupplyHub</h1>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary-foreground/15 text-primary-foreground'
                  : 'text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground'
              )
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
