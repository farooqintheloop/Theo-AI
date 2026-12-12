import { config } from 'dotenv'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
config({ path: resolve(rootDir, '.env') })

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(3000),
  FRONTEND_URL: z
    .string()
    .min(1)
    .default('http://localhost:5173,https://theo-ai-ivory.vercel.app'),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  MONGODB_DB_NAME: z.string().default('theo'),
  JWT_ACCESS_SECRET: z.string().min(16),
  JWT_REFRESH_SECRET: z.string().min(16),
  ACCESS_TOKEN_TTL: z.string().default('15m'),
  REFRESH_TOKEN_TTL: z.string().default('7d'),
  PUBLIC_API_URL: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default('gpt-4.1-mini'),
  DAILY_MESSAGE_LIMIT: z.coerce.number().int().positive().default(200),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  STRIPE_PRICE_ID: z.string().optional(),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error('Invalid environment variables:')
  console.error(parsed.error.flatten().fieldErrors)
  process.exit(1)
}

function blankToUndefined<T extends Record<string, unknown>>(value: T) {
  const next = { ...value }
  for (const key of Object.keys(next) as (keyof T)[]) {
    if (typeof next[key] === 'string' && String(next[key]).trim() === '') {
      delete next[key]
    }
  }
  return next
}

export const env = blankToUndefined(parsed.data) as typeof parsed.data
export const isProd = env.NODE_ENV === 'production'
export const frontendOrigins = env.FRONTEND_URL.split(',').map((origin) => origin.trim()).filter(Boolean)

export function publicApiOrigin() {
  const configured = env.PUBLIC_API_URL?.replace(/\/$/, '')
  if (configured) return configured
  if (isProd) return 'https://theo-api-cm6y.onrender.com'
  return `http://localhost:${env.PORT}`
}

export function embedSnippet(publicKey: string) {
  return `<script src="${publicApiOrigin()}/widget.js" data-theo-key="${publicKey}" async></script>`
}
