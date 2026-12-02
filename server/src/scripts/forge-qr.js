/**
 * Demo helper: builds FORGED / ALTERED QR images from a genuine AfyaHakiki QR text,
 * so you can show the scanner rejecting them.
 *
 * Usage (from server/):
 *   npm run demo:forge
 *   (automatically picks an active credential from MongoDB)
 *
 * Or pass a specific QR text copied from "Copy QR text" in the staff dashboard:
 *   npm run demo:forge -- "AFH1.<real-payload>.<real-signature>.kmpdc-2026-01"
 *
 * Output: server/forged-demo/*.png  (scan these with /scan, or upload them)
 */
import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import QRCode from 'qrcode'
import { connectDB, disconnectDB } from '../config/db.js'
import { Credential } from '../models/index.js'
import { b64url, decodeQr } from '../utils/crypto.js'

let original = process.argv.slice(2).join(' ').trim()
let parsed = null
let payload = null

if (original && !original.startsWith('AFH1.xxxx.')) {
  parsed = decodeQr(original)
  if (parsed) {
    try { payload = JSON.parse(parsed.payload) } catch { parsed = null }
  }
  if (!parsed || !payload) {
    console.error('That QR text is not valid. Use "Copy QR text" from the staff dashboard, or run `npm run demo:forge` with no arguments.')
    process.exit(1)
  }
} else {
  await connectDB()
  const cred = await Credential.findOne({ status: 'ACTIVE' }).lean()
  await disconnectDB()
  if (!cred?.qrText) {
    console.error('No active credential found in MongoDB. Run `npm run db:seed` first or pass a real QR text.')
    process.exit(1)
  }
  original = cred.qrText
  parsed = decodeQr(original)
  payload = JSON.parse(parsed.payload)
  console.log(`Using active credential ${cred.credentialId} (${payload.nm})`)
}

const outDir = path.resolve('./forged-demo')
fs.mkdirSync(outDir, { recursive: true })
const rebuild = (p, signature = parsed.signature, keyId = parsed.keyId) => `AFH1.${b64url(JSON.stringify(p))}.${signature}.${keyId}`

const variants = {
  // 1. Same signature, but the name on the certificate was edited -> signature no longer matches.
  '1-altered-name': rebuild({ ...payload, nm: 'Dr. Fake Impostor' }),
  // 2. Same signature, but the expiry date was extended by 5 years.
  '2-altered-expiry': rebuild({ ...payload, exp: String(Number(String(payload.exp).slice(0, 4)) + 5) + String(payload.exp).slice(4) }),
  // 3. Signed by a key the regulator never issued.
  '3-unknown-key': rebuild(payload, parsed.signature, 'fake-key-9999'),
  // 4. A normal QR code that is not an AfyaHakiki credential at all.
  '4-not-afyahakiki': 'https://example.com/free-medical-licence',
}

for (const [name, text] of Object.entries(variants)) {
  const file = path.join(outDir, `${name}.png`)
  await QRCode.toFile(file, text, { width: 480, margin: 2, errorCorrectionLevel: 'L' })
  console.log('Created', file)
}
console.log('\nGenuine QR is unchanged. Scan the genuine one first (green), then these (red).')
