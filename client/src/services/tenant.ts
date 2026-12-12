import { api } from '@/services/http'
import type {
  Business,
  AnalyticsSummary,
  Conversation,
  ConversationMessage,
  DashboardData,
  Employee,
  Enquiry,
  KnowledgeItem,
} from '@/types/tenant'
import type { AuthUserDto } from '@/services/auth'

export const tenantApi = {
  onboard(payload: {
    name: string
    industry: 'hotel' | 'restaurant'
    location: string
    contactEmail: string
    phone: string
    hours: string
    timezone?: string
    websiteUrl?: string
  }) {
    return api.post<{ business: Business; user: AuthUserDto }>('/business', payload)
  },
  getBusiness() {
    return api.get<{ business: Business }>('/business')
  },
  updateBusiness(payload: Partial<Omit<Business, 'id' | 'publicKey' | 'plan' | 'subscriptionStatus'>>) {
    return api.put<{ business: Business }>('/business', payload)
  },
  getEmployee() {
    return api.get<{ employee: Employee }>('/employee')
  },
  updateEmployee(payload: Partial<Employee>) {
    return api.put<{ employee: Employee }>('/employee', payload)
  },
  listKnowledge(type?: KnowledgeItem['type']) {
    return api.get<{ items: KnowledgeItem[] }>('/knowledge', { params: type ? { type } : undefined })
  },
  createKnowledge(payload: Pick<KnowledgeItem, 'type' | 'title' | 'content'>) {
    return api.post<{ item: KnowledgeItem }>('/knowledge', payload)
  },
  updateKnowledge(id: string, payload: Partial<Pick<KnowledgeItem, 'type' | 'title' | 'content'>>) {
    return api.put<{ item: KnowledgeItem }>(`/knowledge/${id}`, payload)
  },
  deleteKnowledge(id: string) {
    return api.delete<{ ok: true }>(`/knowledge/${id}`)
  },
  dashboard() {
    return api.get<DashboardData>('/dashboard')
  },
  conversations(channel?: Conversation['channel']) {
    return api.get<{ conversations: Conversation[] }>('/conversations', {
      params: channel ? { channel } : undefined,
    })
  },
  conversation(id: string) {
    return api.get<{ conversation: Conversation; messages: ConversationMessage[] }>(
      `/conversations/${id}`,
    )
  },
  analytics() {
    return api.get<AnalyticsSummary>('/analytics/summary')
  },
  enquiries() {
    return api.get<{ enquiries: Enquiry[] }>('/enquiries')
  },
  updateEnquiry(id: string, status: Enquiry['status']) {
    return api.put<{ enquiry: Enquiry }>(`/enquiries/${id}`, { status })
  },
  createCheckout() {
    return api.post<{ url: string }>('/billing/checkout')
  },
  createPortal() {
    return api.post<{ url: string }>('/billing/portal')
  },
  syncCheckout(sessionId: string) {
    return api.post<{ business: Business; synced: boolean; reason?: string }>('/billing/sync', {
      sessionId,
    })
  },
}
