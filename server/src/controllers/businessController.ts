import { randomBytes } from 'node:crypto'
import type { Request, Response } from 'express'
import { AiEmployee } from '../models/AiEmployee.js'
import { Business } from '../models/Business.js'
import { KnowledgeItem } from '../models/KnowledgeItem.js'
import { User } from '../models/User.js'
import { employeeDefaults, starterKnowledge } from '../services/onboardingDefaults.js'
import { issueSession, persistRefreshToken, publicUser } from '../services/sessionService.js'
import { AppError } from '../utils/AppError.js'
import { frontendOrigins } from '../config/env.js'

function embedSnippet(publicKey: string) {
  const origin = frontendOrigins[0] ?? 'https://theo-ai-ivory.vercel.app'
  return `<script src="${origin}/widget.js" data-theo-key="${publicKey}" async></script>`
}

function serializeBusiness(business: { toJSON: () => Record<string, unknown>; publicKey: string }) {
  const json = business.toJSON() as Record<string, unknown>
  return {
    ...json,
    embedSnippet: embedSnippet(String(json.publicKey)),
  }
}

export async function createBusiness(req: Request, res: Response) {
  const user = await User.findById(req.auth?.userId)
  if (!user) {
    throw new AppError(401, 'Authentication required', 'UNAUTHENTICATED')
  }
  if (user.businessId) {
    throw new AppError(409, 'This account already has a business', 'ALREADY_ONBOARDED')
  }

  const body = req.body as {
    name: string
    industry: 'hotel' | 'restaurant'
    location: string
    contactEmail: string
    phone: string
    hours: string
    timezone: string
    websiteUrl: string
  }

  const publicKey = `theo_${randomBytes(12).toString('hex')}`
  const business = await Business.create({
    name: body.name,
    industry: body.industry,
    location: body.location,
    contactEmail: body.contactEmail || user.email,
    phone: body.phone,
    hours: body.hours,
    timezone: body.timezone || 'UTC',
    websiteUrl: body.websiteUrl,
    publicKey,
    plan: 'basic',
    subscriptionStatus: 'active',
    ownerId: user._id,
  })

  const defaults = employeeDefaults(body.industry)
  await AiEmployee.create({
    businessId: business._id,
    ...defaults,
    enabled: true,
  })
  await KnowledgeItem.insertMany(
    starterKnowledge(body.industry).map((item) => ({
      ...item,
      businessId: business._id,
    })),
  )

  user.businessId = business._id
  const { refreshToken } = issueSession(res, user)
  await persistRefreshToken(user, refreshToken)

  res.status(201).json({
    business: serializeBusiness(business),
    user: publicUser(user),
  })
}

export async function getBusiness(req: Request, res: Response) {
  res.json({ business: serializeBusiness(req.tenant!.business) })
}

export async function updateBusiness(req: Request, res: Response) {
  const business = req.tenant!.business
  Object.assign(business, req.body)
  await business.save()
  res.json({ business: serializeBusiness(business) })
}
