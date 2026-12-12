import { env } from '../../config/env.js'
import { AppError } from '../../utils/AppError.js'

type StripeObject = Record<string, unknown>

function requireStripeKey() {
  if (!env.STRIPE_SECRET_KEY) {
    throw new AppError(503, 'Billing is not configured', 'STRIPE_NOT_CONFIGURED')
  }
  return env.STRIPE_SECRET_KEY
}

function appendForm(params: URLSearchParams, value: unknown, prefix: string) {
  if (value === undefined || value === null) return
  if (Array.isArray(value)) {
    value.forEach((item, index) => appendForm(params, item, `${prefix}[${index}]`))
    return
  }
  if (typeof value === 'object') {
    for (const [key, nested] of Object.entries(value as StripeObject)) {
      appendForm(params, nested, `${prefix}[${key}]`)
    }
    return
  }
  params.append(prefix, String(value))
}

export async function stripeRequest<T extends StripeObject>(method: string, path: string, body?: StripeObject) {
  const key = requireStripeKey()
  const params = new URLSearchParams()
  if (body) {
    for (const [field, value] of Object.entries(body)) {
      appendForm(params, value, field)
    }
  }
  const encoded = params.toString()
  const response = await fetch(`https://api.stripe.com${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${key}`,
      ...(method === 'GET' ? {} : { 'Content-Type': 'application/x-www-form-urlencoded' }),
    },
    body: method === 'GET' || !encoded ? undefined : encoded,
  })
  const json = (await response.json()) as T & { error?: { message?: string; type?: string } }
  if (!response.ok) {
    const message = json.error?.message || 'Stripe request failed'
    throw new AppError(response.status >= 400 && response.status < 500 ? 400 : 502, message, 'STRIPE_ERROR')
  }
  return json
}

export function dashboardOrigin() {
  const listed = env.FRONTEND_URL.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
  return listed.find((origin) => origin.includes('vercel.app')) || listed[0] || 'https://theo-ai-ivory.vercel.app'
}
