export type Industry = 'hotel' | 'restaurant'

export type Business = {
  id: string
  name: string
  industry: Industry
  location: string
  contactEmail: string
  phone: string
  hours: string
  timezone: string
  websiteUrl: string
  publicKey: string
  plan: 'basic'
  subscriptionStatus: 'inactive' | 'active' | 'past_due' | 'canceled'
  embedSnippet?: string
}

export type Employee = {
  id: string
  businessId: string
  name: string
  personality: string
  responsibilities: string
  instructions: string
  voice: string
  skills: string[]
  enabled: boolean
}

export type KnowledgeItem = {
  id: string
  businessId: string
  type: 'faq' | 'service' | 'policy' | 'menu' | 'room'
  title: string
  content: string
}

export type Conversation = {
  id: string
  businessId: string
  channel: 'web' | 'phone' | 'email'
  visitorName: string
  lastMessage: string
  lastMessageAt: string
}

export type ConversationMessage = {
  id: string
  role: 'customer' | 'assistant'
  content: string
  createdAt: string
}

export type AnalyticsSummary = {
  conversationCount: number
  messageCount: number
  customerMessageCount: number
  enquiryCount: number
  bookingRequestCount: number
  handledEnquiryCount: number
  newEnquiryCount: number
  messagesToday: number
  conversationsLast7Days: { date: string; count: number }[]
  enquiriesLast7Days: { date: string; count: number }[]
}

export type Enquiry = {
  id: string
  customerName: string
  contact: string
  type: 'general' | 'booking request'
  details: string
  status: 'new' | 'handled'
  createdAt: string
}

export type DashboardData = {
  business: Business
  employee: Employee | null
  stats: {
    conversationCount: number
    enquiryCount: number
    handledEnquiryCount: number
    knowledgeCount: number
    bookingRequestCount?: number
    newEnquiryCount?: number
    messageCount?: number
  }
  embedSnippet: string
  recentConversations: Conversation[]
  recentEnquiries: Enquiry[]
}
