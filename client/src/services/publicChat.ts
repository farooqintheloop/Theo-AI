import { api } from '@/services/http'

const apiOrigin = String(api.defaults.baseURL || '').replace(/\/api\/?$/, '')

export type PublicChatMessage = {
  role: 'assistant' | 'customer'
  content: string
}

export const publicChatApi = {
  origin: apiOrigin,
  async config(publicKey: string, visitorId: string, conversationId?: string) {
    const params = new URLSearchParams({ publicKey, visitorId })
    if (conversationId) params.set('conversationId', conversationId)
    const response = await fetch(`${apiOrigin}/api/public/widget-config?${params}`)
    const body = await response.json()
    if (!response.ok) throw body
    return body as {
      businessName: string
      employeeName: string
      greeting: string
      enabled: boolean
      history: PublicChatMessage[]
    }
  },
  async chat(payload: {
    publicKey: string
    visitorId: string
    conversationId?: string
    message: string
    visitorName?: string
  }) {
    const response = await fetch(`${apiOrigin}/api/public/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const body = await response.json()
    if (!response.ok) throw body
    return body as { conversationId: string; reply: string; enquiryCaptured: boolean }
  },
  async enquiry(payload: {
    publicKey: string
    visitorId: string
    conversationId?: string
    customerName: string
    contact: string
    details: string
  }) {
    const response = await fetch(`${apiOrigin}/api/public/enquiry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const body = await response.json()
    if (!response.ok) throw body
    return body as { conversationId: string; reply: string }
  },
}
