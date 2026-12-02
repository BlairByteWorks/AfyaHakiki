import QRCode from 'qrcode'
import { z } from 'zod'
import { Credential, ScanEvent } from '../models/index.js'
import { AppError } from '../middleware/errors.js'
import { audit } from '../services/audit.service.js'
import { liveResult, resignCredential, subjectOf } from '../services/credential.service.js'

export const statusSchema = z.object({ status: z.enum(['ACTIVE', 'SUSPENDED', 'REVOKED']), reason: z.string().trim().min(4, 'A reason is required').max(300) })
export const renewSchema = z.object({ years: z.number().int().min(1).max(5).default(1) })

async function load(credentialId) {
  const cred = await Credential.findOne({ credentialId })
  if (!cred) throw new AppError(404, 'Credential not found')
  return cred
}

export async function getCredential(req, res) {
  const cred = await load(req.params.credentialId)
  const subject = await subjectOf(cred)
  const scans = await ScanEvent.find({ credentialId: cred.credentialId }).sort({ scannedAt: -1 }).limit(20).lean()
  res.json({ credential: { ...cred.toObject(), liveStatus: liveResult(cred) }, subject, recentScans: scans })
}

/** FR7: QR code as a PNG image, ready for the printable certificate. */
export async function credentialQr(req, res) {
  const cred = await load(req.params.credentialId)
  const png = await QRCode.toBuffer(cred.qrText, { errorCorrectionLevel: 'M', margin: 1, width: 600, color: { dark: '#0B2545', light: '#FFFFFF' } })
  res.type('png').set('Cache-Control', 'no-store').send(png)
}

/** FR8: suspend, reinstate or revoke. Takes effect at the very next scan; no reprint. */
export async function setStatus(req, res) {
  const cred = await load(req.params.credentialId)
  const { status, reason } = req.valid.body
  if (cred.status === 'REVOKED') throw new AppError(409, 'A revoked credential cannot be changed. Issue a new registration instead.')
  if (status === 'ACTIVE' && cred.status !== 'SUSPENDED') throw new AppError(409, 'Only a suspended credential can be reinstated')
  if (status === cred.status) throw new AppError(409, `Credential is already ${status.toLowerCase()}`)
  const subject = await subjectOf(cred)
  cred.status = status
  if (status === 'REVOKED') cred.revocationReason = reason
  cred.history.unshift({ at: new Date(), status, reason, by: req.user.fullName })
  await cred.save()
  subject.licenceStatus = status
  await subject.save()
  const verb = { ACTIVE: 'Reinstated', SUSPENDED: 'Suspended', REVOKED: 'Revoked' }[status]
  await audit(req, `${verb} credential ${cred.credentialId} of ${subject.fullName ?? subject.name} (reason: ${reason})`, 'Credential', cred.credentialId)
  res.json({ credential: { ...cred.toObject(), liveStatus: liveResult(cred) } })
}

/** FR8: renewal extends the expiry and re-signs with the active key (new QR to print). */
export async function renew(req, res) {
  const cred = await load(req.params.credentialId)
  if (cred.status === 'REVOKED') throw new AppError(409, 'A revoked credential cannot be renewed')
  const { years } = req.valid.body
  const subject = await subjectOf(cred)
  subject.licenceExpiry = new Date(Date.now() + years * 365 * 86400000)
  if (subject.licenceStatus === 'EXPIRED') subject.licenceStatus = 'ACTIVE'
  await subject.save()
  if (cred.status === 'EXPIRED') cred.status = 'ACTIVE'
  await resignCredential(cred, subject, `Renewed until ${subject.licenceExpiry.toISOString().slice(0, 10)}`, req.user)
  await audit(req, `Renewed credential ${cred.credentialId} of ${subject.fullName ?? subject.name} for ${years} year(s)`, 'Credential', cred.credentialId)
  res.json({ credential: { ...cred.toObject(), liveStatus: liveResult(cred) }, reprintRequired: true })
}
