import { Router } from 'express'
import {
  getPublicWidgetConfig,
  postPublicChat,
  postPublicEnquiry,
} from '../controllers/publicChatController.js'
import { validateBody, validateQuery } from '../middleware/validate.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import {
  publicChatSchema,
  publicConfigQuerySchema,
  publicEnquirySchema,
} from '../validators/public.js'

export const publicRouter = Router()

publicRouter.get(
  '/widget-config',
  validateQuery(publicConfigQuerySchema),
  asyncHandler(getPublicWidgetConfig),
)
publicRouter.post('/chat', validateBody(publicChatSchema), asyncHandler(postPublicChat))
publicRouter.post('/enquiry', validateBody(publicEnquirySchema), asyncHandler(postPublicEnquiry))
