import { Bell, CheckCircle2, Copy, MessageSquare, Phone } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { ChatWidget } from '@/components/widget/ChatWidget'
import { useAuth } from '@/hooks/useAuth'
import { getApiErrorMessage } from '@/services/http'
import { tenantApi } from '@/services/tenant'
import type { AnalyticsSummary, DashboardData } from '@/types/tenant'

function formatDay(date = new Date()) {
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

export function DashboardPage() {
  const { user } = useAuth()
  const [data, setData] = useState<DashboardData | null>(null)
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [billingBusy, setBillingBusy] = useState(false)

  useEffect(() => {
    Promise.all([tenantApi.dashboard(), tenantApi.analytics()])
      .then(([dashboard, summary]) => {
        setData(dashboard.data)
        setAnalytics(summary.data)
      })
      .catch((loadError) => setError(getApiErrorMessage(loadError, 'Could not load dashboard')))
  }, [])

  const greetingName = data?.business.name ?? user?.email ?? 'there'
  const employee = data?.employee
  const inactive = data?.business.subscriptionStatus !== 'active'
  const maxDay = Math.max(
    1,
    ...(analytics?.conversationsLast7Days.map((item) => item.count) ?? [1]),
  )

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Welcome back, {greetingName}</h1>
          <p className="mt-1 text-sm text-theo-muted">{formatDay()}</p>
        </div>
        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-theo-ink shadow-sm"
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5" />
        </button>
      </div>

      {error ? <p className="text-sm text-red-500">{error}</p> : null}
      {inactive ? (
        <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Service is off until the Basic subscription is paid. The widget will not answer.
        </p>
      ) : (
        <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Basic plan is active. Visitors can chat with your receptionist.
        </p>
      )}

      <div className="flex flex-col gap-2">
        {inactive ? (
          <Button
            variant="bar"
            disabled={billingBusy}
            onClick={() => {
              setBillingBusy(true)
              tenantApi
                .createCheckout()
                .then((response) => {
                  window.location.href = response.data.url
                })
                .catch((billingError) => {
                  setError(getApiErrorMessage(billingError, 'Could not start checkout'))
                  setBillingBusy(false)
                })
            }}
          >
            {billingBusy ? 'Opening Stripe…' : 'Subscribe to Basic'}
          </Button>
        ) : (
          <Button
            variant="bar"
            disabled={billingBusy}
            onClick={() => {
              setBillingBusy(true)
              tenantApi
                .createPortal()
                .then((response) => {
                  window.location.href = response.data.url
                })
                .catch((billingError) => {
                  setError(getApiErrorMessage(billingError, 'Could not open billing portal'))
                  setBillingBusy(false)
                })
            }}
          >
            {billingBusy ? 'Opening Stripe…' : 'Manage billing'}
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <Phone className="h-4 w-4 text-theo-muted" />
          <p className="mt-6 text-3xl font-bold">{analytics?.conversationCount ?? data?.stats.conversationCount ?? '—'}</p>
          <p className="text-sm text-theo-muted">Conversations</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <CheckCircle2 className="h-4 w-4 text-theo-muted" />
          <p className="mt-6 text-3xl font-bold">{analytics?.enquiryCount ?? data?.stats.enquiryCount ?? '—'}</p>
          <p className="text-sm text-theo-muted">Enquiries</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <MessageSquare className="h-4 w-4 text-theo-muted" />
          <p className="mt-6 text-3xl font-bold">{analytics?.messagesToday ?? '—'}</p>
          <p className="text-sm text-theo-muted">Messages today</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <CheckCircle2 className="h-4 w-4 text-theo-muted" />
          <p className="mt-6 text-3xl font-bold">{analytics?.bookingRequestCount ?? data?.stats.bookingRequestCount ?? '—'}</p>
          <p className="text-sm text-theo-muted">Booking requests</p>
        </div>
      </div>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold">Conversations last 7 days</h2>
        <div className="mt-4 flex h-24 items-end gap-2">
          {(analytics?.conversationsLast7Days ?? []).map((item) => (
            <div key={item.date} className="flex flex-1 flex-col items-center gap-1">
              <div
                className="w-full rounded-t-md bg-theo/80"
                style={{ height: `${Math.max(8, (item.count / maxDay) * 100)}%` }}
                title={`${item.date}: ${item.count}`}
              />
              <span className="text-[10px] text-theo-muted">{item.date.slice(5)}</span>
            </div>
          ))}
        </div>
      </section>

      <Link to="/employee">
        <Button variant="bar">Manage AI Staff</Button>
      </Link>

      <section className="rounded-2xl bg-white p-2 shadow-sm">
        <div className="flex items-center justify-between px-3 py-2">
          <h2 className="text-sm font-semibold">Active AI Employees</h2>
          <Link to="/employee" className="text-xs font-semibold text-theo">
            Edit
          </Link>
        </div>
        {employee ? (
          <ul>
            <li className="flex items-center gap-3 border-t border-zinc-100 px-3 py-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-theo-soft text-xs font-bold text-theo">
                AI
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{employee.name}</p>
                <p className="text-xs text-theo-muted">{data?.business.industry}</p>
              </div>
              <span className="text-xs font-medium text-emerald-600">
                {employee.enabled ? 'Online' : 'Offline'}
              </span>
            </li>
          </ul>
        ) : (
          <p className="px-3 py-4 text-sm text-theo-muted">No employee yet.</p>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl bg-theo p-5 text-white shadow-sm">
        <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-white/70">
          Website widget
        </p>
        <p className="mt-2 text-sm text-white/80">
          Paste this script on your hotel or restaurant site. Visitors chat without logging in.
        </p>
        {data?.embedSnippet ? (
          <pre className="mt-3 overflow-x-auto rounded-xl bg-black/20 p-3 text-[10px] whitespace-pre-wrap">
            {data.embedSnippet}
          </pre>
        ) : null}
        <button
          type="button"
          className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-2 text-xs font-semibold"
          onClick={() => {
            if (!data?.embedSnippet) return
            void navigator.clipboard.writeText(data.embedSnippet).then(() => {
              setCopied(true)
              setTimeout(() => setCopied(false), 1500)
            })
          }}
        >
          <Copy className="h-3.5 w-3.5" />
          {copied ? 'Copied' : 'Copy snippet'}
        </button>
      </section>

      {data?.business.publicKey ? (
        <section>
          <h2 className="mb-3 text-sm font-semibold">Widget preview</h2>
          <ChatWidget
            publicKey={data.business.publicKey}
            employeeName={employee?.name}
            hotelName={data.business.name}
          />
        </section>
      ) : null}

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold">Recent Activity</h2>
        <ul className="mt-3 space-y-3">
          {(data?.recentConversations ?? []).map((item) => (
            <li key={item.id} className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-full bg-theo-soft text-theo">
                <Phone className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="text-sm font-medium">{item.visitorName || 'Website visitor'}</p>
                <p className="text-xs text-theo-muted">{item.lastMessage || 'No messages yet'}</p>
              </div>
            </li>
          ))}
          {(data?.recentEnquiries ?? []).map((item) => (
            <li key={item.id} className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-full bg-theo-soft text-theo">
                <CheckCircle2 className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="text-sm font-medium">{item.customerName || 'Enquiry'}</p>
                <p className="text-xs text-theo-muted">{item.details || item.type}</p>
              </div>
            </li>
          ))}
        </ul>
        {!data?.recentConversations.length && !data?.recentEnquiries.length ? (
          <p className="mt-3 text-sm text-theo-muted">
            No conversations yet. They will appear here when visitors use the widget.
          </p>
        ) : null}
      </section>
    </div>
  )
}
