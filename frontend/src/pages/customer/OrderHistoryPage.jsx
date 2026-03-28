import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ordersApi } from '@/api/orders'
import useWebSocket from '@/hooks/useWebSocket'
import { Badge } from '@/components/ui/badge'
import { ShoppingCart, Loader2 } from 'lucide-react'

const STATUS_BADGE = {
  pending: { variant: 'secondary', label: 'Pending' },
  confirmed: { variant: 'default', label: 'Confirmed' },
  processing: { variant: 'warning', label: 'Processing' },
  shipped: { variant: 'outline', label: 'Shipped' },
  delivered: { variant: 'success', label: 'Delivered' },
  cancelled: { variant: 'destructive', label: 'Cancelled' },
}

export default function OrderHistoryPage() {
  const [orders, setOrders] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const navigate = useNavigate()

  // Live order status updates
  const { lastMessage } = useWebSocket('/ws/orders/')

  useEffect(() => {
    if (!lastMessage || lastMessage.type !== 'order_update') return
    setOrders((prev) =>
      prev.map((o) =>
        o.id === lastMessage.id ? { ...o, status: lastMessage.status } : o
      )
    )
  }, [lastMessage])

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const { data } = await ordersApi.list()
        setOrders(data)
      } catch {
        setError('Failed to load orders.')
      } finally {
        setIsLoading(false)
      }
    }
    fetchOrders()
  }, [])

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

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">My Orders</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {orders.length} order{orders.length !== 1 ? 's' : ''}
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="text-center py-16">
          <ShoppingCart className="mx-auto mb-3 text-muted-foreground" size={40} />
          <p className="text-muted-foreground">You haven't placed any orders yet.</p>
        </div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="text-left font-medium px-4 py-3">Order #</th>
                <th className="text-left font-medium px-4 py-3">Date</th>
                <th className="text-left font-medium px-4 py-3">Items</th>
                <th className="text-left font-medium px-4 py-3">Total</th>
                <th className="text-left font-medium px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => {
                const badge = STATUS_BADGE[order.status] || STATUS_BADGE.pending
                return (
                  <tr
                    key={order.id}
                    onClick={() => navigate(`/customer/orders/${order.id}`)}
                    className="border-b last:border-0 hover:bg-muted/30 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-medium">{order.order_number}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(order.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {order.item_count} item{order.item_count !== 1 ? 's' : ''}
                    </td>
                    <td className="px-4 py-3 font-medium">${order.total_amount}</td>
                    <td className="px-4 py-3">
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
