import type { BusinessDocument } from '../models/Business.js'

export {}

declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string
        businessId: string | null
        role: 'owner'
      }
      tenant?: {
        businessId: string
        business: BusinessDocument
      }
    }
  }
}
