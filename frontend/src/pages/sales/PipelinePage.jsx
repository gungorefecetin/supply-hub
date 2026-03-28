import { useEffect, useState, useCallback } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  useDraggable,
} from '@dnd-kit/core'
import { ordersApi } from '@/api/orders'
import useWebSocket from '@/hooks/useWebSocket'
import { useNotificationStore } from '@/store/notificationStore'
import { Badge } from '@/components/ui/badge'
import { Loader2 } from 'lucide-react'

const COLUMNS = [
  { id: 'pending', label: 'Pending', color: 'bg-slate-100' },
  { id: 'confirmed', label: 'Confirmed', color: 'bg-blue-50' },
  { id: 'processing', label: 'Processing', color: 'bg-amber-50' },
  { id: 'shipped', label: 'Shipped', color: 'bg-indigo-50' },
  { id: 'delivered', label: 'Delivered', color: 'bg-emerald-50' },
]

const VALID_TRANSITIONS = {
  pending: new Set(['confirmed', 'cancelled']),
  confirmed: new Set(['processing', 'cancelled']),
  processing: new Set(['shipped', 'cancelled']),
  shipped: new Set(['delivered']),
}

export default function PipelinePage() {
  const [orders, setOrders] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeOrder, setActiveOrder] = useState(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  )

  const fetchOrders = useCallback(async () => {
    try {
      const { data } = await ordersApi.list()
      setOrders(data)
    } catch {
      setError('Failed to load orders.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  // Live order updates via WebSocket
  const { lastMessage } = useWebSocket('/ws/orders/')
  const addNotification = useNotificationStore((s) => s.addNotification)

  useEffect(() => {
    if (!lastMessage) return

    if (lastMessage.type === 'order_update') {
      // Move card to new column
      setOrders((prev) =>
        prev.map((o) =>
          o.id === lastMessage.id ? { ...o, status: lastMessage.status } : o
        )
      )
    } else if (lastMessage.type === 'new_order') {
      // Add new order to pending column
      setOrders((prev) => {
        if (prev.some((o) => o.id === lastMessage.id)) return prev
        return [
          {
            id: lastMessage.id,
            order_number: lastMessage.order_number,
            status: lastMessage.status,
            total_amount: lastMessage.total_amount,
            customer_name: lastMessage.customer_name,
            created_at: lastMessage.created_at,
          },
          ...prev,
        ]
      })
      addNotification({
        type: 'new_order',
        title: 'New Order',
        message: `${lastMessage.customer_name} placed ${lastMessage.order_number}`,
      })
    }
  }, [lastMessage, addNotification])

  const ordersByStatus = {}
  for (const col of COLUMNS) {
    ordersByStatus[col.id] = orders.filter((o) => o.status === col.id)
  }

  const handleDragStart = (event) => {
    const order = orders.find((o) => String(o.id) === String(event.active.id))
    setActiveOrder(order || null)
  }

  const handleDragEnd = async (event) => {
    setActiveOrder(null)
    const { active, over } = event
    if (!over) return

    const orderId = active.id
    const newStatus = over.id
    const order = orders.find((o) => String(o.id) === String(orderId))
    if (!order || order.status === newStatus) return

    // Check valid transition
    const allowed = VALID_TRANSITIONS[order.status]
    if (!allowed || !allowed.has(newStatus)) return

    // Optimistic update
    const prevOrders = [...orders]
    setOrders((prev) =>
      prev.map((o) => (String(o.id) === String(orderId) ? { ...o, status: newStatus } : o))
    )

    try {
      await ordersApi.updateStatus(orderId, newStatus)
    } catch {
      // Revert on failure
      setOrders(prevOrders)
    }
  }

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
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Order Pipeline</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Drag orders between columns to update their status
        </p>
      </div>

      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {COLUMNS.map((col) => (
            <KanbanColumn
              key={col.id}
              column={col}
              orders={ordersByStatus[col.id]}
            />
          ))}
        </div>

        <DragOverlay>
          {activeOrder ? <OrderCard order={activeOrder} isDragging /> : null}
        </DragOverlay>
      </DndContext>
    </div>
  )
}

function KanbanColumn({ column, orders }) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id })

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col min-w-[260px] w-[260px] rounded-lg ${column.color} ${
        isOver ? 'ring-2 ring-primary/40' : ''
      } transition-all`}
    >
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-black/5">
        <h3 className="text-sm font-semibold text-foreground">{column.label}</h3>
        <Badge variant="secondary" className="text-xs">
          {orders.length}
        </Badge>
      </div>
      <div className="flex flex-col gap-2 p-2 min-h-[200px]">
        {orders.map((order) => (
          <DraggableOrderCard key={order.id} order={order} />
        ))}
      </div>
    </div>
  )
}

function DraggableOrderCard({ order }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: String(order.id),
  })

  const style = transform
    ? { transform: `translate(${transform.x}px, ${transform.y}px)` }
    : undefined

  return (
    <div ref={setNodeRef} style={style} {...listeners} {...attributes}>
      <OrderCard order={order} isDragging={isDragging} />
    </div>
  )
}

function OrderCard({ order, isDragging }) {
  return (
    <div
      className={`bg-white rounded-md border p-3 cursor-grab active:cursor-grabbing transition-shadow ${
        isDragging ? 'shadow-lg opacity-80 rotate-2' : 'shadow-sm hover:shadow-md'
      }`}
    >
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-semibold text-primary">{order.order_number}</span>
        <span className="text-xs font-medium">${order.total_amount}</span>
      </div>
      <p className="text-xs text-muted-foreground">{order.customer_name}</p>
      <p className="text-[11px] text-muted-foreground mt-1">
        {new Date(order.created_at).toLocaleDateString()}
      </p>
    </div>
  )
}
