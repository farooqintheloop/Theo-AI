import type { Request, Response } from 'express'
import { Conversation } from '../models/Conversation.js'
import { Enquiry } from '../models/Enquiry.js'
import { Message } from '../models/Message.js'

function startOfUtcDay(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
}

function lastSevenDayKeys() {
  const keys: string[] = []
  const now = new Date()
  for (let i = 6; i >= 0; i -= 1) {
    const day = new Date(now)
    day.setUTCDate(now.getUTCDate() - i)
    keys.push(day.toISOString().slice(0, 10))
  }
  return keys
}

async function dailyCounts(
  model: typeof Conversation | typeof Enquiry,
  businessId: unknown,
  dateField: string,
  since: Date,
) {
  const rows = await model.aggregate<{ _id: string; count: number }>([
    { $match: { businessId, [dateField]: { $gte: since } } },
    {
      $group: {
        _id: {
          $dateToString: { format: '%Y-%m-%d', date: `$${dateField}`, timezone: 'UTC' },
        },
        count: { $sum: 1 },
      },
    },
  ])
  const map = new Map(rows.map((row) => [row._id, row.count]))
  return lastSevenDayKeys().map((date) => ({ date, count: map.get(date) ?? 0 }))
}

export async function getAnalyticsSummary(req: Request, res: Response) {
  const businessId = req.tenant!.businessId
  const today = startOfUtcDay(new Date())
  const weekAgo = new Date(today)
  weekAgo.setUTCDate(weekAgo.getUTCDate() - 6)

  const [
    conversationCount,
    messageCount,
    customerMessageCount,
    enquiryCount,
    bookingRequestCount,
    handledEnquiryCount,
    newEnquiryCount,
    messagesToday,
    conversationsLast7Days,
    enquiriesLast7Days,
  ] = await Promise.all([
    Conversation.countDocuments({ businessId }),
    Message.countDocuments({ businessId }),
    Message.countDocuments({ businessId, role: 'customer' }),
    Enquiry.countDocuments({ businessId }),
    Enquiry.countDocuments({ businessId, type: 'booking request' }),
    Enquiry.countDocuments({ businessId, status: 'handled' }),
    Enquiry.countDocuments({ businessId, status: 'new' }),
    Message.countDocuments({ businessId, role: 'customer', createdAt: { $gte: today } }),
    dailyCounts(Conversation, businessId, 'lastMessageAt', weekAgo),
    dailyCounts(Enquiry, businessId, 'createdAt', weekAgo),
  ])

  res.json({
    conversationCount,
    messageCount,
    customerMessageCount,
    enquiryCount,
    bookingRequestCount,
    handledEnquiryCount,
    newEnquiryCount,
    messagesToday,
    conversationsLast7Days,
    enquiriesLast7Days,
  })
}
