import { useEffect, useState } from 'react'
import { useProductStore } from '@/store/productStore'
import { useCartStore } from '@/store/cartStore'
import { productsApi } from '@/api/products'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select } from '@/components/ui/select'
import { Dialog, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Search, Filter, X, Package, ChevronLeft, ChevronRight, ShoppingCart, Check } from 'lucide-react'

export default function CatalogPage() {
  const {
    products, categories, totalCount, currentPage, totalPages,
    isLoading, filters, setFilters, resetFilters, setPage,
    fetchProducts, fetchCategories,
  } = useProductStore()

  const [selectedProduct, setSelectedProduct] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [showFilters, setShowFilters] = useState(false)

  useEffect(() => {
    fetchCategories()
    fetchProducts()
  }, [])

  const openDetail = async (slug) => {
    setDetailLoading(true)
    try {
      const { data } = await productsApi.detail(slug)
      setSelectedProduct(data)
    } finally {
      setDetailLoading(false)
    }
  }

  const hasActiveFilters = filters.search || filters.category || filters.min_price || filters.max_price

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Product Catalog</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {totalCount} product{totalCount !== 1 ? 's' : ''} available
        </p>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
          <Input
            placeholder="Search products by name or SKU..."
            value={filters.search}
            onChange={(e) => setFilters({ search: e.target.value })}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            className="gap-2"
          >
            <Filter size={16} />
            Filters
            {hasActiveFilters && (
              <span className="ml-1 h-2 w-2 rounded-full bg-primary" />
            )}
          </Button>
          <Select
            value={filters.ordering}
            onChange={(e) => setFilters({ ordering: e.target.value })}
            className="w-[180px]"
          >
            <option value="-created_at">Newest first</option>
            <option value="name">Name A-Z</option>
            <option value="-name">Name Z-A</option>
            <option value="price_per_unit">Price: Low to High</option>
            <option value="-price_per_unit">Price: High to Low</option>
          </Select>
        </div>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <div className="mb-6 p-4 border rounded-lg bg-card space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Filter by</span>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters} className="gap-1 text-xs">
                <X size={14} /> Clear all
              </Button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Category</label>
              <Select
                value={filters.category}
                onChange={(e) => setFilters({ category: e.target.value })}
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.product_count})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Min Price ($)</label>
              <Input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={filters.min_price}
                onChange={(e) => setFilters({ min_price: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Max Price ($)</label>
              <Input
                type="number"
                min="0"
                step="0.01"
                placeholder="No limit"
                value={filters.max_price}
                onChange={(e) => setFilters({ max_price: e.target.value })}
              />
            </div>
          </div>
        </div>
      )}

      {/* Product Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-[200px] rounded-lg bg-muted animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-16">
          <Package className="mx-auto mb-3 text-muted-foreground" size={40} />
          <p className="text-muted-foreground">No products found matching your criteria.</p>
          {hasActiveFilters && (
            <Button variant="outline" size="sm" className="mt-3" onClick={resetFilters}>
              Clear filters
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} onClick={() => openDetail(product.slug)} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-8">
          <Button
            variant="outline"
            size="sm"
            disabled={currentPage === 1}
            onClick={() => setPage(currentPage - 1)}
          >
            <ChevronLeft size={16} />
          </Button>
          <span className="text-sm text-muted-foreground px-3">
            Page {currentPage} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={currentPage === totalPages}
            onClick={() => setPage(currentPage + 1)}
          >
            <ChevronRight size={16} />
          </Button>
        </div>
      )}

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={selectedProduct}
        loading={detailLoading}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  )
}

function ProductCard({ product, onClick }) {
  const addItem = useCartStore((s) => s.addItem)
  const [added, setAdded] = useState(false)

  const handleAddToCart = (e) => {
    e.stopPropagation()
    addItem(product, 1)
    setAdded(true)
    setTimeout(() => setAdded(false), 1200)
  }

  return (
    <button
      onClick={onClick}
      className="text-left border rounded-lg p-4 bg-card hover:shadow-md transition-shadow flex flex-col"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <h3 className="font-medium text-sm leading-tight line-clamp-2">{product.name}</h3>
        {product.is_low_stock && <Badge variant="warning" className="shrink-0">Low Stock</Badge>}
      </div>
      <p className="text-xs text-muted-foreground mb-1">{product.sku}</p>
      <Badge variant="secondary" className="self-start mb-3 text-xs">{product.category_name}</Badge>
      <div className="mt-auto flex items-end justify-between">
        <div>
          <span className="text-lg font-semibold">${product.price_per_unit}</span>
          <span className="text-xs text-muted-foreground ml-1">/ {product.unit}</span>
        </div>
        <span
          role="button"
          tabIndex={0}
          onClick={handleAddToCart}
          className="h-8 w-8 rounded-md border flex items-center justify-center hover:bg-accent transition-colors"
        >
          {added ? <Check size={14} className="text-emerald-600" /> : <ShoppingCart size={14} />}
        </span>
      </div>
    </button>
  )
}

function ProductDetailModal({ product, loading, onClose }) {
  const addItem = useCartStore((s) => s.addItem)
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)

  // Reset state when product changes
  useEffect(() => {
    setQty(1)
    setAdded(false)
  }, [product?.id])

  const handleAdd = () => {
    if (!product || qty < 1) return
    addItem(product, qty)
    setAdded(true)
    setTimeout(() => setAdded(false), 1500)
  }

  return (
    <Dialog open={!!product || loading} onClose={onClose}>
      {loading ? (
        <div className="space-y-3">
          <div className="h-6 w-3/4 bg-muted animate-pulse rounded" />
          <div className="h-4 w-1/2 bg-muted animate-pulse rounded" />
          <div className="h-20 bg-muted animate-pulse rounded" />
        </div>
      ) : product ? (
        <>
          <DialogHeader>
            <DialogTitle>{product.name}</DialogTitle>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="secondary">{product.category_name}</Badge>
              <span className="text-sm text-muted-foreground">SKU: {product.sku}</span>
            </div>
          </DialogHeader>
          <div className="space-y-4">
            {product.description && (
              <p className="text-sm text-muted-foreground leading-relaxed">{product.description}</p>
            )}
            <div className="grid grid-cols-2 gap-4 p-4 bg-secondary/50 rounded-lg">
              <div>
                <p className="text-xs text-muted-foreground">Price</p>
                <p className="text-lg font-semibold">
                  ${product.price_per_unit}
                  <span className="text-sm font-normal text-muted-foreground"> / {product.unit}</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Availability</p>
                <p className="text-lg font-semibold">{product.stock_quantity}</p>
                {product.is_low_stock && (
                  <Badge variant="warning" className="mt-1">Low Stock</Badge>
                )}
              </div>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <div className="flex items-center gap-1">
                <label className="text-sm text-muted-foreground mr-1">Qty:</label>
                <Input
                  type="number"
                  min="1"
                  max={product.stock_quantity}
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-20"
                />
              </div>
              <Button onClick={handleAdd} className="flex-1 gap-2">
                {added ? (
                  <>
                    <Check size={16} />
                    Added!
                  </>
                ) : (
                  <>
                    <ShoppingCart size={16} />
                    Add to Cart
                  </>
                )}
              </Button>
            </div>
          </div>
        </>
      ) : null}
    </Dialog>
  )
}
