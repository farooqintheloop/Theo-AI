import { Bell, CheckCircle2, Phone } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/hooks/useAuth'
import { getApiErrorMessage } from '@/services/http'
import { tenantApi } from '@/services/tenant'
import type { DashboardData } from '@/types/tenant'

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
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    tenantApi
      .dashboard()
      .then((response) => setData(response.data))
      .catch((loadError) => setError(getApiErrorMessage(loadError, 'Could not load dashboard')))
  }, [])

  const greetingName = data?.business.name ?? user?.email ?? 'there'
  const employee = data?.employee
  const inactive = data?.business.subscriptionStatus !== 'active'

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
          Service is off until the Basic subscription is active.
        </p>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <Phone className="h-4 w-4 text-theo-muted" />
          <p className="mt-6 text-3xl font-bold">{data?.stats.conversationCount ?? '—'}</p>
          <p className="text-sm text-theo-muted">Conversations</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <CheckCircle2 className="h-4 w-4 text-theo-muted" />
          <p className="mt-6 text-3xl font-bold">{data?.stats.enquiryCount ?? '—'}</p>
          <p className="text-sm text-theo-muted">Enquiries</p>
        </div>
      </div>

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
          Current Plan
        </p>
        <div className="mt-1 flex items-center justify-between">
          <p className="text-xl font-bold capitalize">{data?.business.plan ?? 'basic'}</p>
        </div>
        <p className="mt-2 text-sm text-white/80">
          {data?.stats.knowledgeCount ?? 0} knowledge items · {data?.stats.handledEnquiryCount ?? 0}{' '}
          handled enquiries
        </p>
        {data?.embedSnippet ? (
          <pre className="mt-3 overflow-x-auto rounded-xl bg-black/20 p-3 text-[10px] whitespace-pre-wrap">
            {data.embedSnippet}
          </pre>
        ) : null}
      </section>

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
