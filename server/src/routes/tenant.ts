import { Router } from 'express'
import { getAnalyticsSummary } from '../controllers/analyticsController.js'
import {
  getConversation,
  getDashboard,
  listConversations,
  listEnquiries,
  updateEnquiry,
} from '../controllers/dashboardController.js'
import { createBusiness, getBusiness, updateBusiness } from '../controllers/businessController.js'
import { getEmployee, updateEmployee } from '../controllers/employeeController.js'
import {
  createKnowledge,
  deleteKnowledge,
  listKnowledge,
  updateKnowledge,
} from '../controllers/knowledgeController.js'
import {
  createCheckoutSession,
  createPortalSession,
  syncCheckoutSession,
} from '../controllers/billingController.js'
import { requireAuth } from '../middleware/auth.js'
import { billingRateLimiter } from '../middleware/rateLimit.js'
import { requireTenant, stripClientTenantIds } from '../middleware/tenant.js'
import { validateBody } from '../middleware/validate.js'
import { syncCheckoutSchema } from '../validators/billing.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import {
  knowledgeSchema,
  onboardingSchema,
  updateBusinessSchema,
  updateEmployeeSchema,
  updateEnquirySchema,
  updateKnowledgeSchema,
} from '../validators/tenant.js'

export const tenantRouter = Router()

tenantRouter.use(requireAuth, stripClientTenantIds)

tenantRouter.post('/business', validateBody(onboardingSchema), asyncHandler(createBusiness))

tenantRouter.use(asyncHandler(requireTenant))

tenantRouter.get('/business', asyncHandler(getBusiness))
tenantRouter.put('/business', validateBody(updateBusinessSchema), asyncHandler(updateBusiness))

tenantRouter.get('/employee', asyncHandler(getEmployee))
tenantRouter.put('/employee', validateBody(updateEmployeeSchema), asyncHandler(updateEmployee))

tenantRouter.get('/knowledge', asyncHandler(listKnowledge))
tenantRouter.post('/knowledge', validateBody(knowledgeSchema), asyncHandler(createKnowledge))
tenantRouter.put(
  '/knowledge/:id',
  validateBody(updateKnowledgeSchema),
  asyncHandler(updateKnowledge),
)
tenantRouter.delete('/knowledge/:id', asyncHandler(deleteKnowledge))

tenantRouter.get('/dashboard', asyncHandler(getDashboard))
tenantRouter.get('/analytics/summary', asyncHandler(getAnalyticsSummary))
tenantRouter.get('/conversations', asyncHandler(listConversations))
tenantRouter.get('/conversations/:id', asyncHandler(getConversation))
tenantRouter.get('/enquiries', asyncHandler(listEnquiries))
tenantRouter.put(
  '/enquiries/:id',
  validateBody(updateEnquirySchema),
  asyncHandler(updateEnquiry),
)

tenantRouter.post('/billing/checkout', billingRateLimiter, asyncHandler(createCheckoutSession))
tenantRouter.post('/billing/portal', billingRateLimiter, asyncHandler(createPortalSession))
tenantRouter.post(
  '/billing/sync',
  billingRateLimiter,
  validateBody(syncCheckoutSchema),
  asyncHandler(syncCheckoutSession),
)
