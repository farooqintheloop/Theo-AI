import { z } from 'zod'

export const syncCheckoutSchema = z.object({
  sessionId: z
    .string()
    .trim()
    .regex(/^cs_(test|live)_[A-Za-z0-9]+$/, 'Invalid checkout session'),
})
