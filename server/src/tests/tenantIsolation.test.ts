import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import mongoose from 'mongoose'
import { env } from '../config/env.js'
import { app } from '../app.js'
import { Business } from '../models/Business.js'
import { KnowledgeItem } from '../models/KnowledgeItem.js'

const password = 'Password1!'
let baseUrl = ''
let server: ReturnType<typeof app.listen>

function cookieHeader(setCookie: string[] | undefined) {
  if (!setCookie?.length) return ''
  return setCookie.map((entry) => entry.split(';')[0]).join('; ')
}

function readCookies(response: Response) {
  const getSetCookie = (response.headers as Headers & { getSetCookie?: () => string[] }).getSetCookie
  if (typeof getSetCookie === 'function') return getSetCookie.call(response.headers)
  const single = response.headers.get('set-cookie')
  return single ? [single] : []
}

async function api(path: string, init: RequestInit = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  })
  const text = await response.text()
  const body = text ? JSON.parse(text) : {}
  return { response, body, cookies: readCookies(response) }
}

async function registerAndLogin(email: string) {
  await api('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  assert.equal(login.response.status, 200, `login ${login.response.status} ${JSON.stringify(login.body)}`)
  const cookie = cookieHeader(login.cookies)
  assert.ok(cookie.includes('theo_access'), `missing access cookie: ${JSON.stringify(login.cookies)}`)
  return cookie
}

async function onboard(cookie: string, name: string, industry: 'hotel' | 'restaurant' = 'hotel') {
  return api('/api/business', {
    method: 'POST',
    headers: { Cookie: cookie },
    body: JSON.stringify({
      name,
      industry,
      location: 'Test City',
      contactEmail: '',
      phone: '',
      hours: '9-5',
      timezone: 'UTC',
    }),
  })
}

before(async () => {
  await mongoose.connect(env.MONGODB_URI, { dbName: 'theo_isolation_test' })
  server = app.listen(0)
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Failed to bind test server')
  baseUrl = `http://127.0.0.1:${address.port}`
})

after(async () => {
  await mongoose.disconnect()
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()))
  })
})

test('keeps each business from reading or changing another tenant’s data', async () => {
  const cookieA = await registerAndLogin(`owner-a-${Date.now()}@theo.test`)
  const cookieB = await registerAndLogin(`owner-b-${Date.now()}@theo.test`)

  const onboardA = await onboard(cookieA, 'Hotel Alpha')
  const onboardB = await onboard(cookieB, 'Bistro Beta', 'restaurant')
  assert.equal(
    onboardA.response.status,
    201,
    `onboard A ${onboardA.response.status} ${JSON.stringify(onboardA.body)} cookies=${cookieA}`,
  )
  assert.equal(
    onboardB.response.status,
    201,
    `onboard B ${onboardB.response.status} ${JSON.stringify(onboardB.body)}`,
  )
  assert.equal(onboardA.body.user.onboardingComplete, true)

  const cookieA2 = cookieHeader(onboardA.cookies) || cookieA
  const cookieB2 = cookieHeader(onboardB.cookies) || cookieB

  const knowledgeA = await api('/api/knowledge', { headers: { Cookie: cookieA2 } })
  const knowledgeB = await api('/api/knowledge', { headers: { Cookie: cookieB2 } })
  assert.equal(knowledgeA.response.status, 200)
  assert.ok(knowledgeA.body.items.length > 0)
  const aIds = knowledgeA.body.items.map((item: { id: string }) => item.id)
  const bIds = knowledgeB.body.items.map((item: { id: string }) => item.id)
  assert.equal(aIds.some((id: string) => bIds.includes(id)), false)

  const stolenId = knowledgeB.body.items[0].id as string
  const hack = await api(`/api/knowledge/${stolenId}`, {
    method: 'PUT',
    headers: { Cookie: cookieA2 },
    body: JSON.stringify({ title: 'Hacked' }),
  })
  assert.equal(hack.response.status, 404)
  const stillB = await KnowledgeItem.findById(stolenId)
  assert.notEqual(stillB?.title, 'Hacked')

  const dashA = await api('/api/dashboard', { headers: { Cookie: cookieA2 } })
  const dashB = await api('/api/dashboard', { headers: { Cookie: cookieB2 } })
  assert.equal(dashA.body.business.name, 'Hotel Alpha')
  assert.equal(dashB.body.business.name, 'Bistro Beta')

  const update = await api('/api/employee', {
    method: 'PUT',
    headers: { Cookie: cookieA2 },
    body: JSON.stringify({ name: 'Alpha Bot', businessId: dashB.body.business.id }),
  })
  assert.equal(update.response.status, 200)
  const employeeB = await api('/api/employee', { headers: { Cookie: cookieB2 } })
  assert.notEqual(employeeB.body.employee.name, 'Alpha Bot')

  const created = await api('/api/knowledge', {
    method: 'POST',
    headers: { Cookie: cookieA2 },
    body: JSON.stringify({
      type: 'faq',
      title: 'Alpha only FAQ',
      content: 'Secret to Alpha',
      businessId: dashB.body.business.id,
    }),
  })
  assert.equal(created.response.status, 201)
  assert.equal(created.body.item.businessId, dashA.body.business.id)

  const bAfter = await api('/api/knowledge', { headers: { Cookie: cookieB2 } })
  assert.equal(
    bAfter.body.items.some((item: { title: string }) => item.title === 'Alpha only FAQ'),
    false,
  )
})

test('rejects tenant routes without a session or before onboarding', async () => {
  const unauth = await api('/api/dashboard')
  assert.equal(unauth.response.status, 401)
  const cookie = await registerAndLogin(`needs-onboarding-${Date.now()}@theo.test`)
  const dashboard = await api('/api/dashboard', { headers: { Cookie: cookie } })
  assert.equal(dashboard.response.status, 403)
})

test('public chat stores history, captures a booking enquiry, and stays tenant-scoped', async () => {
  const cookie = await registerAndLogin(`widget-${Date.now()}@theo.test`)
  const onboarded = await onboard(cookie, 'Widget Inn')
  assert.equal(onboarded.response.status, 201, JSON.stringify(onboarded.body))
  const session = cookieHeader(onboarded.cookies) || cookie
  const publicKey = onboarded.body.business.publicKey as string
  await Business.updateOne({ publicKey }, { $set: { subscriptionStatus: 'active' } })
  const visitorId = `visitor_${Date.now()}`

  const first = await api('/api/public/chat', {
    method: 'POST',
    body: JSON.stringify({
      publicKey,
      visitorId,
      message: 'What are your check-in times?',
    }),
  })
  assert.equal(first.response.status, 200, JSON.stringify(first.body))
  const conversationId = first.body.conversationId as string

  const booking = await api('/api/public/chat', {
    method: 'POST',
    body: JSON.stringify({
      publicKey,
      visitorId,
      conversationId,
      message: 'I want to book a room. My name is Alex Guest, email alex@example.com, this Friday.',
    }),
  })
  assert.equal(booking.response.status, 200, JSON.stringify(booking.body))
  assert.equal(booking.body.enquiryCaptured, true)

  const history = await api(`/api/conversations/${conversationId}`, {
    headers: { Cookie: session },
  })
  assert.equal(history.response.status, 200)
  assert.ok(history.body.messages.length >= 4)

  const analytics = await api('/api/analytics/summary', { headers: { Cookie: session } })
  assert.equal(analytics.response.status, 200)
  assert.ok(analytics.body.conversationCount >= 1)
  assert.ok(analytics.body.bookingRequestCount >= 1)

  const otherLogin = await registerAndLogin(`other-widget-${Date.now()}@theo.test`)
  const otherOnboard = await onboard(otherLogin, 'Other Hotel')
  const otherCookie = cookieHeader(otherOnboard.cookies) || otherLogin
  const stolen = await api(`/api/conversations/${conversationId}`, {
    headers: { Cookie: otherCookie },
  })
  assert.equal(stolen.response.status, 404)
})

test('new businesses cannot use the widget until Stripe marks them paid', async () => {
  const cookie = await registerAndLogin(`unpaid-${Date.now()}@theo.test`)
  const onboarded = await onboard(cookie, 'Unpaid Inn')
  assert.equal(onboarded.body.business.subscriptionStatus, 'inactive')
  const chat = await api('/api/public/chat', {
    method: 'POST',
    body: JSON.stringify({
      publicKey: onboarded.body.business.publicKey,
      visitorId: `visitor_${Date.now()}`,
      message: 'Hello?',
    }),
  })
  assert.equal(chat.response.status, 403)
  assert.equal(chat.body.code, 'WIDGET_INACTIVE')
})

test('inactive subscription stops the widget from answering', async () => {
  const cookie = await registerAndLogin(`inactive-${Date.now()}@theo.test`)
  const onboarded = await onboard(cookie, 'Paused Inn')
  const publicKey = onboarded.body.business.publicKey as string
  await Business.updateOne({ publicKey }, { $set: { subscriptionStatus: 'canceled' } })
  const chat = await api('/api/public/chat', {
    method: 'POST',
    body: JSON.stringify({
      publicKey,
      visitorId: `visitor_${Date.now()}`,
      message: 'Hello?',
    }),
  })
  assert.equal(chat.response.status, 403)
  assert.equal(chat.body.code, 'WIDGET_INACTIVE')
})
