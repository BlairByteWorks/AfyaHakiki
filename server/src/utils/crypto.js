import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

/**
 * Credential signing (FR6, NFR1): ECDSA over P-256 with SHA-256.
 * Signatures use the raw r||s (IEEE P1363) form, base64url-encoded, so they match
 * the browser prototype and the QR format AFH1.<payload>.<signature>.<keyId>.
 */

export const b64url = (buf) => Buffer.from(buf).toString('base64url')

/** Deterministic JSON: keys sorted, no whitespace, so the signed bytes are reproducible. */
export function canonical(obj) {
  return JSON.stringify(Object.keys(obj).sort().reduce((acc, k) => ((acc[k] = obj[k]), acc), {}))
}

export const sha256Hex = (text) => crypto.createHash('sha256').update(text).digest('hex')

/** Creates a key pair. The private key is written to KEY_DIR, never to the database. */
export function generateSigningKey(keyId, keyDir) {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' })
  fs.mkdirSync(keyDir, { recursive: true })
  const file = path.join(keyDir, `${keyId}.private.pem`)
  fs.writeFileSync(file, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 })
  return { publicKeyPem: publicKey.export({ type: 'spki', format: 'pem' }), privateKeyFile: file }
}

export function loadPrivateKey(keyId, keyDir) {
  return crypto.createPrivateKey(fs.readFileSync(path.join(keyDir, `${keyId}.private.pem`)))
}

export function signPayload(payload, privateKey) {
  return b64url(crypto.sign('sha256', Buffer.from(payload), { key: privateKey, dsaEncoding: 'ieee-p1363' }))
}

export function verifyPayload(payload, signature, publicKeyPem) {
  try {
    return crypto.verify('sha256', Buffer.from(payload), { key: publicKeyPem, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature, 'base64url'))
  } catch {
    return false
  }
}

export const encodeQr = (payload, signature, keyId) => `AFH1.${b64url(payload)}.${signature}.${keyId}`

export function decodeQr(text) {
  const parts = String(text).trim().split('.')
  if (parts.length !== 4 || parts[0] !== 'AFH1') return null
  return { payload: Buffer.from(parts[1], 'base64url').toString('utf8'), signature: parts[2], keyId: parts[3] }
}
