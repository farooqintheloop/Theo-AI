import type { Request, Response } from 'express'
import { isValidObjectId } from 'mongoose'
import { AiEmployee } from '../models/AiEmployee.js'
import { Conversation } from '../models/Conversation.js'
import { Enquiry } from '../models/Enquiry.js'
import { KnowledgeItem } from '../models/KnowledgeItem.js'
import { Message } from '../models/Message.js'
import { AppError } from '../utils/AppError.js'
import { embedSnippet } from '../config/env.js'

export async function getDashboard(req: Request, res: Response) {
  const businessId = req.tenant!.businessId
  const business = req.tenant!.business
  const [
    conversationCount,
    enquiryCount,
    handledEnquiryCount,
    knowledgeCount,
    bookingRequestCount,
    newEnquiryCount,
    messageCount,
    employee,
    conversations,
    enquiries,
  ] = await Promise.all([
      Conversation.countDocuments({ businessId }),
      Enquiry.countDocuments({ businessId }),
      Enquiry.countDocuments({ businessId, status: 'handled' }),
      KnowledgeItem.countDocuments({ businessId }),
      Enquiry.countDocuments({ businessId, type: 'booking request' }),
      Enquiry.countDocuments({ businessId, status: 'new' }),
      Message.countDocuments({ businessId }),
      AiEmployee.findOne({ businessId }),
      Conversation.find({ businessId }).sort({ lastMessageAt: -1 }).limit(8),
      Enquiry.find({ businessId }).sort({ createdAt: -1 }).limit(8),
    ])

  res.json({
    business: business.toJSON(),
    employee: employee?.toJSON() ?? null,
    stats: {
      conversationCount,
      enquiryCount,
      handledEnquiryCount,
      knowledgeCount,
      bookingRequestCount,
      newEnquiryCount,
      messageCount,
    },
    embedSnippet: embedSnippet(business.publicKey),
    recentConversations: conversations.map((item) => item.toJSON()),
    recentEnquiries: enquiries.map((item) => item.toJSON()),
  })
}

export async function listConversations(req: Request, res: Response) {
  const channel = typeof req.query.channel === 'string' ? req.query.channel : undefined
  const filter: Record<string, unknown> = { businessId: req.tenant!.businessId }
  if (channel) filter.channel = channel
  const conversations = await Conversation.find(filter).sort({ lastMessageAt: -1 }).limit(100)
  res.json({ conversations: conversations.map((item) => item.toJSON()) })
}

export async function getConversation(req: Request, res: Response) {
  const { id } = req.params
  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Conversation not found', 'NOT_FOUND')
  }
  const conversation = await Conversation.findOne({
    _id: id,
    businessId: req.tenant!.businessId,
  })
  if (!conversation) {
    throw new AppError(404, 'Conversation not found', 'NOT_FOUND')
  }
  const messages = await Message.find({
    conversationId: conversation._id,
    businessId: req.tenant!.businessId,
  }).sort({ createdAt: 1 })
  res.json({
    conversation: conversation.toJSON(),
    messages: messages.map((item) => item.toJSON()),
  })
}

export async function listEnquiries(req: Request, res: Response) {
  const enquiries = await Enquiry.find({ businessId: req.tenant!.businessId }).sort({
    createdAt: -1,
  })
  res.json({ enquiries: enquiries.map((item) => item.toJSON()) })
}

export async function updateEnquiry(req: Request, res: Response) {
  const { id } = req.params
  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Enquiry not found', 'NOT_FOUND')
  }
  const enquiry = await Enquiry.findOne({ _id: id, businessId: req.tenant!.businessId })
  if (!enquiry) {
    throw new AppError(404, 'Enquiry not found', 'NOT_FOUND')
  }
  enquiry.status = (req.body as { status: 'new' | 'handled' }).status
  await enquiry.save()
  res.json({ enquiry: enquiry.toJSON() })
}
