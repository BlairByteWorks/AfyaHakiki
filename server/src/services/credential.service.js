import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { env } from '../config/env.js'
import { Credential, Facility, Practitioner, SigningKey } from '../models/index.js'
import { canonical, encodeQr, generateSigningKey, sha256Hex, signPayload } from '../utils/crypto.js'

/** Credential Signing Service (Figure 4.5): the only component that touches private keys. */

const keyCache = new Map()
function privateKeyFor(keyId) {
  if (!keyCache.has(keyId)) {
    const file = path.resolve(env.keyDir, `${keyId}.private.pem`)
    if (!fs.existsSync(file)) throw new Error(`Private key file for ${keyId} not found in KEY_DIR (${env.keyDir}). Run npm run db:seed or restore your keys folder.`)
    keyCache.set(keyId, crypto.createPrivateKey(fs.readFileSync(file)))
  }
  return keyCache.get(keyId)
}

let cachedActiveKey = null
let cachedActiveKeyAt = 0
const KEY_CACHE_TTL_MS = 60_000

export async function activeKey() {
  if (cachedActiveKey && Date.now() - cachedActiveKeyAt < KEY_CACHE_TTL_MS) return cachedActiveKey
  const key = await SigningKey.findOne({ status: 'ACTIVE' }).sort({ createdAt: -1 }).lean()
  if (!key) throw new Error('No active signing key. Run npm run db:seed.')
  cachedActiveKey = key
  cachedActiveKeyAt = Date.now()
  return key
}

export const newCredentialId = () => Array.from(crypto.randomBytes(6), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('')
const dateOnly = (d) => new Date(d).toISOString().slice(0, 10)

/** Builds the canonical payload, SHA-256 digest, ECDSA signature and QR text (FR6, FR7). */
export function signedFields(subject, subjectType, credentialId, keyId, issuedAt = new Date()) {
  const isP = subjectType === 'PRACTITIONER'
  const payload = canonical({ v: 1, cid: credentialId, typ: isP ? 'P' : 'F', reg: isP ? subject.regNo : subject.facilityCode, nm: isP ? subject.fullName : subject.name, cat: subject.category, iat: dateOnly(issuedAt), exp: dateOnly(subject.licenceExpiry) })
  const signature = signPayload(payload, privateKeyFor(keyId))
  return { payload, payloadHash: sha256Hex(payload), signature, keyId, qrText: encodeQr(payload, signature, keyId) }
}

export async function issueCredential(subject, subjectType, user, credentialId = newCredentialId()) {
  const key = await activeKey()
  const issuedAt = new Date()
  return Credential.create({
    credentialId, subjectType, subjectId: subject._id, subjectModel: subjectType === 'PRACTITIONER' ? 'Practitioner' : 'Facility',
    ...signedFields(subject, subjectType, credentialId, key.keyId, issuedAt),
    status: subject.licenceStatus, issuedAt, expiresAt: subject.licenceExpiry, issuedBy: user?._id,
    history: [{ at: issuedAt, status: subject.licenceStatus, reason: 'Credential issued', by: user?.fullName ?? 'System' }],
  })
}

/** Re-signs an existing credential (same ID) after a renewal or a change to signed details. */
export async function resignCredential(cred, subject, reason, user) {
  const key = await activeKey()
  Object.assign(cred, signedFields(subject, cred.subjectType, cred.credentialId, key.keyId), { expiresAt: subject.licenceExpiry, status: subject.licenceStatus, issuedAt: new Date() })
  cred.history.unshift({ at: new Date(), status: cred.status, reason, by: user?.fullName ?? 'System' })
  return cred.save()
}

/** Live result for a genuine credential (Figure 4.3: status checked after the signature). */
export function liveResult(cred) {
  if (cred.status === 'SUSPENDED' || cred.status === 'REVOKED') return cred.status
  if (cred.status === 'EXPIRED' || new Date(cred.expiresAt) < new Date(new Date().toDateString())) return 'EXPIRED'
  return 'VALID'
}

export async function subjectOf(cred) {
  return cred.subjectType === 'PRACTITIONER' ? Practitioner.findById(cred.subjectId) : Facility.findById(cred.subjectId)
}

/** Generates a new key, retires the current one; retired public keys still verify old certificates. */
export async function rotateKey() {
  const year = new Date().getFullYear()
  const n = (await SigningKey.countDocuments()) + 1
  const keyId = `kmpdc-${year}-${String(n).padStart(2, '0')}`
  const { publicKeyPem } = generateSigningKey(keyId, path.resolve(env.keyDir))
  await SigningKey.updateMany({ status: 'ACTIVE' }, { status: 'RETIRED', retiredAt: new Date() })
  cachedActiveKey = null
  cachedActiveKeyAt = 0
  return SigningKey.create({ keyId, publicKeyPem, status: 'ACTIVE' })
}
