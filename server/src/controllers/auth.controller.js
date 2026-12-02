import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { env } from '../config/env.js'
import { User } from '../models/index.js'
import { AppError } from '../middleware/errors.js'
import { audit } from '../services/audit.service.js'

export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1).max(200) })
const MAX_ATTEMPTS = 3
const LOCK_MINUTES = 15

export const publicUser = (u) => ({ id: u._id, fullName: u.fullName, email: u.email, role: u.role, county: u.county, lastLoginAt: u.lastLoginAt })

/** FR1: email and password, time-limited token, temporary lockout after repeated failures. */
export async function login(req, res) {
  const { email, password } = req.valid.body
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash')
  const fail = () => { throw new AppError(401, 'Email or password is incorrect') }
  if (!user) fail()
  if (user.status !== 'ACTIVE') {
    const ok = await bcrypt.compare(password, user.passwordHash)
    if (!ok) fail()
    req.user = user
    await audit(req, 'Sign-in blocked (account disabled)', 'Session', user._id)
    throw new AppError(403, 'This account has been disabled. Contact a regulatory administrator.')
  }
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    throw new AppError(423, `Account locked after ${MAX_ATTEMPTS} failed attempts. Try again after ${user.lockedUntil.toLocaleTimeString('en-GB')}.`)
  }
  if (!(await bcrypt.compare(password, user.passwordHash))) {
    user.failedLoginAttempts += 1
    if (user.failedLoginAttempts >= MAX_ATTEMPTS) {
      user.failedLoginAttempts = 0
      user.lockedUntil = new Date(Date.now() + LOCK_MINUTES * 60000)
      await user.save()
      req.user = user
      await audit(req, `Account locked after ${MAX_ATTEMPTS} failed sign-in attempts`, 'User', user._id)
      throw new AppError(423, `Too many failed attempts. The account is locked for ${LOCK_MINUTES} minutes.`)
    }
    await user.save()
    throw new AppError(401, `Email or password is incorrect. ${MAX_ATTEMPTS - user.failedLoginAttempts} attempt(s) left.`)
  }
  user.failedLoginAttempts = 0
  user.lockedUntil = null
  user.lastLoginAt = new Date()
  req.user = user
  const token = jwt.sign({ sub: String(user._id), role: user.role, county: user.county }, env.jwtSecret, { algorithm: 'HS256', expiresIn: env.jwtExpiresIn })
  await Promise.all([user.save(), audit(req, 'Signed in', 'Session', user._id)])
  res.json({ token, expiresIn: env.jwtExpiresIn, user: publicUser(user) })
}

export async function me(req, res) {
  res.json({ user: publicUser(req.user) })
}

export async function logout(req, res) {
  const action = req.body?.reason === 'idle' ? 'Session timed out (inactivity)' : 'Signed out'
  await audit(req, action, 'Session', req.user._id)
  res.json({ ok: true })
}
