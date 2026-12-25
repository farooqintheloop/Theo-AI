import { Lock } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Notice } from '@/components/ui/Notice'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useAuth } from '@/hooks/useAuth'
import { getApiErrorMessage } from '@/services/http'
import { tenantApi } from '@/services/tenant'
import type { Business } from '@/types/tenant'

export function BusinessSettingsPage() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [business, setBusiness] = useState<Business | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => {
    tenantApi
      .getBusiness()
      .then((response) => setBusiness(response.data.business))
      .catch((loadError) => setError(getApiErrorMessage(loadError, 'Could not load business')))
  }, [])

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setSaving(true)
    setError(null)
    setStatus(null)
    try {
      const response = await tenantApi.updateBusiness({
        name: String(form.get('name') ?? ''),
        location: String(form.get('location') ?? ''),
        contactEmail: String(form.get('contactEmail') ?? ''),
        phone: String(form.get('phone') ?? ''),
        hours: String(form.get('hours') ?? ''),
      })
      setBusiness(response.data.business)
      setStatus('Business details saved.')
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, 'Could not save business'))
    } finally {
      setSaving(false)
    }
  }

  if (!business && !error) {
    return <p className="text-sm text-theo-muted">Loading business…</p>
  }

  return (
    <form className="space-y-6" onSubmit={save}>
      <h1 className="text-2xl font-bold text-theo">Business Settings</h1>
      <Notice>These details belong to your tenant and are stored in MongoDB.</Notice>
      {error ? <p className="text-sm text-red-500">{error}</p> : null}
      {status ? <p className="text-sm text-emerald-600">{status}</p> : null}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Business information</h2>
        <Input name="name" placeholder="Business name" defaultValue={business?.name} required />
        <Input
          name="contactEmail"
          placeholder="Business email"
          type="email"
          defaultValue={business?.contactEmail}
        />
        <Input name="phone" placeholder="Business phone" defaultValue={business?.phone} />
        <Input name="location" placeholder="Business address" defaultValue={business?.location} />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Operating hours</h2>
        <Input name="hours" placeholder="Days and opening hours" defaultValue={business?.hours} />
      </section>

      <section className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold">Embeddable chat widget</h2>
        <p className="text-xs text-theo-muted">
          One-line script for your website. Stripe webhooks at{' '}
          <code>/api/webhooks/stripe</code> update subscription status; an inactive plan stops the
          widget from answering.
        </p>
        {business?.embedSnippet ? (
          <pre className="overflow-x-auto rounded-xl bg-[#f4f2f7] p-3 text-[11px] whitespace-pre-wrap">
            {business.embedSnippet}
          </pre>
        ) : null}
      </section>

      <Button variant="bar" type="submit" disabled={saving}>
        {saving ? 'Saving…' : 'Save Changes'}
      </Button>

      <section className="space-y-3 border-t border-zinc-200 pt-6">
        <h2 className="text-sm font-semibold">Account</h2>
        <Button
          type="button"
          variant="secondary"
          className="rounded-xl"
          disabled={loggingOut}
          onClick={() => {
            setLoggingOut(true)
            void logout()
              .then(() => navigate('/login'))
              .finally(() => setLoggingOut(false))
          }}
        >
          {loggingOut ? 'Logging out…' : 'Log out'}
        </Button>
        <Button
          type="button"
          variant="bar"
          disabled
          className="gap-2 opacity-60"
          title="Change password is not available yet"
        >
          <Lock className="h-4 w-4" />
          Change password
        </Button>
        <p className="text-xs text-theo-muted">Change password is locked for now.</p>
      </section>
    </form>
  )
}
