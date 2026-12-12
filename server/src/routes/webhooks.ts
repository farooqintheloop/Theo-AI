import { Router } from 'express'
import { handleStripeWebhook } from '../controllers/webhookController.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const stripeWebhookRouter = Router()

stripeWebhookRouter.post('/', asyncHandler(handleStripeWebhook))
