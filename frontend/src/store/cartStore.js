import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],

      addItem: (product, quantity = 1) => {
        const items = get().items
        const existing = items.find((i) => i.product.id === product.id)

        if (existing) {
          set({
            items: items.map((i) =>
              i.product.id === product.id
                ? { ...i, quantity: i.quantity + quantity }
                : i
            ),
          })
        } else {
          set({ items: [...items, { product, quantity }] })
        }
      },

      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId)
          return
        }
        set({
          items: get().items.map((i) =>
            i.product.id === productId ? { ...i, quantity } : i
          ),
        })
      },

      removeItem: (productId) => {
        set({ items: get().items.filter((i) => i.product.id !== productId) })
      },

      clearCart: () => set({ items: [] }),
    }),
    {
      name: 'supplyhub-cart',
    }
  )
)

// Derived selectors — use outside the store to avoid stale getter issues
export const selectTotalItems = (state) =>
  state.items.reduce((sum, i) => sum + i.quantity, 0)

export const selectTotalAmount = (state) =>
  state.items.reduce(
    (sum, i) => sum + i.quantity * parseFloat(i.product.price_per_unit),
    0
  )
