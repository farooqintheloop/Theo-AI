import type { Request, Response } from 'express'
import { isValidObjectId } from 'mongoose'
import { env } from '../config/env.js'
import { AiEmployee } from '../models/AiEmployee.js'
import { Business } from '../models/Business.js'
import { Conversation } from '../models/Conversation.js'
import { Enquiry } from '../models/Enquiry.js'
import { KnowledgeItem } from '../models/KnowledgeItem.js'
import { Message } from '../models/Message.js'
import { generateAssistantReply } from '../services/ai/chatService.js'
import type { CapturedEnquiry } from '../services/enquiryCapture.js'
import { isPaidAccess } from '../services/billingAccess.js'
import { AppError } from '../utils/AppError.js'

function startOfUtcDay(date = new Date()) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
}

async function resolvePublicBusiness(publicKey: string) {
  const business = await Business.findOne({ publicKey })
  if (!business) {
    throw new AppError(404, 'Widget key is not valid', 'INVALID_PUBLIC_KEY')
  }
  return business
}

function subscriptionAllowsChat(status: string) {
  return isPaidAccess(status)
}

async function loadConversation(params: {
  businessId: string
  visitorId: string
  conversationId?: string
  employeeId?: string
  visitorName?: string
}) {
  if (params.conversationId) {
    if (!isValidObjectId(params.conversationId)) {
      throw new AppError(404, 'Conversation not found', 'NOT_FOUND')
    }
    const existing = await Conversation.findOne({
      _id: params.conversationId,
      businessId: params.businessId,
      visitorId: params.visitorId,
    })
    if (!existing) {
      throw new AppError(404, 'Conversation not found', 'NOT_FOUND')
    }
    if (params.visitorName && !existing.visitorName) {
      existing.visitorName = params.visitorName
      await existing.save()
    }
    return existing
  }

  return Conversation.create({
    businessId: params.businessId,
    employeeId: params.employeeId ?? null,
    channel: 'web',
    visitorId: params.visitorId,
    visitorName: params.visitorName ?? '',
  })
}

async function saveEnquiry(
  businessId: string,
  conversationId: string,
  payload: CapturedEnquiry,
) {
  const recent = await Enquiry.findOne({
    businessId,
    conversationId,
    contact: payload.contact,
    createdAt: { $gte: new Date(Date.now() - 10 * 60 * 1000) },
  })
  if (recent) return recent
  return Enquiry.create({
    businessId,
    conversationId,
    customerName: payload.customerName,
    contact: payload.contact,
    type: payload.type,
    details: payload.details,
    status: 'new',
  })
}

export async function getPublicWidgetConfig(req: Request, res: Response) {
  const publicKey = String(req.query.publicKey || '')
  const visitorId = typeof req.query.visitorId === 'string' ? req.query.visitorId : ''
  const conversationId =
    typeof req.query.conversationId === 'string' ? req.query.conversationId : ''
  const business = await resolvePublicBusiness(publicKey)
  const employee = await AiEmployee.findOne({ businessId: business._id })
  const greeting = employee
    ? `Hi, I am ${employee.name}. Welcome to ${business.name}. How can I help?`
    : `Welcome to ${business.name}. How can I help?`

  let history: { role: string; content: string }[] = []
  if (visitorId && conversationId && isValidObjectId(conversationId)) {
    const conversation = await Conversation.findOne({
      _id: conversationId,
      businessId: business._id,
      visitorId,
    })
    if (conversation) {
      const messages = await Message.find({
        conversationId: conversation._id,
        businessId: business._id,
      })
        .sort({ createdAt: 1 })
        .limit(50)
      history = messages.map((item) => ({ role: item.role, content: item.content }))
    }
  }

  res.json({
    businessName: business.name,
    industry: business.industry,
    employeeName: employee?.name ?? 'Reception',
    greeting,
    enabled: Boolean(employee?.enabled) && subscriptionAllowsChat(business.subscriptionStatus),
    subscriptionStatus: business.subscriptionStatus,
    history,
  })
}

export async function postPublicChat(req: Request, res: Response) {
  const body = req.body as {
    publicKey: string
    visitorId: string
    conversationId?: string
    message: string
    visitorName?: string
  }
  const business = await resolvePublicBusiness(body.publicKey)
  const employee = await AiEmployee.findOne({ businessId: business._id })

  if (!subscriptionAllowsChat(business.subscriptionStatus) || !employee?.enabled) {
    throw new AppError(
      403,
      'This receptionist is currently offline. Please try again later or contact the business directly.',
      'WIDGET_INACTIVE',
    )
  }

  const usedToday = await Message.countDocuments({
    businessId: business._id,
    role: 'customer',
    createdAt: { $gte: startOfUtcDay() },
  })
  if (usedToday >= env.DAILY_MESSAGE_LIMIT) {
    throw new AppError(
      429,
      'This business has reached its daily message limit.',
      'DAILY_LIMIT',
    )
  }

  const knowledge = await KnowledgeItem.find({ businessId: business._id }).limit(80)
  const conversation = await loadConversation({
    businessId: String(business._id),
    visitorId: body.visitorId,
    conversationId: body.conversationId,
    employeeId: String(employee._id),
    visitorName: body.visitorName,
  })

  const prior = await Message.find({
    conversationId: conversation._id,
    businessId: business._id,
  })
    .sort({ createdAt: 1 })
    .limit(20)

  await Message.create({
    businessId: business._id,
    conversationId: conversation._id,
    role: 'customer',
    content: body.message,
  })

  const generated = await generateAssistantReply({
    businessName: business.name,
    industry: business.industry,
    location: business.location,
    hours: business.hours,
    phone: business.phone,
    employeeName: employee.name,
    personality: employee.personality,
    responsibilities: employee.responsibilities,
    instructions: employee.instructions,
    knowledge: knowledge.map((item) => ({
      title: item.title,
      type: item.type,
      content: item.content,
    })),
    history: prior.map((item) => ({ role: item.role, content: item.content })),
    message: body.message,
    visitorName: body.visitorName || conversation.visitorName,
  })

  await Message.create({
    businessId: business._id,
    conversationId: conversation._id,
    role: 'assistant',
    content: generated.reply,
  })

  conversation.lastMessage = generated.reply
  conversation.lastMessageAt = new Date()
  if (body.visitorName) conversation.visitorName = body.visitorName
  await conversation.save()

  let enquiryCaptured = false
  if (generated.enquiry) {
    await saveEnquiry(String(business._id), String(conversation._id), generated.enquiry)
    enquiryCaptured = true
    if (generated.enquiry.customerName && !conversation.visitorName) {
      conversation.visitorName = generated.enquiry.customerName
      await conversation.save()
    }
  }

  res.json({
    conversationId: String(conversation._id),
    reply: generated.reply,
    enquiryCaptured,
  })
}

export async function postPublicEnquiry(req: Request, res: Response) {
  const body = req.body as {
    publicKey: string
    visitorId: string
    conversationId?: string
    customerName: string
    contact: string
    details: string
    type: 'general' | 'booking request'
  }
  const business = await resolvePublicBusiness(body.publicKey)
  if (!subscriptionAllowsChat(business.subscriptionStatus)) {
    throw new AppError(403, 'This receptionist is currently offline.', 'WIDGET_INACTIVE')
  }
  const employee = await AiEmployee.findOne({ businessId: business._id })
  const conversation = await loadConversation({
    businessId: String(business._id),
    visitorId: body.visitorId,
    conversationId: body.conversationId,
    employeeId: employee ? String(employee._id) : undefined,
    visitorName: body.customerName,
  })
  const enquiry = await saveEnquiry(String(business._id), String(conversation._id), {
    customerName: body.customerName,
    contact: body.contact,
    type: body.type,
    details: body.details,
  })
  conversation.lastMessage = `Booking enquiry from ${body.customerName}`
  conversation.lastMessageAt = new Date()
  conversation.visitorName = body.customerName
  await conversation.save()
  await Message.create({
    businessId: business._id,
    conversationId: conversation._id,
    role: 'customer',
    content: `Booking request: ${body.details} (contact ${body.contact})`,
  })
  const reply =
    'Thanks. I have passed this booking request to the team. They will confirm separately — I cannot confirm availability from chat.'
  await Message.create({
    businessId: business._id,
    conversationId: conversation._id,
    role: 'assistant',
    content: reply,
  })
  res.status(201).json({
    conversationId: String(conversation._id),
    enquiry: enquiry.toJSON(),
    reply,
  })
}
