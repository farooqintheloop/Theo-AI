import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'

export function BillingCancelPage() {
  return (
    <div className="mx-auto max-w-lg space-y-4 px-4 py-16">
      <h1 className="text-2xl font-bold">Checkout cancelled</h1>
      <p className="text-sm text-theo-muted">
        No payment was taken. Your receptionist stays off until the Basic plan is paid.
      </p>
      <Link to="/dashboard">
        <Button variant="bar">Back to dashboard</Button>
      </Link>
    </div>
  )
}
