import type { Request, Response } from 'express'
import { env } from '../config/env.js'
import { applyStripeEvent, verifyStripeSignature, type StripeLikeEvent } from '../services/stripeWebhook.js'

export async function handleStripeWebhook(req: Request, res: Response) {
  if (!env.STRIPE_WEBHOOK_SECRET) {
    res.status(503).json({ message: 'Stripe webhooks are not configured', code: 'STRIPE_NOT_CONFIGURED' })
    return
  }

  const signature = req.header('stripe-signature')
  const payload = Buffer.isBuffer(req.body)
    ? req.body
    : Buffer.from(typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {}))

  if (!signature || !verifyStripeSignature(payload, signature, env.STRIPE_WEBHOOK_SECRET)) {
    res.status(400).json({ message: 'Invalid Stripe signature', code: 'INVALID_SIGNATURE' })
    return
  }

  let event: StripeLikeEvent
  try {
    event = JSON.parse(payload.toString('utf8')) as StripeLikeEvent
  } catch {
    res.status(400).json({ message: 'Invalid webhook payload', code: 'INVALID_PAYLOAD' })
    return
  }

  if (!event?.id || !event.type) {
    res.status(400).json({ message: 'Invalid webhook payload', code: 'INVALID_PAYLOAD' })
    return
  }

  const result = await applyStripeEvent(event)
  res.json({ received: true, duplicate: result.duplicate })
}
