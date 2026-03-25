import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCartStore, selectTotalAmount } from '@/store/cartStore'
import { ordersApi } from '@/api/orders'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { X, Minus, Plus, Trash2, ShoppingBag, Loader2 } from 'lucide-react'

export default function CartDrawer({ open, onClose }) {
  const items = useCartStore((s) => s.items)
  const updateQuantity = useCartStore((s) => s.updateQuantity)
  const removeItem = useCartStore((s) => s.removeItem)
  const clearCart = useCartStore((s) => s.clearCart)
  const totalAmount = useCartStore(selectTotalAmount)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const overlayRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) return
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  const handlePlaceOrder = async () => {
    setError(null)
    setIsSubmitting(true)
    try {
      const payload = {
        items: items.map((i) => ({
          product_id: i.product.id,
          quantity: i.quantity,
        })),
      }
      const { data } = await ordersApi.create(payload)
      clearCart()
      onClose()
      navigate(`/customer/orders/${data.id}`)
    } catch (err) {
      const detail = err.response?.data
      if (detail?.items) {
        setError(Array.isArray(detail.items) ? detail.items.join(' ') : detail.items)
      } else {
        setError(detail?.detail || 'Failed to place order. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!open) return null

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50"
      onClick={(e) => {
        if (e.target === overlayRef.current) onClose()
      }}
    >
      <div className="fixed inset-0 bg-black/50" />

      <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-background shadow-xl flex flex-col animate-in slide-in-from-right">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <ShoppingBag size={20} />
            Cart ({items.length} item{items.length !== 1 ? 's' : ''})
          </h2>
          <button
            onClick={onClose}
            className="rounded-sm opacity-70 hover:opacity-100 transition-opacity"
          >
            <X size={18} />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {items.length === 0 ? (
            <div className="text-center py-12">
              <ShoppingBag className="mx-auto mb-3 text-muted-foreground" size={40} />
              <p className="text-muted-foreground">Your cart is empty</p>
              <Button variant="outline" size="sm" className="mt-3" onClick={onClose}>
                Continue shopping
              </Button>
            </div>
          ) : (
            items.map((item) => (
              <CartItem
                key={item.product.id}
                item={item}
                onUpdateQuantity={updateQuantity}
                onRemove={removeItem}
              />
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t p-4 space-y-3">
            {error && (
              <p className="text-sm text-destructive bg-destructive/10 p-2 rounded">
                {error}
              </p>
            )}
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="text-lg font-semibold">${totalAmount.toFixed(2)}</span>
            </div>
            <Button
              className="w-full"
              onClick={handlePlaceOrder}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="mr-2 animate-spin" />
                  Placing order...
                </>
              ) : (
                'Place Order'
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

function CartItem({ item, onUpdateQuantity, onRemove }) {
  const { product, quantity } = item
  const lineTotal = (quantity * parseFloat(product.price_per_unit)).toFixed(2)

  return (
    <div className="flex gap-3 p-3 border rounded-lg">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{product.name}</p>
        <p className="text-xs text-muted-foreground">{product.sku}</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          ${product.price_per_unit} / {product.unit}
        </p>
      </div>
      <div className="flex flex-col items-end gap-2">
        <button
          onClick={() => onRemove(product.id)}
          className="text-muted-foreground hover:text-destructive transition-colors"
        >
          <Trash2 size={14} />
        </button>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onUpdateQuantity(product.id, quantity - 1)}
            className={cn(
              'h-7 w-7 rounded border flex items-center justify-center transition-colors',
              'hover:bg-accent'
            )}
          >
            <Minus size={12} />
          </button>
          <span className="w-8 text-center text-sm font-medium">{quantity}</span>
          <button
            onClick={() => onUpdateQuantity(product.id, quantity + 1)}
            className={cn(
              'h-7 w-7 rounded border flex items-center justify-center transition-colors',
              'hover:bg-accent'
            )}
          >
            <Plus size={12} />
          </button>
        </div>
        <p className="text-sm font-medium">${lineTotal}</p>
      </div>
    </div>
  )
}
