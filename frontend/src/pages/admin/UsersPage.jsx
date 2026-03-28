import { useEffect, useState } from 'react'
import { adminApi } from '@/api/admin'
import { Badge } from '@/components/ui/badge'
import { Select } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Loader2, Search, Check, X } from 'lucide-react'

const ROLE_BADGE = {
  admin: 'default',
  sales_rep: 'warning',
  customer: 'secondary',
}

const ROLE_OPTIONS = [
  { value: 'admin', label: 'Admin' },
  { value: 'sales_rep', label: 'Sales Rep' },
  { value: 'customer', label: 'Customer' },
]

export default function UsersPage() {
  const [users, setUsers] = useState([])
  const [salesReps, setSalesReps] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editValues, setEditValues] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [usersRes, repsRes] = await Promise.all([
          adminApi.getUsers(),
          adminApi.getSalesReps(),
        ])
        setUsers(usersRes.data)
        setSalesReps(repsRes.data)
      } catch {
        setError('Failed to load users.')
      } finally {
        setIsLoading(false)
      }
    }
    fetchData()
  }, [])

  const startEdit = (user) => {
    setEditingId(user.id)
    setEditValues({
      role: user.role,
      assigned_sales_rep: user.assigned_sales_rep,
    })
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditValues({})
  }

  const saveEdit = async (userId) => {
    setSaving(true)
    try {
      const payload = { ...editValues }
      if (payload.assigned_sales_rep === '') {
        payload.assigned_sales_rep = null
      }
      const { data: updated } = await adminApi.updateUser(userId, payload)
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, ...updated } : u))
      )
      // Refresh sales reps list in case a role changed
      const { data: reps } = await adminApi.getSalesReps()
      setSalesReps(reps)
      setEditingId(null)
    } catch (err) {
      const detail = err.response?.data
      alert(typeof detail === 'string' ? detail : JSON.stringify(detail))
    } finally {
      setSaving(false)
    }
  }

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      !search ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      `${u.first_name} ${u.last_name}`.toLowerCase().includes(search.toLowerCase())
    const matchesRole = !roleFilter || u.role === roleFilter
    return matchesSearch && matchesRole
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
        <h2 className="text-2xl font-bold">User Management</h2>
        <p className="text-sm text-muted-foreground mt-1">{users.length} users</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
          <Input
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="w-40"
        >
          <option value="">All Roles</option>
          {ROLE_OPTIONS.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </Select>
      </div>

      {/* Table */}
      <div className="border rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="text-left font-medium px-4 py-3">Name</th>
              <th className="text-left font-medium px-4 py-3">Email</th>
              <th className="text-left font-medium px-4 py-3">Role</th>
              <th className="text-left font-medium px-4 py-3">Sales Rep</th>
              <th className="text-left font-medium px-4 py-3">Joined</th>
              <th className="text-right font-medium px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((user) => {
              const isEditing = editingId === user.id
              return (
                <tr key={user.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-medium">
                    {user.first_name} {user.last_name}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{user.email}</td>
                  <td className="px-4 py-3">
                    {isEditing ? (
                      <Select
                        value={editValues.role}
                        onChange={(e) =>
                          setEditValues((v) => ({
                            ...v,
                            role: e.target.value,
                            // Clear sales rep if not customer
                            assigned_sales_rep: e.target.value !== 'customer' ? null : v.assigned_sales_rep,
                          }))
                        }
                        className="w-32 h-8 text-xs"
                      >
                        {ROLE_OPTIONS.map((r) => (
                          <option key={r.value} value={r.value}>{r.label}</option>
                        ))}
                      </Select>
                    ) : (
                      <Badge variant={ROLE_BADGE[user.role]}>{user.role.replace('_', ' ')}</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {isEditing && editValues.role === 'customer' ? (
                      <Select
                        value={editValues.assigned_sales_rep || ''}
                        onChange={(e) =>
                          setEditValues((v) => ({
                            ...v,
                            assigned_sales_rep: e.target.value ? Number(e.target.value) : null,
                          }))
                        }
                        className="w-40 h-8 text-xs"
                      >
                        <option value="">None</option>
                        {salesReps.map((rep) => (
                          <option key={rep.id} value={rep.id}>
                            {rep.first_name} {rep.last_name}
                          </option>
                        ))}
                      </Select>
                    ) : (
                      user.assigned_sales_rep_name || '—'
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {new Date(user.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {isEditing ? (
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => saveEdit(user.id)}
                          disabled={saving}
                          className="p-1.5 rounded-md hover:bg-emerald-100 text-emerald-600 transition-colors"
                        >
                          {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="p-1.5 rounded-md hover:bg-red-100 text-red-600 transition-colors"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => startEdit(user)}
                        className="text-xs text-primary hover:underline"
                      >
                        Edit
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-8 text-muted-foreground">
                  No users found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
