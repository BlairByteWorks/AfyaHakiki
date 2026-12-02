import { assertApiEnv, env } from './config/env.js'
import { connectDB, disconnectDB } from './config/db.js'
import { createApp } from './app.js'

/** Entry point: connect to MongoDB, then start the HTTP server. */
try {
  assertApiEnv()
  await connectDB()
  const server = createApp().listen(env.port, () => {
    console.log(`AfyaHakiki API listening on http://localhost:${env.port}`)
    console.log(`Analytics: ${env.analyticsUrl ? `Python service at ${env.analyticsUrl}` : 'built-in rules (ANALYTICS_URL not set)'}`)
  })
  server.keepAliveTimeout = 65000
  server.headersTimeout = 66000
  const stop = async () => { server.close(); await disconnectDB(); process.exit(0) }
  process.on('SIGINT', stop)
  process.on('SIGTERM', stop)
} catch (err) {
  console.error('Failed to start:', err.message)
  process.exit(1)
}
