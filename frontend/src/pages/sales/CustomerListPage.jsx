import { useEffect, useState } from 'react'
import { ordersApi } from '@/api/orders'
import { Input } from '@/components/ui/input'
import { Loader2, Search, Users } from 'lucide-react'

export default function CustomerListPage() {
  const [customers, setCustomers] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const { data } = await ordersApi.customers()
        setCustomers(data)
      } catch {
        setError('Failed to load customers.')
      } finally {
        setIsLoading(false)
      }
    }
    fetchCustomers()
  }, [])

  const filtered = customers.filter((c) => {
    if (!search) return true
    const term = search.toLowerCase()
    return (
      c.email.toLowerCase().includes(term) ||
      `${c.first_name} ${c.last_name}`.toLowerCase().includes(term)
    )
  })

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
        <h2 className="text-2xl font-bold">My Customers</h2>
        <p className="text-sm text-muted-foreground mt-1">
          {customers.length} assigned customer{customers.length !== 1 ? 's' : ''}
        </p>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
        <Input
          placeholder="Search customers..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16">
          <Users className="mx-auto mb-3 text-muted-foreground" size={40} />
          <p className="text-muted-foreground">
            {search ? 'No customers match your search.' : 'No customers assigned to you yet.'}
          </p>
        </div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="text-left font-medium px-4 py-3">Name</th>
                <th className="text-left font-medium px-4 py-3">Email</th>
                <th className="text-left font-medium px-4 py-3">Orders</th>
                <th className="text-left font-medium px-4 py-3">Total Spent</th>
                <th className="text-left font-medium px-4 py-3">Last Order</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((customer) => (
                <tr key={customer.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-medium">
                    {customer.first_name} {customer.last_name}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{customer.email}</td>
                  <td className="px-4 py-3">{customer.order_count}</td>
                  <td className="px-4 py-3 font-medium">
                    ${Number(customer.total_spent).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {customer.last_order_date
                      ? new Date(customer.last_order_date).toLocaleDateString()
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
