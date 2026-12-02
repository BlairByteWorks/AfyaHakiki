import mongoose from 'mongoose'
import { LICENCE_STATUS } from './common.js'

/** D4 Credentials (FR6-FR8): the signed payload behind each QR certificate. */
const historySchema = new mongoose.Schema(
  { at: { type: Date, default: Date.now }, status: { type: String, enum: LICENCE_STATUS }, reason: String, by: String },
  { _id: false },
)

const credentialSchema = new mongoose.Schema(
  {
    credentialId: { type: String, required: true, unique: true }, // non-guessable, embedded in the QR payload
    subjectType: { type: String, enum: ['PRACTITIONER', 'FACILITY'], required: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, required: true, refPath: 'subjectModel' },
    subjectModel: { type: String, enum: ['Practitioner', 'Facility'], required: true },
    payload: { type: String, required: true }, // canonical JSON that was signed
    payloadHash: { type: String, required: true, match: /^[a-f0-9]{64}$/ }, // SHA-256
    signature: { type: String, required: true }, // ECDSA P-256, base64url
    keyId: { type: String, required: true, ref: 'SigningKey' },
    qrText: { type: String, required: true },
    status: { type: String, enum: LICENCE_STATUS, default: 'ACTIVE' },
    issuedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
    issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    revocationReason: { type: String, default: null },
    history: [historySchema],
  },
  { timestamps: true, collection: 'credentials' },
)

credentialSchema.index({ subjectType: 1, subjectId: 1 })

export default mongoose.model('Credential', credentialSchema)
