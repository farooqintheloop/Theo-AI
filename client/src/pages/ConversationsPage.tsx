import { Mail, Phone, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { cn } from '@/lib/cn'
import { getApiErrorMessage } from '@/services/http'
import { tenantApi } from '@/services/tenant'
import type { Conversation } from '@/types/tenant'

const tabs = ['All', 'web', 'phone', 'email'] as const

function channelLabel(channel: Conversation['channel']) {
  if (channel === 'email') return 'Emails'
  if (channel === 'phone') return 'Calls'
  return 'Messages'
}

export function ConversationsPage() {
  const [tab, setTab] = useState<(typeof tabs)[number]>('All')
  const [query, setQuery] = useState('')
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    tenantApi
      .conversations()
      .then((response) => setConversations(response.data.conversations))
      .catch((loadError) => setError(getApiErrorMessage(loadError, 'Could not load conversations')))
  }, [])

  const visible = useMemo(() => {
    return conversations.filter((item) => {
      const matchTab = tab === 'All' || item.channel === tab
      const matchQuery = `${item.visitorName} ${item.lastMessage}`
        .toLowerCase()
        .includes(query.toLowerCase())
      return matchTab && matchQuery
    })
  }, [conversations, tab, query])

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Conversations</h1>
        <p className="text-sm text-theo-muted">Unified inbox for your AI workforce</p>
      </div>

      <label className="relative block">
        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-theo-muted" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search transcripts"
          className="h-11 w-full rounded-xl bg-white pr-4 pl-10 text-sm outline-none focus:ring-4 focus:ring-theo/15"
        />
      </label>

      <div className="grid grid-cols-4 gap-1 rounded-full bg-zinc-200/60 p-1">
        {tabs.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={cn(
              'rounded-full py-2 text-xs font-semibold sm:text-sm',
              tab === item ? 'bg-zinc-300 text-theo-ink' : 'text-theo-muted',
            )}
          >
            {item === 'All' ? 'All' : channelLabel(item)}
          </button>
        ))}
      </div>

      {error ? <p className="text-sm text-red-500">{error}</p> : null}

      <div>
        <h2 className="mb-3 text-sm font-medium text-theo-muted">Recent Activity</h2>
        <ul className="space-y-3">
          {visible.map((item) => (
            <li key={item.id}>
              <div className="flex w-full items-start gap-3 rounded-2xl bg-white px-4 py-3 text-left shadow-sm">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#efeef3] text-theo-muted">
                  {item.channel === 'email' ? (
                    <Mail className="h-4 w-4" />
                  ) : (
                    <Phone className="h-4 w-4" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold">{item.visitorName || 'Website visitor'}</p>
                    <span className="shrink-0 text-xs text-theo-muted">
                      {item.lastMessageAt
                        ? new Date(item.lastMessageAt).toLocaleString()
                        : ''}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-sm text-theo-muted">
                    {item.lastMessage || 'No messages yet'}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
        {visible.length === 0 ? (
          <p className="py-8 text-center text-sm text-theo-muted">No conversations in this view.</p>
        ) : null}
      </div>
    </div>
  )
}
