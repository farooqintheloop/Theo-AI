import { z } from 'zod'

export const publicChatSchema = z.object({
  publicKey: z.string().trim().min(16).max(80),
  visitorId: z.string().trim().min(8).max(80),
  conversationId: z.string().trim().max(40).optional(),
  message: z.string().trim().min(1, 'Enter a message').max(2000),
  visitorName: z.string().trim().max(80).optional(),
})

export const publicEnquirySchema = z.object({
  publicKey: z.string().trim().min(16).max(80),
  visitorId: z.string().trim().min(8).max(80),
  conversationId: z.string().trim().max(40).optional(),
  customerName: z.string().trim().min(1).max(80),
  contact: z.string().trim().min(3).max(120),
  details: z.string().trim().min(2).max(2000),
  type: z.enum(['general', 'booking request']).optional().default('booking request'),
})

export const publicConfigQuerySchema = z.object({
  publicKey: z.string().trim().min(16).max(80),
  visitorId: z.string().trim().min(8).max(80).optional(),
  conversationId: z.string().trim().max(40).optional(),
})
