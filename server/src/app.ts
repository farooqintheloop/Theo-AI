import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { frontendOrigins } from './config/env.js'
import { serveWidgetDemo, serveWidgetScript } from './controllers/widgetController.js'
import { errorHandler, notFound } from './middleware/error.js'
import { publicChatRateLimiter } from './middleware/rateLimit.js'
import { authRouter } from './routes/auth.js'
import { healthRouter } from './routes/health.js'
import { publicRouter } from './routes/public.js'
import { tenantRouter } from './routes/tenant.js'
import { stripeWebhookRouter } from './routes/webhooks.js'

export const app = express()

app.set('trust proxy', 1)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  }),
)
app.use(
  '/api/webhooks/stripe',
  express.raw({ type: 'application/json' }),
  stripeWebhookRouter,
)
app.use((req, res, next) => {
  const isPublicWidget =
    req.path.startsWith('/api/public') || req.path === '/widget.js' || req.path === '/widget-demo'
  cors({
    origin: isPublicWidget
      ? true
      : (origin, callback) => {
          if (!origin || frontendOrigins.includes(origin)) {
            callback(null, true)
            return
          }
          callback(null, false)
        },
    credentials: !isPublicWidget,
  })(req, res, next)
})
app.use(express.json({ limit: '100kb' }))
app.use(cookieParser())

app.get('/widget.js', serveWidgetScript)
app.get('/widget-demo', serveWidgetDemo)

app.use('/api/public', publicChatRateLimiter, publicRouter)
app.use('/api/health', healthRouter)
app.use('/api/auth', authRouter)
app.use('/api', tenantRouter)

app.use(notFound)
app.use(errorHandler)
