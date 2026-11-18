import type { NextFunction, Request, Response } from 'express'
import { Business } from '../models/Business.js'
import { AppError } from '../utils/AppError.js'

export function stripClientTenantIds(req: Request, _res: Response, next: NextFunction) {
  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
    delete (req.body as { businessId?: unknown }).businessId
    delete (req.body as { ownerId?: unknown }).ownerId
    delete (req.body as { publicKey?: unknown }).publicKey
  }
  next()
}

export async function requireTenant(req: Request, _res: Response, next: NextFunction) {
  const businessId = req.auth?.businessId
  if (!req.auth?.userId) {
    throw new AppError(401, 'Authentication required', 'UNAUTHENTICATED')
  }
  if (!businessId) {
    throw new AppError(403, 'Complete business onboarding first', 'ONBOARDING_REQUIRED')
  }

  const business = await Business.findOne({ _id: businessId, ownerId: req.auth.userId })
  if (!business) {
    throw new AppError(403, 'Complete business onboarding first', 'ONBOARDING_REQUIRED')
  }

  req.tenant = {
    businessId: business._id.toString(),
    business,
  }
  next()
}
