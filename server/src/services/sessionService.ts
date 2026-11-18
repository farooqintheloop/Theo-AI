import type { Response } from 'express'
import { User, type UserDocument } from '../models/User.js'
import { hashRefreshToken, signAccessToken, signRefreshToken } from './tokenService.js'
import { setAuthCookies } from '../utils/cookies.js'

export function publicUser(user: {
  _id: { toString(): string }
  email: string
  emailVerified: boolean
  role: 'owner'
  businessId?: { toString(): string } | null
}) {
  const businessId = user.businessId ? user.businessId.toString() : null
  return {
    id: user._id.toString(),
    email: user.email,
    emailVerified: user.emailVerified,
    role: user.role,
    businessId,
    onboardingComplete: Boolean(businessId),
  }
}

export function issueSession(res: Response, user: UserDocument | {
  _id: { toString(): string }
  email: string
  emailVerified: boolean
  role: 'owner'
  businessId?: { toString(): string } | null
}) {
  const payload = {
    sub: user._id.toString(),
    role: user.role,
    businessId: user.businessId ? user.businessId.toString() : null,
  }
  const accessToken = signAccessToken(payload)
  const refreshToken = signRefreshToken(user._id.toString())
  setAuthCookies(res, accessToken, refreshToken)
  return { accessToken, refreshToken }
}

export async function persistRefreshToken(user: UserDocument, refreshToken: string) {
  user.refreshTokenHash = hashRefreshToken(refreshToken)
  await user.save()
}
