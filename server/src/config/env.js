import 'dotenv/config'

/** Central, validated configuration. Fails fast with a clear message if something is missing. */
const required = (name) => {
  const v = process.env[name]
  if (!v) throw new Error(`${name} is not set. Add it to server/.env (see .env.example).`)
  return v
}

export const env = {
  port: Number(process.env.PORT || 5000),
  mongoUri: required('MONGODB_URI'),
  keyDir: process.env.KEY_DIR || './keys',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim()).filter(Boolean),
  analyticsUrl: (process.env.ANALYTICS_URL || '').replace(/\/$/, ''),
  analyticsKey: process.env.ANALYTICS_KEY || '',
  analyticsFallback: process.env.ANALYTICS_FALLBACK !== 'false',
}

export function assertApiEnv() {
  if (!env.jwtSecret || env.jwtSecret.length < 32 || env.jwtSecret.startsWith('change-me')) {
    throw new Error('JWT_SECRET must be a random string of at least 32 characters. See .env.example for a command that generates one.')
  }
}
