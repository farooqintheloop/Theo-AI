const BOOKING_RE =
  /\b(book|booking|reserve|reservation|table|room|stay|check[- ]?in|enquiry|inquiry|leave a message)\b/i
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i
const PHONE_RE = /(?:\+?\d[\d\s().-]{7,}\d)/
const NAME_RE = /(?:my name is|i am|i'm|this is)\s+([A-Za-z][A-Za-z .'-]{1,60})/i

export type CapturedEnquiry = {
  customerName: string
  contact: string
  type: 'general' | 'booking request'
  details: string
}

export function looksLikeBooking(text: string) {
  return BOOKING_RE.test(text)
}

export function extractContact(text: string) {
  const email = text.match(EMAIL_RE)?.[0]
  const phone = text.match(PHONE_RE)?.[0]
  return email || phone?.replace(/\s+/g, ' ').trim() || ''
}

export function extractName(text: string, fallback = '') {
  const match = text.match(NAME_RE)
  if (!match?.[1]) return fallback
  return match[1].replace(/[.?!].*$/, '').trim()
}

export function parseEnquiryLine(reply: string): CapturedEnquiry | null {
  const marker = reply.lastIndexOf('ENQUIRY')
  if (marker === -1) return null
  const jsonPart = reply.slice(marker + 'ENQUIRY'.length).trim()
  const start = jsonPart.indexOf('{')
  const end = jsonPart.lastIndexOf('}')
  if (start === -1 || end <= start) return null
  try {
    const parsed = JSON.parse(jsonPart.slice(start, end + 1)) as Partial<CapturedEnquiry>
    if (!parsed.contact || !parsed.details) return null
    return {
      customerName: String(parsed.customerName || '').trim(),
      contact: String(parsed.contact).trim(),
      type: parsed.type === 'general' ? 'general' : 'booking request',
      details: String(parsed.details).trim(),
    }
  } catch {
    return null
  }
}

export function stripEnquiryLine(reply: string) {
  return reply.replace(/\n?ENQUIRY\s*\{[\s\S]*\}$/m, '').trim()
}

export function captureFromTranscript(texts: string[], visitorName = ''): CapturedEnquiry | null {
  const combined = texts.join('\n')
  if (!looksLikeBooking(combined)) return null
  const contact = extractContact(combined)
  if (!contact) return null
  const customerName = extractName(combined, visitorName)
  return {
    customerName,
    contact,
    type: 'booking request',
    details: texts.filter(Boolean).slice(-4).join('\n').slice(0, 2000),
  }
}
