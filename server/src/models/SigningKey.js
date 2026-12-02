import mongoose from 'mongoose'

/** D5 Signing keys: public keys only. Private keys stay in the server key store (NFR1). */
const signingKeySchema = new mongoose.Schema(
  {
    keyId: { type: String, required: true, unique: true },
    algorithm: { type: String, default: 'ES256' }, // ECDSA P-256 with SHA-256
    publicKeyPem: { type: String, required: true },
    status: { type: String, enum: ['ACTIVE', 'RETIRED'], default: 'ACTIVE' },
    retiredAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'signing_keys' },
)

export default mongoose.model('SigningKey', signingKeySchema)
