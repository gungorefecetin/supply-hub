import { useAuth } from '@/hooks/useAuth'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function CustomerDashboard() {
  const { user } = useAuth()

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">My Dashboard</h2>
      <Card>
        <CardHeader>
          <CardTitle>Welcome, {user?.first_name}!</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Browse the catalog, place orders, and chat with our AI assistant.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
