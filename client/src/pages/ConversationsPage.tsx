import { Mail, Phone } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { cn } from '@/lib/cn'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/services/http'
import { tenantApi } from '@/services/tenant'
import type { Conversation, ConversationMessage, Enquiry } from '@/types/tenant'

const tabs = ['All', 'web', 'phone', 'email', 'enquiries'] as const

function channelLabel(channel: Conversation['channel']) {
  if (channel === 'email') return 'Emails'
  if (channel === 'phone') return 'Calls'
  return 'Messages'
}

export function ConversationsPage() {
  const [tab, setTab] = useState<(typeof tabs)[number]>('All')
  const [query, setQuery] = useState('')
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [enquiries, setEnquiries] = useState<Enquiry[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ConversationMessage[]>([])
  const [error, setError] = useState<string | null>(null)

  function reload() {
    Promise.all([tenantApi.conversations(), tenantApi.enquiries()])
      .then(([conversationResponse, enquiryResponse]) => {
        setConversations(conversationResponse.data.conversations)
        setEnquiries(enquiryResponse.data.enquiries)
      })
      .catch((loadError) => setError(getApiErrorMessage(loadError, 'Could not load inbox')))
  }

  useEffect(() => {
    reload()
  }, [])

  useEffect(() => {
    if (!selectedId) {
      setMessages([])
      return
    }
    tenantApi
      .conversation(selectedId)
      .then((response) => setMessages(response.data.messages))
      .catch((loadError) => setError(getApiErrorMessage(loadError, 'Could not load messages')))
  }, [selectedId])

  const visible = useMemo(() => {
    return conversations.filter((item) => {
      const matchTab = tab === 'All' || tab === 'enquiries' || item.channel === tab
      const matchQuery = `${item.visitorName} ${item.lastMessage}`
        .toLowerCase()
        .includes(query.toLowerCase())
      return matchTab && matchQuery
    })
  }, [conversations, tab, query])

  const visibleEnquiries = useMemo(() => {
    return enquiries.filter((item) =>
      `${item.customerName} ${item.contact} ${item.details}`.toLowerCase().includes(query.toLowerCase()),
    )
  }, [enquiries, query])

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Conversations</h1>
        <p className="text-sm text-theo-muted">History, transcripts, and booking enquiries</p>
      </div>

      <label className="relative block">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search transcripts"
          className="h-11 w-full rounded-xl bg-white px-4 text-sm outline-none focus:ring-4 focus:ring-theo/15"
        />
      </label>

      <div className="grid grid-cols-5 gap-1 rounded-full bg-zinc-200/60 p-1">
        {tabs.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={cn(
              'rounded-full py-2 text-[11px] font-semibold sm:text-sm',
              tab === item ? 'bg-zinc-300 text-theo-ink' : 'text-theo-muted',
            )}
          >
            {item === 'All' ? 'All' : item === 'enquiries' ? 'Enquiries' : channelLabel(item as Conversation['channel'])}
          </button>
        ))}
      </div>

      {error ? <p className="text-sm text-red-500">{error}</p> : null}

      {tab === 'enquiries' ? (
        <ul className="space-y-3">
          {visibleEnquiries.map((item) => (
            <li key={item.id} className="rounded-2xl bg-white px-4 py-3 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{item.customerName || 'Guest'}</p>
                  <p className="text-xs text-theo-muted">{item.contact}</p>
                </div>
                <span className="text-xs font-medium text-theo">{item.status}</span>
              </div>
              <p className="mt-2 text-sm text-theo-muted">{item.details}</p>
              {item.status === 'new' ? (
                <Button
                  className="mt-3 h-9 w-auto rounded-full px-4"
                  onClick={() => {
                    void tenantApi.updateEnquiry(item.id, 'handled').then(reload)
                  }}
                >
                  Mark handled
                </Button>
              ) : null}
            </li>
          ))}
          {visibleEnquiries.length === 0 ? (
            <p className="py-8 text-center text-sm text-theo-muted">No booking enquiries yet.</p>
          ) : null}
        </ul>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <h2 className="mb-3 text-sm font-medium text-theo-muted">Recent Activity</h2>
            <ul className="space-y-3">
              {visible.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={cn(
                      'flex w-full items-start gap-3 rounded-2xl bg-white px-4 py-3 text-left shadow-sm',
                      selectedId === item.id && 'ring-2 ring-theo/30',
                    )}
                  >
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
                          {item.lastMessageAt ? new Date(item.lastMessageAt).toLocaleString() : ''}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-sm text-theo-muted">
                        {item.lastMessage || 'No messages yet'}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
            {visible.length === 0 ? (
              <p className="py-8 text-center text-sm text-theo-muted">No conversations in this view.</p>
            ) : null}
          </div>
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <h2 className="text-sm font-semibold">Transcript</h2>
            {selectedId ? (
              <ul className="mt-3 space-y-2">
                {messages.map((item) => (
                  <li
                    key={item.id}
                    className={cn(
                      'max-w-[90%] rounded-2xl px-3 py-2 text-sm',
                      item.role === 'assistant'
                        ? 'bg-theo-soft'
                        : 'ml-auto bg-theo text-white',
                    )}
                  >
                    {item.content}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-theo-muted">Select a conversation to read the history.</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
