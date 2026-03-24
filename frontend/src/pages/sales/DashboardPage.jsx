import { useAuth } from '@/hooks/useAuth'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function SalesDashboard() {
  const { user } = useAuth()

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Sales Dashboard</h2>
      <Card>
        <CardHeader>
          <CardTitle>Welcome, {user?.first_name}!</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Your order pipeline and customer list will appear here.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
