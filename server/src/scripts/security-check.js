import 'dotenv/config'

/**
 * Security & access-control boundary verification for Chapter 5 (Fig 5.32).
 * Exercises HTTP 401, HTTP 403, HTTP 423 lockout, INVALID_SIGNATURE, and HTTP 429 rate limiting,
 * then restores the temporary test lockout cleanly.
 */
const BASE = (process.env.API_URL || `http://localhost:${process.env.PORT || 5000}`) + '/api'
const ANALYTICS = process.env.ANALYTICS_URL || 'http://localhost:5001'
const PASSWORD = process.env.SEED_STAFF_PASSWORD || 'Verify#2026'

let failed = 0
const report = (label, pass, detail) => {
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${label.padEnd(38)} ${detail}`)
  if (!pass) failed++
}

async function req(url, { method = 'GET', body, token } = {}) {
  const res = await fetch(url, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = res.headers.get('content-type')?.includes('json') ? await res.json() : {}
  return { status: res.status, data }
}

console.log('AfyaHakiki Security & Access-Control Boundary Tests')
console.log('---------------------------------------------------')

// Setup: admin + inspector tokens, and ensure test account starts unlocked
const admin = await req(`${BASE}/auth/login`, {
  method: 'POST',
  body: { email: 'admin@afyahakiki.go.ke', password: PASSWORD },
})
const inspector = await req(`${BASE}/auth/login`, {
  method: 'POST',
  body: { email: 'otieno.barasa@afyahakiki.go.ke', password: PASSWORD },
})
if (!admin.data?.token || !inspector.data?.token) {
  console.error('Setup failed: could not authenticate seed staff accounts.')
  process.exit(1)
}
const A = admin.data.token
const I = inspector.data.token

const usersRes = await req(`${BASE}/users`, { token: A })
const testUser = usersRes.data?.items?.find((u) => u.email === 'kiprop.chelimo@afyahakiki.go.ke')
if (!testUser) {
  console.error('Setup failed: test inspector account not found.')
  process.exit(1)
}
const testUserId = testUser.id || testUser._id
await req(`${BASE}/users/${testUserId}`, { method: 'PATCH', token: A, body: { unlock: true } })

// 1. Unauthenticated protected route -> HTTP 401
const noAuth = await req(`${BASE}/alerts`)
report('1. Unauthenticated /api/alerts', noAuth.status === 401, `HTTP ${noAuth.status} (${noAuth.data.error})`)

// 2. Missing X-Analytics-Key on Flask analytics service -> HTTP 401
const noAnaKey = await req(`${ANALYTICS}/api/v1/evaluate`, {
  method: 'POST',
  body: { scan: { lat: -1.286, lng: 36.817, at: new Date().toISOString() }, history: [], anchors: [] },
})
report('2. Unauthorised analytics call', noAnaKey.status === 401, `HTTP ${noAnaKey.status} (${noAnaKey.data.error})`)

// 3. Role boundary: County inspector calling admin-only registry route -> HTTP 403
const forbidden = await req(`${BASE}/practitioners`, { token: I })
report('3. Inspector on admin route', forbidden.status === 403, `HTTP ${forbidden.status} (${forbidden.data.error})`)

// 4. Brute-force protection: 3 consecutive wrong passwords -> HTTP 423 Locked (then auto-unlock)
const attempts = []
for (let i = 0; i < 3; i++) {
  attempts.push(
    await req(`${BASE}/auth/login`, {
      method: 'POST',
      body: { email: 'kiprop.chelimo@afyahakiki.go.ke', password: 'wrong-password' },
    })
  )
}
const lockRes = attempts[2]
await req(`${BASE}/users/${testUserId}`, { method: 'PATCH', token: A, body: { unlock: true } })
report(
  '4. 3x invalid login lockout',
  attempts[0].status === 401 && attempts[1].status === 401 && lockRes.status === 423,
  `HTTP ${attempts[0].status} -> ${attempts[1].status} -> ${lockRes.status} (${lockRes.data.error})`
)

// 5. Cryptographic tamper detection -> INVALID_SIGNATURE (run before search rate-limit)
const searchRes = await req(`${BASE}/search?q=Amina&type=P`)
const credId = searchRes.data?.results?.[0]?.credentialId
const credRes = credId ? await req(`${BASE}/credentials/${credId}`, { token: A }) : null
const qr = credRes?.data?.credential?.qrText || ''
const [, p64, sig, kid] = qr.split('.')
const tamperedPayload = Buffer.from(p64, 'base64url').toString('utf8').replace(/"nm":"[^"]*"/, '"nm":"Dr. Forged Name"')
const tamperedQr = `AFH1.${Buffer.from(tamperedPayload).toString('base64url')}.${sig}.${kid}`
const forgedRes = await req(`${BASE}/verify`, { method: 'POST', body: { qrText: tamperedQr } })
report(
  '5. Tampered QR payload check',
  forgedRes.status === 200 && forgedRes.data?.result === 'INVALID_SIGNATURE' && !forgedRes.data?.subject,
  `HTTP ${forgedRes.status} (${forgedRes.data?.result})`
)

// 6. Rate limiting on public /api/search (30 req/min) -> HTTP 429 Too Many Requests
let rateRes = null
let sent = 0
for (let i = 0; i < 35; i++) {
  sent++
  const r = await req(`${BASE}/search?q=Nairobi&type=P`)
  if (r.status === 429) {
    rateRes = r
    break
  }
}
report(
  '6. Rate limiter on /api/search',
  rateRes?.status === 429,
  `HTTP ${rateRes?.status ?? 'none'} after ${sent} requests (${rateRes?.data?.error ?? 'limit not reached'})`
)

console.log('---------------------------------------------------')
console.log(failed ? `${failed} security check(s) failed.` : 'All 6 security boundary checks passed.')
process.exit(failed ? 1 : 0)
