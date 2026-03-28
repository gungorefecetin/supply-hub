import { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { useAuth } from '@/hooks/useAuth'
import { ROLE_DASHBOARDS } from '@/lib/constants'

import ProtectedRoute from '@/components/ProtectedRoute'
import AppLayout from '@/components/layout/AppLayout'
import LoginPage from '@/pages/auth/LoginPage'
import RegisterPage from '@/pages/auth/RegisterPage'
import AdminDashboard from '@/pages/admin/DashboardPage'
import AdminProducts from '@/pages/admin/ProductsPage'
import AdminUsers from '@/pages/admin/UsersPage'
import SalesDashboard from '@/pages/sales/DashboardPage'
import SalesPipeline from '@/pages/sales/PipelinePage'
import SalesCustomers from '@/pages/sales/CustomerListPage'
import CustomerDashboard from '@/pages/customer/DashboardPage'
import CustomerCatalog from '@/pages/customer/CatalogPage'
import CustomerOrders from '@/pages/customer/OrderHistoryPage'
import CustomerOrderDetail from '@/pages/customer/OrderDetailPage'

function RootRedirect() {
  const { user, isAuthenticated, isLoading } = useAuth()

  if (isLoading) return null
  if (isAuthenticated && user) {
    return <Navigate to={ROLE_DASHBOARDS[user.role]} replace />
  }
  return <Navigate to="/login" replace />
}

export default function App() {
  const initialize = useAuthStore((s) => s.initialize)

  useEffect(() => {
    initialize()
  }, [initialize])

  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Protected with layout */}
      <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/products" element={<ProtectedRoute allowedRoles={['admin']}><AdminProducts /></ProtectedRoute>} />
        <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['admin']}><AdminUsers /></ProtectedRoute>} />
        <Route path="/sales/dashboard" element={<ProtectedRoute allowedRoles={['sales_rep']}><SalesDashboard /></ProtectedRoute>} />
        <Route path="/sales/pipeline" element={<ProtectedRoute allowedRoles={['sales_rep']}><SalesPipeline /></ProtectedRoute>} />
        <Route path="/sales/customers" element={<ProtectedRoute allowedRoles={['sales_rep']}><SalesCustomers /></ProtectedRoute>} />
        <Route path="/customer/dashboard" element={<ProtectedRoute allowedRoles={['customer']}><CustomerDashboard /></ProtectedRoute>} />
        <Route path="/customer/catalog" element={<ProtectedRoute allowedRoles={['customer']}><CustomerCatalog /></ProtectedRoute>} />
        <Route path="/customer/orders" element={<ProtectedRoute allowedRoles={['customer']}><CustomerOrders /></ProtectedRoute>} />
        <Route path="/customer/orders/:id" element={<ProtectedRoute allowedRoles={['customer']}><CustomerOrderDetail /></ProtectedRoute>} />
      </Route>

      {/* Root + catch-all */}
      <Route path="/" element={<RootRedirect />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}
