import crypto from 'node:crypto'
import { nearestCounty } from '../config/counties.js'
import { Credential, Facility, ScanEvent, SigningKey } from '../models/index.js'
import { decodeQr, verifyPayload } from '../utils/crypto.js'
import { toPoint } from '../utils/geo.js'
import { dispatchAnalysis } from './analytics.client.js'
import { liveResult, subjectOf } from './credential.service.js'

const REASONS = {
  NOT_AFH: 'This is not an AfyaHakiki credential QR code.',
  UNKNOWN_KEY: 'The certificate was signed with a key that the regulator never issued.',
  BAD_SIGNATURE: 'The digital signature does not match the details on this certificate. It has been altered or forged.',
  NOT_FOUND: 'The signature is genuine but no matching credential exists in the registry.',
}

/** Public view of the subject: only what FR11 requires to be shown. */
async function publicSubject(cred, subject) {
  if (cred.subjectType === 'PRACTITIONER') {
    const facilities = await Facility.find({ _id: { $in: subject.facilityIds } }, 'name category county photoUrl facilityCode level ownership')
    const facCreds = await Credential.find({ subjectId: { $in: facilities.map((f) => f._id) }, subjectType: 'FACILITY' }, 'credentialId subjectId').lean()
    const counties = subject.counties?.length ? subject.counties : Array.from(new Set([subject.county, ...facilities.map((f) => f.county)].filter(Boolean)))
    return {
      id: subject._id,
      type: 'PRACTITIONER',
      name: subject.fullName,
      category: subject.category,
      regNo: subject.regNo,
      specialty: subject.specialty,
      photoUrl: subject.photoUrl,
      county: subject.county,
      counties,
      licenceExpiry: subject.licenceExpiry,
      facilities: facilities.map((f) => {
        const fc = facCreds.find((x) => String(x.subjectId) === String(f._id))
        return {
          id: f._id,
          credentialId: fc?.credentialId || null,
          name: f.name,
          facilityCode: f.facilityCode,
          category: f.category,
          level: f.level,
          ownership: f.ownership,
          county: f.county,
          photoUrl: f.photoUrl || '',
        }
      }),
    }
  }
  const [lng, lat] = subject.location.coordinates
  return { id: subject._id, type: 'FACILITY', name: subject.name, category: subject.category, facilityCode: subject.facilityCode, level: subject.level, ownership: subject.ownership, county: subject.county, photoUrl: subject.photoUrl || '', licenceExpiry: subject.licenceExpiry, location: { lat, lng } }
}

function whereFrom(loc) {
  if (!loc || typeof loc.lat !== 'number' || typeof loc.lng !== 'number') return { location: undefined, county: null, accuracyM: null }
  return { location: toPoint(loc), county: loc.county || nearestCounty(loc), accuracyM: loc.accuracyM ?? null }
}
const deviceHashOf = (deviceId) => (deviceId ? crypto.createHash('sha256').update(String(deviceId)).digest('hex').slice(0, 16) : 'anonymous')

async function record(started, fields, extra) {
  const responseMs = Number((performance.now() - started).toFixed(1))
  const scan = await ScanEvent.create({ ...fields, responseMs })
  dispatchAnalysis(scan._id) // asynchronous: never delays the result
  return { scanId: scan._id, credentialId: fields.credentialId, location: fields.location ? { lat: fields.location.coordinates[1], lng: fields.location.coordinates[0], county: fields.county } : null, result: fields.result, channel: fields.channel, checkedAt: scan.scannedAt, responseMs, ...extra }
}

/** FR9: QR verification. The signature is checked BEFORE any registry lookup (Figure 4.3). */
export async function verifyQr({ qrText, location, deviceId }) {
  const started = performance.now()
  const base = { channel: 'QR', deviceHash: deviceHashOf(deviceId), ...whereFrom(location) }
  const parsed = decodeQr(qrText)
  if (!parsed) return record(started, { ...base, credentialId: null, result: 'INVALID_SIGNATURE' }, { reason: REASONS.NOT_AFH })
  const key = await SigningKey.findOne({ keyId: parsed.keyId })
  if (!key) return record(started, { ...base, credentialId: null, result: 'INVALID_SIGNATURE' }, { reason: REASONS.UNKNOWN_KEY })
  if (!verifyPayload(parsed.payload, parsed.signature, key.publicKeyPem)) return record(started, { ...base, credentialId: null, result: 'INVALID_SIGNATURE' }, { reason: REASONS.BAD_SIGNATURE })

  let cid = null
  try { cid = JSON.parse(parsed.payload).cid } catch { /* treated as not found */ }
  const cred = cid ? await Credential.findOne({ credentialId: cid }) : null
  if (!cred) return record(started, { ...base, credentialId: null, result: 'NOT_FOUND' }, { reason: REASONS.NOT_FOUND })
  const subject = await subjectOf(cred)
  const result = liveResult(cred)
  return record(started, { ...base, credentialId: cred.credentialId, result }, {
    assurance: {
      signatureVerified: true, algorithm: 'ECDSA P-256 / SHA-256', keyId: key.keyId, keyStatus: key.status, payloadHash: cred.payloadHash,
      // Genuine but older certificate (re-signed after renewal or a name/category change): status is still live.
      superseded: parsed.payload !== cred.payload,
      ...(parsed.payload !== cred.payload ? { note: 'A newer certificate has been issued for this credential. Ask to see the current certificate.' } : {}),
    },
    subject: await publicSubject(cred, subject),
  })
}

/** FR10: a record chosen from search results. Registry match only, no signature assurance. */
export async function verifyManual({ credentialId, location, deviceId }) {
  const started = performance.now()
  const cred = await Credential.findOne({ credentialId })
  const base = { channel: 'MANUAL', deviceHash: deviceHashOf(deviceId), ...whereFrom(location) }
  if (!cred) return record(started, { ...base, credentialId: null, result: 'NOT_FOUND' }, { reason: 'No credential with that ID exists in the registry.' })
  const subject = await subjectOf(cred)
  return record(started, { ...base, credentialId: cred.credentialId, result: liveResult(cred) }, { assurance: { signatureVerified: false, note: 'Registry match only: no certificate signature was checked.' }, subject: await publicSubject(cred, subject) })
}
