import rateLimit from 'express-rate-limit'

/** NFR3: rate limits on public and login endpoints (per client IP). Limits can be tuned in .env. */
const n = (name, fallback) => Number(process.env[name] || fallback)
const make = (windowMinutes, limit, message) => rateLimit({ windowMs: windowMinutes * 60000, limit, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: message } })

export const loginLimiter = make(15, n('RATE_LOGIN_PER_15MIN', 20), 'Too many sign-in attempts from this address. Try again in 15 minutes.')
export const verifyLimiter = make(1, n('RATE_VERIFY_PER_MIN', 120), 'Too many verification requests. Please wait a minute.')
export const searchLimiter = make(1, n('RATE_SEARCH_PER_MIN', 30), 'Too many searches. Please wait a minute.')
export const reportLimiter = make(10, n('RATE_REPORT_PER_10MIN', 5), 'Too many reports from this address. Please try again later.')
