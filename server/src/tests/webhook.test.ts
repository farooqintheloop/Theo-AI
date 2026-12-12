import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { test } from 'node:test'
import { mapStripeSubscriptionStatus, verifyStripeSignature } from '../services/stripeWebhook.js'

function sign(payload: string, secret: string, timestamp = Math.floor(Date.now() / 1000)) {
  const signature = createHmac('sha256', secret).update(`${timestamp}.${payload}`).digest('hex')
  return { header: `t=${timestamp},v1=${signature}`, payload: Buffer.from(payload) }
}

test('verifyStripeSignature accepts a valid header', () => {
  const { header, payload } = sign('{"id":"evt_1"}', 'whsec_test')
  assert.equal(verifyStripeSignature(payload, header, 'whsec_test'), true)
})

test('verifyStripeSignature rejects a tampered payload', () => {
  const { header } = sign('{"id":"evt_1"}', 'whsec_test')
  assert.equal(verifyStripeSignature(Buffer.from('{"id":"evt_2"}'), header, 'whsec_test'), false)
})

test('mapStripeSubscriptionStatus covers Stripe statuses', () => {
  assert.equal(mapStripeSubscriptionStatus('active'), 'active')
  assert.equal(mapStripeSubscriptionStatus('trialing'), 'active')
  assert.equal(mapStripeSubscriptionStatus('past_due'), 'past_due')
  assert.equal(mapStripeSubscriptionStatus('canceled'), 'canceled')
  assert.equal(mapStripeSubscriptionStatus('incomplete_expired'), 'canceled')
})
