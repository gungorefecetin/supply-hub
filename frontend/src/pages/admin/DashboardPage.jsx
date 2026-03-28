import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { adminApi } from '@/api/admin'
import useWebSocket from '@/hooks/useWebSocket'
import { useNotificationStore } from '@/store/notificationStore'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  ShoppingCart, DollarSign, Clock, AlertTriangle, Loader2, TrendingUp, Users,
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line,
} from 'recharts'

const STATUS_BADGE = {
  pending: 'secondary',
  confirmed: 'default',
  processing: 'warning',
  shipped: 'outline',
  delivered: 'success',
  cancelled: 'destructive',
}

export default function AdminDashboard() {
  const [data, setData] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const { data } = await adminApi.getDashboard()
        setData(data)
      } catch {
        setError('Failed to load dashboard data.')
      } finally {
        setIsLoading(false)
      }
    }
    fetchDashboard()
  }, [])

  // Live order updates via WebSocket
  const { lastMessage: orderMsg } = useWebSocket('/ws/orders/')
  const addNotification = useNotificationStore((s) => s.addNotification)

  useEffect(() => {
    if (!orderMsg || !data) return

    if (orderMsg.type === 'new_order') {
      // Increment total orders and pending count
      setData((prev) => ({
        ...prev,
        total_orders: prev.total_orders + 1,
        orders_by_status: {
          ...prev.orders_by_status,
          pending: (prev.orders_by_status?.pending || 0) + 1,
        },
        recent_orders: [
          {
            id: orderMsg.id,
            order_number: orderMsg.order_number,
            status: orderMsg.status,
            total_amount: orderMsg.total_amount,
            customer_name: orderMsg.customer_name,
          },
          ...prev.recent_orders.slice(0, 9),
        ],
      }))
      addNotification({
        type: 'new_order',
        title: 'New Order',
        message: `${orderMsg.customer_name} placed ${orderMsg.order_number}`,
      })
    } else if (orderMsg.type === 'order_update') {
      // Update status in recent orders
      setData((prev) => ({
        ...prev,
        recent_orders: prev.recent_orders.map((o) =>
          o.id === orderMsg.id ? { ...o, status: orderMsg.status } : o
        ),
      }))
    }
  }, [orderMsg, addNotification]) // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="animate-spin text-muted-foreground" size={24} />
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-20">
        <p className="text-destructive">{error}</p>
      </div>
    )
  }

  const pendingCount = data.orders_by_status?.pending || 0

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Dashboard</h2>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Orders"
          value={data.total_orders}
          icon={ShoppingCart}
          description="All time"
        />
        <StatCard
          title="Total Revenue"
          value={`$${Number(data.total_revenue).toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
          icon={DollarSign}
          description="Excl. cancelled"
        />
        <StatCard
          title="Pending Orders"
          value={pendingCount}
          icon={Clock}
          description="Awaiting confirmation"
        />
        <StatCard
          title="Low Stock Items"
          value={data.low_stock_count}
          icon={AlertTriangle}
          description={data.low_stock_count > 0 ? 'Needs attention' : 'All stocked'}
          alert={data.low_stock_count > 0}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Revenue Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-medium flex items-center gap-2">
              <TrendingUp size={16} />
              Monthly Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.monthly_revenue.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={data.monthly_revenue}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} className="text-muted-foreground" />
                  <YAxis tick={{ fontSize: 12 }} className="text-muted-foreground" />
                  <Tooltip
                    formatter={(value) => [`$${Number(value).toLocaleString()}`, 'Revenue']}
                    contentStyle={{ borderRadius: '8px', fontSize: '13px' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-muted-foreground text-sm py-10 text-center">No revenue data yet.</p>
            )}
          </CardContent>
        </Card>

        {/* Top Products Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-medium flex items-center gap-2">
              <Users size={16} />
              Top Products
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.top_products.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={data.top_products} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis type="number" tick={{ fontSize: 12 }} className="text-muted-foreground" />
                  <YAxis
                    dataKey="name"
                    type="category"
                    width={120}
                    tick={{ fontSize: 11 }}
                    className="text-muted-foreground"
                  />
                  <Tooltip
                    formatter={(value) => [value, 'Qty Sold']}
                    contentStyle={{ borderRadius: '8px', fontSize: '13px' }}
                  />
                  <Bar dataKey="total_qty" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-muted-foreground text-sm py-10 text-center">No product data yet.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom row: Recent Orders + Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-medium">Recent Orders</CardTitle>
          </CardHeader>
          <CardContent>
            {data.recent_orders.length > 0 ? (
              <div className="space-y-3">
                {data.recent_orders.map((order) => (
                  <div
                    key={order.id}
                    onClick={() => navigate(`/customer/orders/${order.id}`)}
                    className="flex items-center justify-between p-3 rounded-md border hover:bg-muted/50 cursor-pointer transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{order.order_number}</p>
                      <p className="text-xs text-muted-foreground">{order.customer_name}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm font-medium">${order.total_amount}</span>
                      <Badge variant={STATUS_BADGE[order.status]}>{order.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm text-center py-6">No orders yet.</p>
            )}
          </CardContent>
        </Card>

        {/* Low Stock Alerts */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-medium flex items-center gap-2">
              <AlertTriangle size={16} className={data.low_stock_count > 0 ? 'text-amber-500' : ''} />
              Low Stock Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.low_stock_products.length > 0 ? (
              <div className="space-y-3">
                {data.low_stock_products.map((product) => (
                  <div key={product.id} className="flex items-center justify-between p-3 rounded-md border">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{product.name}</p>
                      <p className="text-xs text-muted-foreground">SKU: {product.sku}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-medium text-amber-600">
                        {product.stock_quantity} left
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Threshold: {product.low_stock_threshold}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm text-center py-6">All products are well stocked.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function StatCard({ title, value, icon: Icon, description, alert }) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-xs text-muted-foreground">{description}</p>
          </div>
          <div className={`p-3 rounded-full ${alert ? 'bg-amber-100 text-amber-600' : 'bg-muted'}`}>
            <Icon size={20} />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
