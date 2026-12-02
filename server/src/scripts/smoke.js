import 'dotenv/config'

/**
 * End-to-end API test for Chapter Five. Start the API first (npm run dev), then run:
 *   npm run api:smoke
 * Reset afterwards with npm run db:seed (this test suspends and reinstates a credential).
 */
const BASE = (process.env.API_URL || `http://localhost:${process.env.PORT || 5000}`) + '/api'
const PASSWORD = process.env.SEED_STAFF_PASSWORD || 'Verify#2026'
let failed = 0
const ok = (label, pass, extra = '') => { console.log(`${pass ? 'PASS' : 'FAIL'}  ${label}${extra ? `  (${extra})` : ''}`); if (!pass) failed++ }

async function call(method, path, { body, token } = {}) {
  const t = performance.now()
  const r = await fetch(BASE + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined })
  const ms = performance.now() - t
  const data = r.headers.get('content-type')?.includes('json') ? await r.json() : await r.arrayBuffer()
  return { status: r.status, data, ms }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const health = await call('GET', '/health').catch(() => null)
if (!health) { console.error(`Cannot reach ${BASE}. Start the API with npm run dev first.`); process.exit(1) }
ok('Health check', health.status === 200 && health.data.database === 'connected')

// TC1 authentication and role-based access
const admin = await call('POST', '/auth/login', { body: { email: 'admin@afyahakiki.go.ke', password: PASSWORD } })
ok('TC1a Administrator signs in', admin.status === 200 && !!admin.data.token)
const A = admin.data.token
const bad = await call('POST', '/auth/login', { body: { email: 'kiprop.chelimo@afyahakiki.go.ke', password: 'wrong-password' } })
ok('TC1b Wrong password is rejected', bad.status === 401, bad.data.error)
const usersRes = await call('GET', '/users', { token: A })
const kiprop = usersRes.data?.items?.find((u) => u.email === 'kiprop.chelimo@afyahakiki.go.ke')
if (kiprop) await call('PATCH', `/users/${kiprop.id || kiprop._id}`, { token: A, body: { unlock: true } })
const insp = await call('POST', '/auth/login', { body: { email: 'otieno.barasa@afyahakiki.go.ke', password: PASSWORD } })
const I = insp.data.token
ok('TC1c Inspector cannot manage registry records', (await call('GET', '/practitioners', { token: I })).status === 403)
ok('TC1d Protected route needs a token', (await call('GET', '/alerts')).status === 401)

// Find the sample practitioner through the public search, then fetch its QR text
const search = await call('GET', '/search?q=Amina&type=P')
const hit = search.data.results?.[0]
ok('TC2 Public search by name (3+ chars, max 10)', search.status === 200 && hit?.name?.includes('Amina'), `${search.data.results?.length} result(s)`)
ok('TC2b Search under 3 characters is refused', (await call('GET', '/search?q=Am')).status === 400)
const cred = await call('GET', `/credentials/${hit.credentialId}`, { token: A })
const qr = cred.data.credential.qrText

// TC3 genuine credential
const v1 = await call('POST', '/verify', { body: { qrText: qr, location: { lat: -1.3, lng: 36.807 }, deviceId: 'smoke-test' } })
ok('TC3 Genuine QR returns VALID with photo and category', v1.data.result === 'VALID' && !!v1.data.subject?.photoUrl && !!v1.data.subject?.category, `${v1.ms.toFixed(0)} ms`)

// TC4 tampered credential (name changed, original signature kept)
const [, p64, sig, kid] = qr.split('.')
const tamperedPayload = Buffer.from(p64, 'base64url').toString().replace(/"nm":"[^"]*"/, '"nm":"Dr. Forged Name"')
const tampered = `AFH1.${Buffer.from(tamperedPayload).toString('base64url')}.${sig}.${kid}`
const v2 = await call('POST', '/verify', { body: { qrText: tampered } })
ok('TC4 Tampered QR returns INVALID_SIGNATURE and no licence data', v2.data.result === 'INVALID_SIGNATURE' && !v2.data.subject)
const v3 = await call('POST', '/verify', { body: { qrText: 'https://example.com/not-a-credential' } })
ok('TC4b Non-AfyaHakiki QR is rejected', v3.data.result === 'INVALID_SIGNATURE')

// TC5 suspension takes effect at the very next scan (FR8)
const sus = await call('PATCH', `/credentials/${hit.credentialId}/status`, { token: A, body: { status: 'SUSPENDED', reason: 'Smoke test suspension' } })
const v4 = await call('POST', '/verify', { body: { qrText: qr } })
ok('TC5 Suspended credential returns SUSPENDED on next scan', sus.status === 200 && v4.data.result === 'SUSPENDED')
await call('PATCH', `/credentials/${hit.credentialId}/status`, { token: A, body: { status: 'ACTIVE', reason: 'Smoke test reinstated' } })
ok('TC5b Reinstated credential returns VALID again', (await call('POST', '/verify', { body: { qrText: qr } })).data.result === 'VALID')

// TC6 impossible travel: Nairobi then Mombasa a moment later
const before = (await call('GET', '/alerts?limit=200', { token: A })).data.total
await call('POST', '/verify', { body: { qrText: qr, location: { lat: -1.286, lng: 36.817 }, deviceId: 'smoke-a' } })
await sleep(300)
await call('POST', '/verify', { body: { qrText: qr, location: { lat: -4.043, lng: 39.668 }, deviceId: 'smoke-b' } })
// Analysis is asynchronous and, against a remote Atlas cluster, can take a few seconds: poll for up to 15 s.
let alerts, travel
for (let i = 0; i < 30 && !travel; i++) {
  await sleep(500)
  alerts = (await call('GET', '/alerts?limit=200', { token: A })).data
  travel = alerts.items.find((a) => a.credentialId === hit.credentialId && a.alertType === 'IMPOSSIBLE_TRAVEL')
}
ok('TC6 Impossible-travel alert raised', !!travel && alerts.total >= before, travel ? `${travel.distanceKm} km, ${travel.speedKmh} km/h, risk ${travel.riskScore}` : 'none')

// TC7 county scoping for inspectors
const nb = (await call('GET', '/alerts?limit=200', { token: I })).data.items
ok('TC7 Nairobi inspector sees only Nairobi alerts', nb.every((a) => a.county === 'Nairobi' || (a.involvedCounties || []).includes('Nairobi')), `${nb.length} alert(s)`)

// TC8 audit trail recorded the administrative actions
const log = (await call('GET', '/audit?q=Smoke', { token: A })).data
ok('TC8 Status changes written to the audit trail', log.total >= 2, `${log.total} entries`)

// NFR5 performance: 50 verifications
const times = []
for (let i = 0; i < 50; i++) times.push((await call('POST', '/verify', { body: { qrText: qr } })).ms)
times.sort((a, b) => a - b)
const mean = times.reduce((a, b) => a + b, 0) / times.length
const p95 = times[Math.ceil(0.95 * times.length) - 1]
ok('NFR5 Mean verification time under 2.0 s', mean < 2000, `mean ${mean.toFixed(0)} ms, p95 ${p95.toFixed(0)} ms, n=50`)

console.log(failed ? `\n${failed} test(s) failed.` : '\nAll API tests passed.')
console.log('Tip: run npm run db:seed to restore the original demo data.')
process.exit(failed ? 1 : 0)
