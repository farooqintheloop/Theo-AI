import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/services/http'
import { tenantApi } from '@/services/tenant'

export function BillingSuccessPage() {
  const [params] = useSearchParams()
  const sessionId = params.get('session_id') ?? ''
  const [message, setMessage] = useState('Confirming your payment with Stripe…')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!sessionId) {
      setError('Missing checkout session.')
      return
    }
    tenantApi
      .syncCheckout(sessionId)
      .then((response) => {
        if (response.data.synced) {
          setMessage('Payment confirmed. Your AI receptionist is on.')
        } else {
          setMessage(
            'Stripe has not marked this payment complete yet. If you paid, wait a moment and refresh the dashboard.',
          )
        }
      })
      .catch((syncError) => setError(getApiErrorMessage(syncError, 'Could not confirm payment')))
  }, [sessionId])

  return (
    <div className="mx-auto max-w-lg space-y-4 px-4 py-16">
      <h1 className="text-2xl font-bold">Billing</h1>
      {error ? <p className="text-sm text-red-500">{error}</p> : <p className="text-sm text-theo-muted">{message}</p>}
      <Link to="/dashboard">
        <Button variant="bar">Back to dashboard</Button>
      </Link>
    </div>
  )
}
