import type { Request, Response } from 'express'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'
import { isPaidAccess } from '../services/billingAccess.js'
import { dashboardOrigin, stripeRequest } from '../services/stripe/client.js'
import { applyPaidEntitlement, checkoutUnlocksService } from '../services/stripeWebhook.js'

function requireStripeBilling() {
  if (!env.STRIPE_SECRET_KEY || !env.STRIPE_PRICE_ID) {
    throw new AppError(503, 'Billing is not configured', 'STRIPE_NOT_CONFIGURED')
  }
}

async function hasBlockingSubscription(customerId: string) {
  const list = await stripeRequest<{ data?: { status?: string }[] }>(
    'GET',
    `/v1/subscriptions?customer=${encodeURIComponent(customerId)}&status=all&limit=10`,
  )
  return (list.data ?? []).some((item) =>
    ['active', 'trialing', 'past_due', 'unpaid'].includes(String(item.status)),
  )
}

export async function createCheckoutSession(req: Request, res: Response) {
  requireStripeBilling()
  const business = req.tenant!.business
  if (isPaidAccess(business.subscriptionStatus)) {
    throw new AppError(409, 'This business already has an active subscription', 'ALREADY_SUBSCRIBED')
  }
  if (business.stripeCustomerId && (await hasBlockingSubscription(business.stripeCustomerId))) {
    throw new AppError(
      409,
      'A Stripe subscription already exists for this business. Use Manage billing.',
      'SUBSCRIPTION_EXISTS',
    )
  }

  const origin = dashboardOrigin()
  const businessId = String(business._id)
  const session = await stripeRequest<{ id: string; url?: string }>('POST', '/v1/checkout/sessions', {
    mode: 'subscription',
    success_url: `${origin}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/billing/cancel`,
    client_reference_id: businessId,
    line_items: [{ price: env.STRIPE_PRICE_ID, quantity: 1 }],
    metadata: { businessId },
    subscription_data: { metadata: { businessId } },
    allow_promotion_codes: false,
    ...(business.stripeCustomerId
      ? { customer: business.stripeCustomerId }
      : { customer_email: business.contactEmail || undefined }),
  })

  if (!session.url) {
    throw new AppError(502, 'Stripe did not return a checkout URL', 'STRIPE_ERROR')
  }
  res.json({ url: session.url })
}

export async function createPortalSession(req: Request, res: Response) {
  requireStripeBilling()
  const business = req.tenant!.business
  if (!business.stripeCustomerId) {
    throw new AppError(400, 'No billing customer yet. Subscribe first.', 'NO_STRIPE_CUSTOMER')
  }
  const session = await stripeRequest<{ url?: string }>('POST', '/v1/billing_portal/sessions', {
    customer: business.stripeCustomerId,
    return_url: `${dashboardOrigin()}/dashboard`,
  })
  if (!session.url) {
    throw new AppError(502, 'Stripe did not return a portal URL', 'STRIPE_ERROR')
  }
  res.json({ url: session.url })
}

export async function syncCheckoutSession(req: Request, res: Response) {
  requireStripeBilling()
  const sessionId = String((req.body as { sessionId?: string }).sessionId || '')
  if (!sessionId.startsWith('cs_')) {
    throw new AppError(400, 'Invalid checkout session', 'VALIDATION_ERROR')
  }

  const session = await stripeRequest<Record<string, unknown>>(
    'GET',
    `/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
  )
  const metadata = (session.metadata ?? {}) as Record<string, unknown>
  const claimedId = String(session.client_reference_id || metadata.businessId || '')
  if (claimedId !== req.tenant!.businessId) {
    throw new AppError(403, 'This checkout session does not belong to your business', 'FORBIDDEN')
  }
  if (!checkoutUnlocksService(session)) {
    res.json({
      business: req.tenant!.business.toJSON(),
      synced: false,
      reason: 'not_paid',
    })
    return
  }

  const customerId = typeof session.customer === 'string' ? session.customer : ''
  const updated = await applyPaidEntitlement({
    businessId: req.tenant!.businessId,
    customerId: customerId || undefined,
    subscriptionStatus: 'active',
  })
  if (!updated) {
    throw new AppError(409, 'Could not attach this payment to the business', 'BILLING_MISMATCH')
  }
  res.json({ business: updated.toJSON(), synced: true })
}
