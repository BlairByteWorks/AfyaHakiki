import 'dotenv/config'
import crypto from 'node:crypto'
import path from 'node:path'
import fs from 'node:fs'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { connectDB, disconnectDB } from '../config/db.js'
import { AnomalyAlert, AuditLog, Credential, Facility, FraudReport, Practitioner, ScanEvent, Setting, SigningKey, User } from '../models/index.js'
import { DEFAULT_THRESHOLDS } from '../services/settings.service.js'
import { canonical, encodeQr, generateSigningKey, loadPrivateKey, sha256Hex, signPayload } from '../utils/crypto.js'
import { haversineKm, toPoint } from '../utils/geo.js'
import { FACILITIES, FACILITY_PHOTOS, PRACTITIONERS, TOWNS, USERS, regNoFor } from './data.js'

const KEY_ID = 'kmpdc-2026-01'
const KEY_DIR = path.resolve(process.env.KEY_DIR || './keys')
const PASSWORD = process.env.SEED_STAFF_PASSWORD || 'Verify#2026'

const days = (n) => new Date(Date.now() + n * 86400000)
const minutesAgo = (n) => new Date(Date.now() - n * 60000)
const dateOnly = (d) => d.toISOString().slice(0, 10)
const credentialCode = () => Array.from(crypto.randomBytes(6), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('')
const jitter = (p, km = 0.8) => { const d = (Math.random() * km) / 111, t = Math.random() * 2 * Math.PI; return { lat: p.lat + d * Math.cos(t), lng: p.lng + d * Math.sin(t) } }
const devices = ['a91f03c2e5', 'b77e19d4f1', 'c40d8a11b2', 'd2be6f90c3', 'e5a1c3b8d4', 'f19c2e07a5']

async function main() {
  await connectDB()
  const resetModels = [Practitioner, Facility, Credential, SigningKey, ScanEvent, AnomalyAlert, FraudReport, AuditLog, Setting]

  // 1. Start clean: drop registry, credential and log/alert/report collections.
  const existing = (await mongoose.connection.db.listCollections().toArray()).map((c) => c.name)
  for (const m of resetModels) if (existing.includes(m.collection.collectionName)) await m.collection.drop()
  for (const m of [User, ...resetModels]) {
    if (!existing.includes(m.collection.collectionName) || resetModels.includes(m)) await m.createCollection().catch(() => { })
    await m.syncIndexes()
  }
  await Setting.create({ key: 'anomaly_thresholds', value: DEFAULT_THRESHOLDS, updatedBy: 'Seed' })
  console.log('1/5  Collections, indexes and default thresholds initialized (all logs, alerts and reports cleared)');

  // 2. Signing key: private key to KEY_DIR (never the database), public key to signing_keys.
  const keyFile = path.join(KEY_DIR, `${KEY_ID}.private.pem`)
  let publicKeyPem
  if (fs.existsSync(keyFile)) publicKeyPem = crypto.createPublicKey(fs.readFileSync(keyFile)).export({ type: 'spki', format: 'pem' })
  else publicKeyPem = generateSigningKey(KEY_ID, KEY_DIR).publicKeyPem
  await SigningKey.create({ keyId: KEY_ID, publicKeyPem, status: 'ACTIVE' })
  const privateKey = loadPrivateKey(KEY_ID, KEY_DIR)
  console.log(`2/5  Signing key ${KEY_ID} ready (private key: ${keyFile})`)

  // 3. Staff accounts (preserve existing accounts if present so active sessions remain valid).
  let users = await User.find()
  if (users.length === 0) {
    const passwordHash = await bcrypt.hash(PASSWORD, 12)
    users = await User.insertMany(USERS.map(([fullName, email, role, county]) => ({ fullName, email, role, county, passwordHash })))
  }
  const admin = users.find((u) => u.role === 'ADMIN') || users[0]
  console.log(`3/5  ${users.length} staff accounts ready`)

  // 4. Facilities and practitioners with sequential registration numbers per category / county.
  const facilityDocs = await Facility.insertMany(FACILITIES.map(([key, facilityCode, name, category, level, ownership, county, lat, lng, licenceStatus, d]) => ({ facilityCode, name, category, level, ownership, county, photoUrl: FACILITY_PHOTOS[key] || '', location: toPoint({ lat, lng }), licenceStatus, licenceExpiry: days(d) })))
  const facByKey = Object.fromEntries(FACILITIES.map((f, i) => [f[0], facilityDocs[i]]))
  const practitionerDocs = await Practitioner.insertMany(PRACTITIONERS.map((p, i) => ({ regNo: regNoFor(p, i), fullName: p.fullName, category: p.category, specialty: p.specialty, photoUrl: p.photoUrl, county: p.county, counties: [p.county], facilityIds: p.facilities.map((k) => facByKey[k]._id), licenceStatus: p.status, licenceExpiry: days(p.days) })))
  const pracByKey = Object.fromEntries(PRACTITIONERS.map((p, i) => [p.key, practitionerDocs[i]]))
  console.log(`4/5  ${facilityDocs.length} facilities and ${practitionerDocs.length} practitioners seeded with sequential registration numbers`)

  // 5. Signed credentials (FR6, FR7): canonical payload, SHA-256 digest, ECDSA signature, QR text.
  const issue = (doc, subjectType) => {
    const credentialId = credentialCode()
    const issuedAt = minutesAgo(60 * 24 * 40)
    const isP = subjectType === 'PRACTITIONER'
    const payload = canonical({ v: 1, cid: credentialId, typ: isP ? 'P' : 'F', reg: isP ? doc.regNo : doc.facilityCode, nm: isP ? doc.fullName : doc.name, cat: doc.category, iat: dateOnly(issuedAt), exp: dateOnly(doc.licenceExpiry) })
    const signature = signPayload(payload, privateKey)
    return { credentialId, subjectType, subjectId: doc._id, subjectModel: isP ? 'Practitioner' : 'Facility', payload, payloadHash: sha256Hex(payload), signature, keyId: KEY_ID, qrText: encodeQr(payload, signature, KEY_ID), status: doc.licenceStatus, issuedAt, expiresAt: doc.licenceExpiry, issuedBy: admin._id, history: [{ at: issuedAt, status: doc.licenceStatus, reason: 'Credential issued', by: admin.fullName }] }
  }
  const credentials = await Credential.insertMany([...practitionerDocs.map((d) => issue(d, 'PRACTITIONER')), ...facilityDocs.map((d) => issue(d, 'FACILITY'))])
  const credOf = (doc) => credentials.find((c) => String(c.subjectId) === String(doc._id))
  console.log(`5/5  ${credentials.length} signed credentials issued`)

  console.log('\nSeed complete. Sample QR text for testing (Dr. Amina Wanjiru Kariuki):')
  console.log(credOf(pracByKey.P1).qrText)
  await disconnectDB()
}

main().catch(async (err) => { console.error('Seed failed:', err.message); await disconnectDB().catch(() => { }); process.exit(1) })
