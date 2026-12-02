// Credential signing and verification (FR6, FR9, NFR1): ECDSA P-256 over SHA-256 via WebCrypto.
// In production the private key lives only in the server secret store; the prototype keeps it
// in browser storage to simulate the Credential Signing Service.

const enc = new TextEncoder()

export function b64url(bytes: ArrayBuffer | Uint8Array) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  let s = ''
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i])
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
export function fromB64url(s: string) {
  const pad = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)
  const bin = atob(pad)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

/** Deterministic JSON: keys sorted, no whitespace, so the signed bytes are reproducible. */
export function canonical(obj: Record<string, unknown>): string {
  return JSON.stringify(Object.keys(obj).sort().reduce<Record<string, unknown>>((a, k) => ((a[k] = obj[k]), a), {}))
}

export async function sha256Hex(text: string) {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(text))
  return Array.from(new Uint8Array(d)).map((x) => x.toString(16).padStart(2, '0')).join('')
}

export type KeyRecord = { kid: string; publicJwk: JsonWebKey; privateJwk?: JsonWebKey; status: 'ACTIVE' | 'RETIRED'; createdAt: string }

export async function generateKey(kid: string): Promise<KeyRecord> {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  return {
    kid,
    publicJwk: await crypto.subtle.exportKey('jwk', pair.publicKey),
    privateJwk: await crypto.subtle.exportKey('jwk', pair.privateKey),
    status: 'ACTIVE',
    createdAt: new Date().toISOString(),
  }
}

export async function sign(payload: string, privateJwk: JsonWebKey) {
  const key = await crypto.subtle.importKey('jwk', privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  return b64url(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(payload)))
}

export async function verify(payload: string, signature: string, publicJwk: JsonWebKey) {
  try {
    const key = await crypto.subtle.importKey('jwk', publicJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
    return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, fromB64url(signature), enc.encode(payload))
  } catch {
    return false
  }
}

/** QR text format: AFH1.<base64url(canonical payload)>.<base64url(signature)>.<key id> */
export function encodeQr(payload: string, signature: string, kid: string) {
  return `AFH1.${b64url(enc.encode(payload))}.${signature}.${kid}`
}
export function decodeQr(text: string): { payload: string; signature: string; kid: string } | null {
  const parts = text.trim().split('.')
  if (parts.length !== 4 || parts[0] !== 'AFH1') return null
  try {
    return { payload: new TextDecoder().decode(fromB64url(parts[1])), signature: parts[2], kid: parts[3] }
  } catch {
    return null
  }
}
