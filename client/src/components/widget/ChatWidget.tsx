import { Send } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { publicChatApi } from '@/services/publicChat'

type ChatMessage = {
  role: 'assistant' | 'customer'
  text: string
}

type ChatWidgetProps = {
  publicKey?: string
  employeeName?: string
  hotelName?: string
  greeting?: string
}

function visitorIdFor(publicKey: string) {
  const key = `theo_preview_visitor_${publicKey}`
  const existing = localStorage.getItem(key)
  if (existing) return existing
  const created = `v_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`
  localStorage.setItem(key, created)
  return created
}

export function ChatWidget({
  publicKey,
  employeeName = 'Sophia',
  hotelName = 'Grand Plaza',
  greeting,
}: ChatWidgetProps) {
  const opening =
    greeting ?? `Hi, I am ${employeeName}. Welcome to ${hotelName}. How can I help with your stay?`

  const [messages, setMessages] = useState<ChatMessage[]>([{ role: 'assistant', text: opening }])
  const [draft, setDraft] = useState('')
  const [conversationId, setConversationId] = useState<string>()
  const [sending, setSending] = useState(false)
  const [liveName, setLiveName] = useState(employeeName)
  const [liveHotel, setLiveHotel] = useState(hotelName)
  const [online, setOnline] = useState(true)

  useEffect(() => {
    if (!publicKey) {
      setMessages([{ role: 'assistant', text: opening }])
      return
    }
    const visitorId = visitorIdFor(publicKey)
    publicChatApi
      .config(publicKey, visitorId)
      .then((config) => {
        setLiveName(config.employeeName)
        setLiveHotel(config.businessName)
        setOnline(config.enabled)
        if (config.history.length) {
          setMessages(config.history.map((item) => ({ role: item.role, text: item.content })))
        } else {
          setMessages([{ role: 'assistant', text: config.greeting }])
        }
      })
      .catch(() => {
        setOnline(false)
        setMessages([{ role: 'assistant', text: 'Chat is unavailable right now.' }])
      })
  }, [publicKey, opening])

  async function send() {
    const text = draft.trim()
    if (!text || sending) return
    setDraft('')
    setMessages((current) => [...current, { role: 'customer', text }])
    if (!publicKey) {
      setMessages((current) => [
        ...current,
        {
          role: 'assistant',
          text: `Thanks — ${liveName} will pass this enquiry to ${liveHotel}.`,
        },
      ])
      return
    }
    setSending(true)
    try {
      const response = await publicChatApi.chat({
        publicKey,
        visitorId: visitorIdFor(publicKey),
        conversationId,
        message: text,
      })
      setConversationId(response.conversationId)
      setMessages((current) => [...current, { role: 'assistant', text: response.reply }])
    } catch (error) {
      const message =
        error && typeof error === 'object' && 'message' in error
          ? String((error as { message: string }).message)
          : 'Sorry, I could not send that.'
      setMessages((current) => [...current, { role: 'assistant', text: message }])
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="flex h-[420px] flex-col overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-xl md:h-[480px]">
      <div className="bg-theo px-5 py-4 text-white">
        <p className="text-sm font-semibold">{liveName}</p>
        <p className="text-xs text-white/80">
          {liveHotel} receptionist {online ? '' : '· offline'}
        </p>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={
              message.role === 'assistant'
                ? 'max-w-[85%] rounded-2xl rounded-tl-sm bg-theo-soft px-3 py-2 text-sm'
                : 'ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-theo px-3 py-2 text-sm text-white'
            }
          >
            {message.text}
          </div>
        ))}
      </div>
      <form
        className="flex gap-2 border-t border-zinc-100 p-3"
        onSubmit={(event) => {
          event.preventDefault()
          void send()
        }}
      >
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Ask about hours, rooms or bookings"
          disabled={!online && Boolean(publicKey)}
          className="h-11 flex-1 rounded-full border border-zinc-200 px-4 text-sm outline-none focus:border-theo"
        />
        <Button
          type="submit"
          aria-label="Send message"
          disabled={sending || (!online && Boolean(publicKey))}
          className="h-11 w-11 shrink-0 rounded-full p-0"
        >
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  )
}
