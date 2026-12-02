import mongoose from 'mongoose'
import { COUNTY_NAMES } from '../config/counties.js'
import { pointSchema } from './common.js'

/** D6 Scan events (FR13): every verification attempt, valid or not. */
const scanEventSchema = new mongoose.Schema(
  {
    credentialId: { type: String, default: null, index: true }, // null when the payload matches nothing
    channel: { type: String, enum: ['QR', 'MANUAL'], required: true },
    result: { type: String, enum: ['VALID', 'INVALID_SIGNATURE', 'NOT_FOUND', 'SUSPENDED', 'REVOKED', 'EXPIRED'], required: true },
    location: { type: pointSchema, default: undefined }, // rounded to 3 d.p.; absent without consent (NFR4)
    accuracyM: { type: Number, default: null },
    county: { type: String, enum: [...COUNTY_NAMES, null], default: null },
    deviceHash: { type: String, required: true }, // hash of a random per-browser id, not a fingerprint
    responseMs: { type: Number, default: null }, // for NFR5 measurement in Chapter Five
    scannedAt: { type: Date, default: Date.now },
  },
  { collection: 'scan_events' },
)

scanEventSchema.index({ credentialId: 1, scannedAt: -1 }) // recent history per credential (anomaly rules)
scanEventSchema.index({ location: '2dsphere' }, { sparse: true })
scanEventSchema.index({ county: 1, scannedAt: -1 })
// Retention (NFR11): scan events are removed automatically after 365 days.
scanEventSchema.index({ scannedAt: 1 }, { expireAfterSeconds: 365 * 24 * 60 * 60 })

/** Coordinates are always rounded to 3 decimal places (about 110 m) before storage. */
scanEventSchema.pre('validate', function (next) {
  if (this.location?.coordinates?.length === 2) this.location.coordinates = this.location.coordinates.map((v) => Math.round(v * 1000) / 1000)
  next()
})

export default mongoose.model('ScanEvent', scanEventSchema)
