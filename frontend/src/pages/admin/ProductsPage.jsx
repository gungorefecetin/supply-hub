import { useEffect, useState } from 'react'
import { useProductStore } from '@/store/productStore'
import { productsApi } from '@/api/products'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Plus, Search, Pencil, Trash2, ChevronLeft, ChevronRight } from 'lucide-react'

export default function ProductsPage() {
  const {
    products, categories, totalCount, currentPage, totalPages,
    isLoading, filters, setFilters, setPage, fetchProducts, fetchCategories,
  } = useProductStore()

  const [formOpen, setFormOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  useEffect(() => {
    fetchCategories()
    fetchProducts()
  }, [])

  const openCreate = () => {
    setEditingProduct(null)
    setFormOpen(true)
  }

  const openEdit = (product) => {
    setEditingProduct(product)
    setFormOpen(true)
  }

  const handleFormSuccess = () => {
    setFormOpen(false)
    setEditingProduct(null)
    fetchProducts()
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      await productsApi.delete(deleteTarget.id)
      setDeleteTarget(null)
      fetchProducts()
    } catch {
      // Error handled silently — product stays visible
    }
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Products</h1>
          <p className="text-sm text-muted-foreground mt-1">{totalCount} total products</p>
        </div>
        <Button onClick={openCreate} className="gap-2">
          <Plus size={16} /> Add Product
        </Button>
      </div>

      {/* Search */}
      <div className="relative mb-4 max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
        <Input
          placeholder="Search by name or SKU..."
          value={filters.search}
          onChange={(e) => setFilters({ search: e.target.value })}
          className="pl-9"
        />
      </div>

      {/* Table */}
      <div className="border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/50 border-b">
                <th className="text-left px-4 py-3 font-medium">Product</th>
                <th className="text-left px-4 py-3 font-medium">SKU</th>
                <th className="text-left px-4 py-3 font-medium">Category</th>
                <th className="text-right px-4 py-3 font-medium">Price</th>
                <th className="text-right px-4 py-3 font-medium">Stock</th>
                <th className="text-center px-4 py-3 font-medium">Status</th>
                <th className="text-right px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-b">
                    <td colSpan={7} className="px-4 py-3">
                      <div className="h-4 bg-muted animate-pulse rounded w-full" />
                    </td>
                  </tr>
                ))
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                    No products found.
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr key={product.id} className="border-b hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-medium">{product.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{product.sku}</td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary">{product.category_name}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">${product.price_per_unit}/{product.unit}</td>
                    <td className="px-4 py-3 text-right">
                      <span className={product.is_low_stock ? 'text-amber-600 font-medium' : ''}>
                        {product.stock_quantity}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Badge variant={product.is_active ? 'success' : 'outline'}>
                        {product.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(product)}>
                          <Pencil size={14} />
                        </Button>
                        {product.is_active && (
                          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(product)}>
                            <Trash2 size={14} className="text-destructive" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-4">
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

      {/* Create/Edit Dialog */}
      <ProductFormDialog
        open={formOpen}
        product={editingProduct}
        categories={categories}
        onClose={() => { setFormOpen(false); setEditingProduct(null) }}
        onSuccess={handleFormSuccess}
      />

      {/* Delete Confirmation */}
      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)}>
        <DialogHeader>
          <DialogTitle>Deactivate Product</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Are you sure you want to deactivate <strong>{deleteTarget?.name}</strong>?
          It will no longer appear in the customer catalog.
        </p>
        <DialogFooter>
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="destructive" onClick={handleDelete}>Deactivate</Button>
        </DialogFooter>
      </Dialog>
    </div>
  )
}

function ProductFormDialog({ open, product, categories, onClose, onSuccess }) {
  const [form, setForm] = useState(getInitialForm())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (open) {
      setForm(product ? {
        name: product.name,
        sku: product.sku,
        category: product.category,
        description: product.description || '',
        unit: product.unit,
        price_per_unit: product.price_per_unit,
        stock_quantity: product.stock_quantity,
        low_stock_threshold: product.low_stock_threshold || 10,
        is_active: product.is_active,
      } : getInitialForm())
      setError(null)
    }
  }, [open, product])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      if (product) {
        await productsApi.update(product.id, form)
      } else {
        await productsApi.create(form)
      }
      onSuccess()
    } catch (err) {
      const data = err.response?.data
      if (data && typeof data === 'object') {
        const messages = Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
        setError(messages.join('. '))
      } else {
        setError('Failed to save product.')
      }
    } finally {
      setSaving(false)
    }
  }

  const update = (field, value) => setForm((f) => ({ ...f, [field]: value }))

  return (
    <Dialog open={open} onClose={onClose} className="max-w-xl">
      <DialogHeader>
        <DialogTitle>{product ? 'Edit Product' : 'Add Product'}</DialogTitle>
      </DialogHeader>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <p className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">{error}</p>}
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" value={form.name} onChange={(e) => update('name', e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="sku">SKU</Label>
            <Input id="sku" value={form.sku} onChange={(e) => update('sku', e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="category">Category</Label>
            <Select id="category" value={form.category} onChange={(e) => update('category', e.target.value)} required>
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="price">Price per Unit</Label>
            <Input id="price" type="number" step="0.01" min="0" value={form.price_per_unit} onChange={(e) => update('price_per_unit', e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="unit">Unit</Label>
            <Select id="unit" value={form.unit} onChange={(e) => update('unit', e.target.value)}>
              <option value="kg">kg</option>
              <option value="L">L</option>
              <option value="unit">unit</option>
              <option value="m">m</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="stock">Stock Quantity</Label>
            <Input id="stock" type="number" min="0" value={form.stock_quantity} onChange={(e) => update('stock_quantity', e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="threshold">Low Stock Threshold</Label>
            <Input id="threshold" type="number" min="0" value={form.low_stock_threshold} onChange={(e) => update('low_stock_threshold', e.target.value)} />
          </div>
          <div className="col-span-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" value={form.description} onChange={(e) => update('description', e.target.value)} rows={3} />
          </div>
          {product && (
            <div className="col-span-2 flex items-center gap-2">
              <input
                type="checkbox"
                id="is_active"
                checked={form.is_active}
                onChange={(e) => update('is_active', e.target.checked)}
                className="rounded border-input"
              />
              <Label htmlFor="is_active">Active (visible in catalog)</Label>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : product ? 'Update' : 'Create'}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  )
}

function getInitialForm() {
  return {
    name: '',
    sku: '',
    category: '',
    description: '',
    unit: 'kg',
    price_per_unit: '',
    stock_quantity: 0,
    low_stock_threshold: 10,
    is_active: true,
  }
}
