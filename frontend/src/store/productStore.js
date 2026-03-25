import { create } from 'zustand'
import { productsApi } from '@/api/products'

export const useProductStore = create((set, get) => ({
  products: [],
  categories: [],
  totalCount: 0,
  currentPage: 1,
  totalPages: 1,
  isLoading: false,
  error: null,

  filters: {
    search: '',
    category: '',
    min_price: '',
    max_price: '',
    ordering: '-created_at',
  },

  setFilters: (newFilters) => {
    set((state) => ({
      filters: { ...state.filters, ...newFilters },
      currentPage: 1,
    }))
    get().fetchProducts()
  },

  resetFilters: () => {
    set({
      filters: { search: '', category: '', min_price: '', max_price: '', ordering: '-created_at' },
      currentPage: 1,
    })
    get().fetchProducts()
  },

  setPage: (page) => {
    set({ currentPage: page })
    get().fetchProducts()
  },

  fetchProducts: async () => {
    set({ isLoading: true, error: null })
    try {
      const { filters, currentPage } = get()
      const params = { page: currentPage }
      if (filters.search) params.search = filters.search
      if (filters.category) params.category = filters.category
      if (filters.min_price) params.min_price = filters.min_price
      if (filters.max_price) params.max_price = filters.max_price
      if (filters.ordering) params.ordering = filters.ordering

      const { data } = await productsApi.list(params)
      set({
        products: data.results,
        totalCount: data.count,
        totalPages: Math.ceil(data.count / 12),
        isLoading: false,
      })
    } catch (error) {
      set({ error: error.response?.data?.detail || 'Failed to load products', isLoading: false })
    }
  },

  fetchCategories: async () => {
    try {
      const { data } = await productsApi.categories()
      set({ categories: data })
    } catch {
      // Categories are non-critical — fail silently
    }
  },
}))
