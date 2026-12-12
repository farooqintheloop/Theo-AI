import { createHmac, timingSafeEqual } from 'node:crypto'
import { isValidObjectId } from 'mongoose'
import { Business } from '../models/Business.js'
import { WebhookEvent } from '../models/WebhookEvent.js'
import { isPaidAccess } from './billingAccess.js'

export type StripeLikeEvent = {
  id: string
  type: string
  data: { object: Record<string, unknown> }
}

export function verifyStripeSignature(payload: Buffer, header: string, secret: string) {
  const parts = Object.fromEntries(
    header.split(',').map((piece) => {
      const index = piece.indexOf('=')
      return [piece.slice(0, index).trim(), piece.slice(index + 1).trim()] as const
    }),
  )
  const timestamp = parts.t
  const signature = parts.v1
  if (!timestamp || !signature) return false

  const ageSeconds = Math.abs(Date.now() / 1000 - Number(timestamp))
  if (!Number.isFinite(Number(timestamp)) || ageSeconds > 60 * 5) return false

  const expected = createHmac('sha256', secret).update(`${timestamp}.${payload.toString('utf8')}`).digest('hex')
  const actual = Buffer.from(signature, 'hex')
  const wanted = Buffer.from(expected, 'hex')
  if (actual.length !== wanted.length) return false
  return timingSafeEqual(actual, wanted)
}

export function mapStripeSubscriptionStatus(status: string | undefined) {
  if (status === 'active' || status === 'trialing') return 'active' as const
  if (status === 'past_due' || status === 'unpaid' || status === 'incomplete') {
    return 'past_due' as const
  }
  if (status === 'canceled' || status === 'incomplete_expired') return 'canceled' as const
  return 'inactive' as const
}

export function checkoutUnlocksService(object: Record<string, unknown>) {
  const mode = asString(object.mode)
  const paymentStatus = asString(object.payment_status)
  const status = asString(object.status)
  if (mode && mode !== 'subscription') return false
  if (paymentStatus && paymentStatus !== 'paid' && paymentStatus !== 'no_payment_required') {
    return false
  }
  return status === 'complete' || paymentStatus === 'paid'
}

function asString(value: unknown) {
  return typeof value === 'string' && value.trim() ? value.trim() : ''
}

function businessIdFromObject(object: Record<string, unknown>) {
  const metadata = (object.metadata ?? {}) as Record<string, unknown>
  return asString(object.client_reference_id) || asString(metadata.businessId)
}

export async function applyPaidEntitlement(params: {
  businessId: string
  customerId?: string
  subscriptionStatus: 'inactive' | 'active' | 'past_due' | 'canceled'
}) {
  if (!isValidObjectId(params.businessId)) return null
  const business = await Business.findById(params.businessId)
  if (!business) return null

  if (params.customerId) {
    const taken = await Business.findOne({
      stripeCustomerId: params.customerId,
      _id: { $ne: business._id },
    })
    if (taken) return null
    if (!business.stripeCustomerId) {
      business.stripeCustomerId = params.customerId
    } else if (business.stripeCustomerId !== params.customerId) {
      return null
    }
  }

  business.subscriptionStatus = params.subscriptionStatus
  await business.save()
  return business
}

export async function applyStripeEvent(event: StripeLikeEvent) {
  const recorded = await WebhookEvent.findOne({ provider: 'stripe', eventId: event.id })
  if (recorded) {
    return { duplicate: true as const, subscriptionStatus: null as string | null }
  }

  const object = event.data.object
  const customerId = asString(object.customer)
  const businessId = businessIdFromObject(object)

  let business = businessId && isValidObjectId(businessId) ? await Business.findById(businessId) : null
  if (!business && customerId) {
    business = await Business.findOne({ stripeCustomerId: customerId })
  }

  let subscriptionStatus: 'inactive' | 'active' | 'past_due' | 'canceled' | null = null

  if (event.type === 'checkout.session.completed') {
    if (checkoutUnlocksService(object) && business) {
      subscriptionStatus = 'active'
    }
  } else if (event.type === 'customer.subscription.updated') {
    subscriptionStatus = mapStripeSubscriptionStatus(asString(object.status))
  } else if (event.type === 'customer.subscription.deleted') {
    subscriptionStatus = 'canceled'
  } else if (event.type === 'invoice.payment_failed') {
    subscriptionStatus = 'past_due'
  }

  if (business && subscriptionStatus) {
    const updated = await applyPaidEntitlement({
      businessId: String(business._id),
      customerId: customerId || undefined,
      subscriptionStatus,
    })
    if (!updated) {
      business = null
    }
  }

  try {
    await WebhookEvent.create({
      provider: 'stripe',
      eventId: event.id,
      type: event.type,
      processedAt: new Date(),
    })
  } catch (error) {
    const code = (error as { code?: number }).code
    if (code === 11000) {
      return { duplicate: true as const, subscriptionStatus: null }
    }
    throw error
  }

  return {
    duplicate: false as const,
    subscriptionStatus,
    businessId: business ? String(business._id) : null,
    paid: business ? isPaidAccess(business.subscriptionStatus) : false,
  }
}
