import mongoose from 'mongoose'
import { connectDB, disconnectDB } from '../config/db.js'
import * as M from '../models/index.js'
import { decodeQr, verifyPayload } from '../utils/crypto.js'

/** Verifies the seeded database: counts, indexes, signature checks and append-only audit log. */
await connectDB()
let failed = 0
const ok = (label, pass, extra = '') => { console.log(`${pass ? 'PASS' : 'FAIL'}  ${label}${extra ? '  ' + extra : ''}`); if (!pass) failed++ }

console.log('\nCollections')
for (const [name, Model] of Object.entries(M)) {
  const n = await Model.countDocuments()
  const idx = (await Model.collection.indexes()).map((i) => Object.keys(i.key).join('+')).join(', ')
  console.log(`  ${Model.collection.collectionName.padEnd(15)} ${String(n).padStart(4)} docs   indexes: ${idx}`)
}

console.log('\nChecks')
const cred = await M.Credential.findOne({ subjectType: 'PRACTITIONER', status: 'ACTIVE' })
if (!cred) { console.log('FAIL  No credentials found. Run npm run db:seed first.'); await disconnectDB(); process.exit(1) }
const key = await M.SigningKey.findOne({ keyId: cred.keyId })
const qr = decodeQr(cred.qrText)
ok('Genuine credential signature verifies', verifyPayload(qr.payload, qr.signature, key.publicKeyPem))
const tampered = qr.payload.replace(/"nm":"[^"]*"/, '"nm":"Dr. Forged Name"')
ok('Tampered payload is rejected', !verifyPayload(tampered, qr.signature, key.publicKeyPem))
ok('Private key is not stored in the database', !JSON.stringify(await M.SigningKey.find().lean()).includes('PRIVATE KEY'))
const u = await M.User.findOne()
ok('Password hashes are hidden by default', u.passwordHash === undefined)
try { await M.AuditLog.updateOne({}, { action: 'changed' }); ok('Audit log is append-only', false) } catch { ok('Audit log is append-only', true) }
const near = await M.Facility.find({ location: { $near: { $geometry: { type: 'Point', coordinates: [36.817, -1.286] }, $maxDistance: 5000 } } })
ok('2dsphere geospatial query works', near.length > 0, `(${near.length} facilities within 5 km of Nairobi CBD)`)
const s = await M.ScanEvent.findOne({ location: { $exists: true } })
ok('Scan coordinates rounded to 3 d.p.', s.location.coordinates.every((v) => Math.round(v * 1000) / 1000 === v))

console.log(failed ? `\n${failed} check(s) failed.` : '\nAll checks passed. The database is ready for the API.')
await disconnectDB()
process.exit(failed ? 1 : 0)
