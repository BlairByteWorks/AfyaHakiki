import { AnomalyAlert, AuditLog, Credential, Facility, FraudReport, Practitioner, ScanEvent, SigningKey, User } from '../models/index.js'
import { alertCountyScope, countyScope } from '../middleware/auth.js'
import { getThresholds } from '../services/settings.service.js'

/**
 * Authenticated pilot-workspace read model, never a public registry dump.
 * Inspectors receive only their county's cases/scans and the subjects needed
 * to investigate them (a referenced subject may be registered in another county).
 */
export async function workspace(req, res) {
  const admin = req.user.role === 'ADMIN'
  if (admin) {
    const [alerts, reports, scans, practitioners, facilities, credentials, users, audit, keys, thresholds] = await Promise.all([
      AnomalyAlert.find({}).populate('assignedTo', 'fullName').populate('assignedInspectors', 'fullName county').lean(),
      FraudReport.find({}).populate('assignedTo', 'fullName').populate('assignedInspectors', 'fullName county').lean(),
      ScanEvent.find({}).sort({ scannedAt: -1 }).lean(),
      Practitioner.find({}).lean(),
      Facility.find({}).lean(),
      Credential.find({}).lean(),
      User.find({}).select('fullName email role county status lockedUntil lastLoginAt').lean(),
      AuditLog.find().sort({ timestamp: -1 }).lean(),
      SigningKey.find().select('keyId publicKeyPem status createdAt').lean(),
      getThresholds(),
    ])
    return res.set('Cache-Control', 'no-store').json({ practitioners, facilities, credentials, alerts, reports, scans, users, audit, keys, thresholds })
  }

  const scope = countyScope(req.user)
  const alertScope = alertCountyScope(req.user)
  const [alerts, reports, countyScans, users, keys, thresholds] = await Promise.all([
    AnomalyAlert.find(alertScope).populate('assignedTo', 'fullName').populate('assignedInspectors', 'fullName county').lean(),
    FraudReport.find(alertScope).populate('assignedTo', 'fullName').populate('assignedInspectors', 'fullName county').lean(),
    ScanEvent.find(scope).sort({ scannedAt: -1 }).lean(),
    User.find({ _id: req.user._id }).select('fullName email role county status lockedUntil lastLoginAt').lean(),
    SigningKey.find().select('keyId publicKeyPem status createdAt').lean(),
    getThresholds(),
  ])
  // An authorized county case can cite scans from another county: preserve its
  // complete evidence trail without granting access to unrelated cases/scans.
  const citedScans = await ScanEvent.find({ _id: { $in: alerts.flatMap((a) => a.scanIds) } }).lean()
  const scans = [...new Map([...countyScans, ...citedScans].map((scan) => [String(scan._id), scan])).values()]
  const ids = [...new Set([...alerts, ...reports, ...scans].map((x) => x.credentialId).filter(Boolean))]
  const citedCredentials = ids.length === 0 ? [] : await Credential.find({ credentialId: { $in: ids } }).lean()
  const practitioners = await Practitioner.find({
    $or: [
      { county: req.user.county },
      { counties: req.user.county },
      { _id: { $in: citedCredentials.filter((c) => c.subjectType === 'PRACTITIONER').map((c) => c.subjectId) } },
    ],
  }).lean()
  const facilityIds = [
    ...practitioners.flatMap((p) => p.facilityIds),
    ...citedCredentials.filter((c) => c.subjectType === 'FACILITY').map((c) => c.subjectId),
  ]
  const facilities = await Facility.find({
    $or: [
      { county: req.user.county },
      { _id: { $in: facilityIds } },
    ],
  }).lean()
  const subjectIds = [...practitioners.map((p) => p._id), ...facilities.map((f) => f._id)]
  const credentials = await Credential.find({ $or: [{ credentialId: { $in: ids } }, { subjectId: { $in: subjectIds } }] }).lean()
  res.set('Cache-Control', 'no-store').json({ practitioners, facilities, credentials, alerts, reports, scans, users, audit: [], keys, thresholds })
}
