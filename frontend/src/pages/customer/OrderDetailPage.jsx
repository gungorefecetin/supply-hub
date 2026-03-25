import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ordersApi } from '@/api/orders'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { ArrowLeft, Loader2 } from 'lucide-react'

const STATUS_CONFIG = {
  pending: { variant: 'secondary', label: 'Pending' },
  confirmed: { variant: 'default', label: 'Confirmed' },
  processing: { variant: 'warning', label: 'Processing' },
  shipped: { variant: 'outline', label: 'Shipped' },
  delivered: { variant: 'success', label: 'Delivered' },
  cancelled: { variant: 'destructive', label: 'Cancelled' },
}

const TIMELINE_STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered']

export default function OrderDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [order, setOrder] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const { data } = await ordersApi.detail(id)
        setOrder(data)
      } catch {
        setError('Failed to load order.')
      } finally {
        setIsLoading(false)
      }
    }
    fetchOrder()
  }, [id])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="animate-spin text-muted-foreground" size={24} />
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="p-6">
        <p className="text-destructive">{error || 'Order not found.'}</p>
        <Button variant="outline" size="sm" className="mt-3" onClick={() => navigate('/customer/orders')}>
          Back to orders
        </Button>
      </div>
    )
  }

  const badge = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending
  const isCancelled = order.status === 'cancelled'

  return (
    <div className="p-6 max-w-4xl">
      {/* Back + Header */}
      <Button
        variant="ghost"
        size="sm"
        className="mb-4 gap-1"
        onClick={() => navigate('/customer/orders')}
      >
        <ArrowLeft size={16} /> Back to orders
      </Button>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{order.order_number}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Placed on {new Date(order.created_at).toLocaleDateString('en-US', {
              year: 'numeric', month: 'long', day: 'numeric',
            })}
          </p>
        </div>
        <Badge variant={badge.variant} className="text-sm px-3 py-1">
          {badge.label}
        </Badge>
      </div>

      {/* Status Timeline */}
      {!isCancelled && (
        <div className="mb-8">
          <StatusTimeline currentStatus={order.status} />
        </div>
      )}

      {isCancelled && (
        <div className="mb-8 p-3 bg-destructive/10 text-destructive text-sm rounded-lg">
          This order has been cancelled.
        </div>
      )}

      {/* Line Items */}
      <div className="border rounded-lg overflow-hidden mb-6">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="text-left font-medium px-4 py-3">Product</th>
              <th className="text-left font-medium px-4 py-3">SKU</th>
              <th className="text-right font-medium px-4 py-3">Qty</th>
              <th className="text-right font-medium px-4 py-3">Unit Price</th>
              <th className="text-right font-medium px-4 py-3">Total</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id} className="border-b last:border-0">
                <td className="px-4 py-3 font-medium">{item.product_name}</td>
                <td className="px-4 py-3 text-muted-foreground">{item.product_sku}</td>
                <td className="px-4 py-3 text-right">{item.quantity}</td>
                <td className="px-4 py-3 text-right">${item.unit_price}</td>
                <td className="px-4 py-3 text-right font-medium">${item.line_total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Order Summary */}
      <div className="flex justify-end mb-6">
        <div className="w-64 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="font-medium">${order.total_amount}</span>
          </div>
          <div className="flex justify-between text-base border-t pt-2">
            <span className="font-semibold">Total</span>
            <span className="font-semibold">${order.total_amount}</span>
          </div>
        </div>
      </div>

      {/* Notes */}
      {order.notes && (
        <div className="border rounded-lg p-4">
          <p className="text-sm font-medium mb-1">Notes</p>
          <p className="text-sm text-muted-foreground">{order.notes}</p>
        </div>
      )}
    </div>
  )
}

function StatusTimeline({ currentStatus }) {
  const currentIndex = TIMELINE_STEPS.indexOf(currentStatus)

  return (
    <div className="flex items-center">
      {TIMELINE_STEPS.map((step, i) => {
        const isCompleted = i <= currentIndex
        const config = STATUS_CONFIG[step]
        return (
          <div key={step} className="flex items-center flex-1 last:flex-initial">
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  'h-8 w-8 rounded-full flex items-center justify-center text-xs font-medium border-2 transition-colors',
                  isCompleted
                    ? 'bg-primary border-primary text-primary-foreground'
                    : 'border-muted-foreground/30 text-muted-foreground'
                )}
              >
                {i + 1}
              </div>
              <span
                className={cn(
                  'text-xs mt-1',
                  isCompleted ? 'text-foreground font-medium' : 'text-muted-foreground'
                )}
              >
                {config.label}
              </span>
            </div>
            {i < TIMELINE_STEPS.length - 1 && (
              <div
                className={cn(
                  'flex-1 h-0.5 mx-2',
                  i < currentIndex ? 'bg-primary' : 'bg-muted-foreground/20'
                )}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}
