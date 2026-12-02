import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { User } from '../models/index.js'
import { AppError } from './errors.js'

/** FR1: requires a valid, unexpired staff token and an active account. */
export async function requireAuth(req, res, next) {
  const header = req.get('authorization') || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) throw new AppError(401, 'Sign in required')
  let claims
  try {
    claims = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] })
  } catch {
    throw new AppError(401, 'Session expired or invalid. Please sign in again.')
  }
  const user = await User.findById(claims.sub)
  if (!user) throw new AppError(401, 'Account not found')
  if (user.status !== 'ACTIVE') throw new AppError(401, 'This account has been disabled. Contact a regulatory administrator.')
  req.user = user
  next()
}

/** FR2: restricts a route to the listed roles. */
export const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.role)) throw new AppError(403, 'You do not have permission for this action')
  next()
}

/** FR2: inspectors only see their own county; administrators see all. Returns a Mongo filter. */
export const countyScope = (user, field = 'county') => (user.role === 'ADMIN' ? {} : { [field]: user.county })

export function assertCountyAccess(user, county) {
  if (user.role !== 'ADMIN' && county !== user.county) throw new AppError(403, 'This record belongs to another county')
}

export const alertCountyScope = (user) =>
  user.role === 'ADMIN' ? {} : { $or: [{ county: user.county }, { involvedCounties: user.county }] }

export function assertAlertCountyAccess(user, alert) {
  if (user.role === 'ADMIN') return
  const counties = new Set([alert.county, ...(alert.involvedCounties || [])].filter(Boolean))
  if (!counties.has(user.county)) throw new AppError(403, 'This record belongs to another county')
}
