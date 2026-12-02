import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { COUNTY_NAMES } from '../config/counties.js'
import { SigningKey, User } from '../models/index.js'
import { AppError } from '../middleware/errors.js'
import { audit } from '../services/audit.service.js'
import { rotateKey } from '../services/credential.service.js'
import { getThresholds, setThresholds } from '../services/settings.service.js'
import { publicUser } from './auth.controller.js'

/* ---------------- users (FR1, FR2) ---------------- */
const password = z.string().min(10, 'at least 10 characters').max(200).regex(/[A-Za-z]/, 'must contain a letter').regex(/[0-9]/, 'must contain a number')
export const userCreateSchema = z.object({ fullName: z.string().trim().min(3).max(120), email: z.string().email(), role: z.enum(['ADMIN', 'INSPECTOR']), county: z.enum(COUNTY_NAMES).nullable().optional(), password }).refine((b) => b.role === 'ADMIN' || b.county, { message: 'Inspectors need a county', path: ['county'] })
export const userUpdateSchema = z.object({ fullName: z.string().trim().min(3).max(120).optional(), status: z.enum(['ACTIVE', 'DISABLED']).optional(), county: z.enum(COUNTY_NAMES).optional(), password: password.optional(), unlock: z.boolean().optional() })

export async function listUsers(req, res) {
  const users = await User.find().sort({ role: 1, fullName: 1 })
  res.json({ items: users.map((u) => ({ ...publicUser(u), status: u.status, lockedUntil: u.lockedUntil })) })
}

export async function createUser(req, res) {
  const { password: pw, ...rest } = req.valid.body
  const u = await User.create({ ...rest, county: rest.role === 'ADMIN' ? null : rest.county, passwordHash: await bcrypt.hash(pw, 12) })
  await audit(req, `Created ${u.role.toLowerCase()} account ${u.email}${u.county ? ` (${u.county})` : ''}`, 'User', u._id)
  res.status(201).json({ user: publicUser(u) })
}

export async function updateUser(req, res) {
  const u = await User.findById(req.params.id)
  if (!u) throw new AppError(404, 'User not found')
  const { password: pw, unlock, ...rest } = req.valid.body
  if (String(u._id) === String(req.user._id) && rest.status === 'DISABLED') throw new AppError(409, 'You cannot disable your own account')
  Object.assign(u, rest)
  if (pw || unlock) { u.failedLoginAttempts = 0; u.lockedUntil = null }
  if (pw) u.passwordHash = await bcrypt.hash(pw, 12)
  await u.save()
  await audit(req, `Updated account ${u.email}: ${Object.keys(req.valid.body).map((k) => (k === 'password' ? 'password reset' : k === 'unlock' ? 'unlocked' : k)).join(', ')}`, 'User', u._id)
  res.json({ user: { ...publicUser(u), status: u.status, lockedUntil: u.lockedUntil } })
}

/* ---------------- settings: thresholds and keys (NFR1, NFR12) ---------------- */
export const thresholdSchema = z.object({ dMinKm: z.number().min(0.5).max(100), vMaxKmh: z.number().min(20).max(1200), radiusKm: z.number().min(0.1).max(50), maxSites: z.number().int().min(2).max(20), windowMin: z.number().int().min(5).max(1440) })

export async function readThresholds(req, res) {
  res.json({ thresholds: await getThresholds() })
}

export async function writeThresholds(req, res) {
  const t = await setThresholds(req.valid.body, req.user.fullName)
  await audit(req, `Updated anomaly thresholds: Dmin ${t.dMinKm} km, Vmax ${t.vMaxKmh} km/h, R ${t.radiusKm} km, N ${t.maxSites} in ${t.windowMin} min`, 'Settings')
  res.json({ thresholds: t })
}

export async function listKeys(req, res) {
  res.json({ keys: await SigningKey.find({}, 'keyId algorithm status createdAt retiredAt publicKeyPem').sort({ createdAt: -1 }).lean() })
}

export async function rotate(req, res) {
  const key = await rotateKey()
  await audit(req, `Rotated signing key: ${key.keyId} is now active; previous keys retired (still verify old certificates)`, 'Signing key', key.keyId)
  res.status(201).json({ key: { keyId: key.keyId, algorithm: key.algorithm, status: key.status, createdAt: key.createdAt } })
}
