import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './config/env.js'
import { errorHandler, notFound } from './middleware/errors.js'
import routes from './routes/index.js'

/** Express application (application tier, Figure 4.1). */
export function createApp() {
  const app = express()
  app.set('trust proxy', 1) // correct client IPs behind a hosting proxy (rate limits, audit log)
  app.disable('x-powered-by')
  app.use(helmet())
  app.use(cors({ origin: (origin, cb) => cb(null, !origin || env.clientOrigins.includes(origin)), methods: ['GET', 'POST', 'PATCH', 'PUT'], allowedHeaders: ['Content-Type', 'Authorization'] }))
  // Mandatory portrait upload: accepts bounded raster data URLs; no private storage credentials in the client.
  app.use(express.json({ limit: '2mb' }))
  app.use((req, res, next) => {
    const t = performance.now()
    res.on('finish', () => console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${(performance.now() - t).toFixed(0)}ms`))
    next()
  })
  app.get('/', (req, res) => res.json({ name: 'AfyaHakiki API', version: '1.0.0', docs: 'See README.md for the endpoint list', health: '/api/health' }))
  app.use('/api', routes)
  app.use(notFound)
  app.use(errorHandler)
  return app
}
