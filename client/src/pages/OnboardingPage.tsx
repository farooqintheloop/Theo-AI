import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useAuth } from '@/hooks/useAuth'
import { getApiErrorMessage } from '@/services/http'
import { tenantApi } from '@/services/tenant'

const industries = [
  { value: 'hotel', label: 'Hotel' },
  { value: 'restaurant', label: 'Restaurant' },
] as const

export function OnboardingPage() {
  const { setSessionUser } = useAuth()
  const navigate = useNavigate()
  const [industry, setIndustry] = useState<'hotel' | 'restaurant'>('hotel')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  return (
    <div className="mx-auto flex min-h-svh max-w-xl flex-col bg-[#f4f2f7] px-5 py-8">
      <p className="text-xs font-semibold tracking-[0.18em] text-theo uppercase">
        Business onboarding
      </p>
      <h1 className="mt-2 text-2xl font-bold">Business Information</h1>
      <form
        className="mt-6 space-y-3"
        onSubmit={async (event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          setError(null)
          setSubmitting(true)
          try {
            const response = await tenantApi.onboard({
              name: String(form.get('name') ?? '').trim(),
              industry,
              location: String(form.get('location') ?? '').trim(),
              contactEmail: String(form.get('contactEmail') ?? '').trim(),
              phone: String(form.get('phone') ?? '').trim(),
              hours: String(form.get('hours') ?? '').trim(),
            })
            setSessionUser(response.data.user)
            navigate('/dashboard')
          } catch (submitError) {
            setError(getApiErrorMessage(submitError, 'Could not save your business'))
          } finally {
            setSubmitting(false)
          }
        }}
      >
        <Input name="name" placeholder="Business name" required />
        <div className="grid grid-cols-2 gap-2">
          {industries.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setIndustry(item.value)}
              className={`h-11 rounded-xl text-sm font-medium ${
                industry === item.value ? 'bg-theo text-white' : 'bg-white text-theo-muted'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <Input name="location" placeholder="City / location" />
        <Input name="contactEmail" placeholder="Contact email" type="email" />
        <Input name="phone" placeholder="Phone" />
        <Input name="hours" placeholder="Opening hours" />
        {error ? <p className="text-sm text-red-500">{error}</p> : null}
        <div className="pt-4">
          <Button variant="bar" type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : 'Continue to dashboard'}
          </Button>
        </div>
      </form>
    </div>
  )
}
