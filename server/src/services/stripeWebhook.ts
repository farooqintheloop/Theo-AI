import { createHmac, timingSafeEqual } from 'node:crypto'
import { Business } from '../models/Business.js'
import { WebhookEvent } from '../models/WebhookEvent.js'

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

function asString(value: unknown) {
  return typeof value === 'string' && value.trim() ? value.trim() : ''
}

function businessIdFromObject(object: Record<string, unknown>) {
  const metadata = (object.metadata ?? {}) as Record<string, unknown>
  return (
    asString(object.client_reference_id) ||
    asString(metadata.businessId) ||
    asString(object.businessId)
  )
}

export async function applyStripeEvent(event: StripeLikeEvent) {
  const recorded = await WebhookEvent.findOne({ provider: 'stripe', eventId: event.id })
  if (recorded) {
    return { duplicate: true as const, subscriptionStatus: null as string | null }
  }

  const object = event.data.object
  const customerId = asString(object.customer)
  const businessId = businessIdFromObject(object)

  let business = businessId
    ? await Business.findById(businessId)
    : customerId
      ? await Business.findOne({ stripeCustomerId: customerId })
      : null

  let subscriptionStatus: string | null = null

  if (event.type === 'checkout.session.completed') {
    subscriptionStatus = 'active'
  } else if (event.type === 'customer.subscription.updated') {
    subscriptionStatus = mapStripeSubscriptionStatus(asString(object.status))
  } else if (event.type === 'customer.subscription.deleted') {
    subscriptionStatus = 'canceled'
  } else if (event.type === 'invoice.payment_failed') {
    subscriptionStatus = 'past_due'
    if (!business && customerId) {
      business = await Business.findOne({ stripeCustomerId: customerId })
    }
  }

  if (business && subscriptionStatus) {
    business.subscriptionStatus = subscriptionStatus as typeof business.subscriptionStatus
    if (customerId) business.stripeCustomerId = customerId
    await business.save()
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

  return { duplicate: false as const, subscriptionStatus, businessId: business ? String(business._id) : null }
}
