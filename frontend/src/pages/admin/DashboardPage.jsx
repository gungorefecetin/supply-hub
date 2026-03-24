import { useAuth } from '@/hooks/useAuth'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function AdminDashboard() {
  const { user } = useAuth()

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Admin Dashboard</h2>
      <Card>
        <CardHeader>
          <CardTitle>Welcome, {user?.first_name}!</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            You have full access to manage products, users, and orders.
            Analytics and management tools are coming soon.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
