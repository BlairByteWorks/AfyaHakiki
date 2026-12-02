import { z } from 'zod'
import { COUNTY_NAMES } from '../config/counties.js'
import { AnomalyAlert, AuditLog, Credential, Facility, FraudReport, Practitioner, ScanEvent, User } from '../models/index.js'
import { alertCountyScope, assertAlertCountyAccess, assertCountyAccess, countyScope } from '../middleware/auth.js'
import { AppError } from '../middleware/errors.js'
import { audit } from '../services/audit.service.js'
import { liveResult, subjectOf } from '../services/credential.service.js'
import { caseDecision } from '../services/case-workflow.js'

const page = { page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(200).default(50) }

/** Adds a short subject summary (name, category, photo) to items that carry a credentialId. */
async function withSubjects(items) {
  const ids = [...new Set(items.map((i) => i.credentialId).filter(Boolean))]
  const creds = await Credential.find({ credentialId: { $in: ids } }, 'credentialId subjectType subjectId').lean()
  const [ps, fs] = await Promise.all([
    Practitioner.find({ _id: { $in: creds.filter((c) => c.subjectType === 'PRACTITIONER').map((c) => c.subjectId) } }, 'fullName regNo category photoUrl').lean(),
    Facility.find({ _id: { $in: creds.filter((c) => c.subjectType === 'FACILITY').map((c) => c.subjectId) } }, 'name facilityCode category').lean(),
  ])
  return items.map((i) => {
    const c = creds.find((x) => x.credentialId === i.credentialId)
    if (!c) return { ...i, subject: null }
    const p = ps.find((x) => String(x._id) === String(c.subjectId))
    const f = fs.find((x) => String(x._id) === String(c.subjectId))
    return { ...i, subject: p ? { type: 'PRACTITIONER', id: p._id, name: p.fullName, regNo: p.regNo, category: p.category, photoUrl: p.photoUrl } : f ? { type: 'FACILITY', id: f._id, name: f.name, facilityCode: f.facilityCode, category: f.category } : null }
  })
}

/* ---------------- alerts (FR14, FR15) ---------------- */
export const alertListSchema = z.object({ status: z.enum(['OPEN', 'INVESTIGATING', 'RESOLVED', 'ESCALATED', 'ACTIVE']).optional(), county: z.enum(COUNTY_NAMES).optional(), ...page })
export const alertUpdateSchema = z.object({
  status: z.enum(['OPEN', 'INVESTIGATING', 'RESOLVED', 'ESCALATED']).optional(),
  note: z.string().trim().min(2).max(2000).optional(),
  finding: z.enum(['ESCALATED', 'ERRONEOUS']).optional(),
  action: z.literal('ASSIGN').optional(),
  county: z.enum(COUNTY_NAMES).optional(),
}).refine((b) => b.status || b.note || b.finding || b.action, 'Provide an action or note')

export async function listAlerts(req, res) {
  const { status, county, page: p, limit } = req.valid.query
  const filter = { ...alertCountyScope(req.user) }
  if (county && req.user.role === 'ADMIN') filter.$or = [{ county }, { involvedCounties: county }]
  if (status === 'ACTIVE') filter.status = { $in: ['OPEN', 'INVESTIGATING', 'ESCALATED'] }
  else if (status) filter.status = status
  const [items, total] = await Promise.all([
    AnomalyAlert.find(filter).populate('assignedTo', 'fullName').populate('assignedInspectors', 'fullName county').sort({ riskScore: -1, createdAt: -1 }).skip((p - 1) * limit).limit(limit).lean(),
    AnomalyAlert.countDocuments(filter),
  ])
  res.json({ total, page: p, limit, items: await withSubjects(items) })
}

export async function getAlert(req, res) {
  const alert = await AnomalyAlert.findById(req.params.id).populate('assignedTo', 'fullName').populate('assignedInspectors', 'fullName county').lean()
  if (!alert) throw new AppError(404, 'Alert not found')
  assertAlertCountyAccess(req.user, alert)
  const cred = await Credential.findOne({ credentialId: alert.credentialId })
  const subject = cred ? await subjectOf(cred) : null
  const registered = !subject ? [] : cred.subjectType === 'FACILITY' ? [subject] : await Facility.find({ _id: { $in: subject.facilityIds } })
  const scans = await ScanEvent.find({ _id: { $in: alert.scanIds } }).sort({ scannedAt: 1 }).lean()
  res.json({
    alert: (await withSubjects([alert]))[0],
    scans: scans.map((s) => ({ ...s, lat: s.location?.coordinates[1] ?? null, lng: s.location?.coordinates[0] ?? null })),
    registeredFacilities: registered.map((f) => ({ id: f._id, name: f.name, lat: f.location.coordinates[1], lng: f.location.coordinates[0] })),
  })
}

async function updateCase(req, Model, kind) {
  const record = await Model.findById(req.params.id)
  if (!record) throw new AppError(404, 'Case not found')
  assertAlertCountyAccess(req.user, record)
  const body = req.valid.body
  const { note, finding, investigating } = caseDecision(req.user, record, body, kind)
  if (body.action === 'ASSIGN') {
    const targetCounties = body.county
      ? [body.county]
      : [...new Set([record.county, ...(record.involvedCounties || [])].filter(Boolean))]
    const found = (
      await Promise.all(
        targetCounties.map((co) => User.findOne({ role: 'INSPECTOR', county: co, status: 'ACTIVE' }).sort({ _id: 1 })),
      )
    ).filter(Boolean)
    if (body.county && found.length === 0) {
      throw new AppError(409, `No active inspector is available for ${body.county} County`)
    }
    if (found.length === 0) {
      throw new AppError(409, 'No active inspector is available for the involved counties')
    }
    const existingIds = new Set((record.assignedInspectors || []).map(String))
    if (record.assignedTo) existingIds.add(String(record.assignedTo))
    const newlyAdded = []
    for (const insp of found) {
      if (!existingIds.has(String(insp._id))) {
        existingIds.add(String(insp._id))
        newlyAdded.push(insp)
      }
    }
    record.assignedInspectors = [...existingIds]
    if (!record.assignedTo) record.assignedTo = found[0]._id
    record.involvedCounties = [...new Set([...(record.involvedCounties || []), record.county, ...targetCounties].filter(Boolean))]
    const listed = (newlyAdded.length > 0 ? newlyAdded : found).map((i) => `${i.fullName} (${i.county})`).join(', ')
    record.notes.push({ by: req.user.fullName, text: `Assigned to ${listed}`, at: new Date() })
  } else {
    if (req.user.role === 'INSPECTOR') {
      if (!record.assignedTo) record.assignedTo = req.user._id
      const existingIds = new Set((record.assignedInspectors || []).map(String))
      if (!existingIds.has(String(req.user._id))) {
        record.assignedInspectors = [...existingIds, req.user._id]
      }
    }
    if (finding) {
      const report = { userId: req.user._id, by: req.user.fullName, county: req.user.county, at: new Date(), finding, reason: note }
      record.inspectorReport = report
      const others = (record.inspectorReports || []).filter((r) => r.county !== req.user.county)
      record.inspectorReports = [...others, report]
      record.involvedCounties = [...new Set([...(record.involvedCounties || []), record.county, req.user.county].filter(Boolean))]
      record.status = record.inspectorReports.some((r) => r.finding === 'ESCALATED') ? 'ESCALATED' : investigating
    } else if (body.status) record.status = body.status
    if (note) {
      const prefix = finding ? `[${req.user.county} · ${finding}] ` : ''
      record.notes.push({ at: new Date(), by: req.user.fullName, text: `${prefix}${note}` })
    }
    record.resolvedAt = ['RESOLVED', 'ACTIONED', 'DISMISSED'].includes(record.status) ? new Date() : null
  }
  await record.save()
  await audit(req, `${kind} ${record.reference || record._id}: ${body.action || record.status}${note ? `; ${note}` : ''}`, kind === 'alert' ? 'Alert' : 'Fraud report', record._id)
  return record
}

export async function updateAlert(req, res) {
  res.json({ alert: await updateCase(req, AnomalyAlert, 'alert') })
}

export const credentialDecisionSchema = z.object({
  action: z.enum(['RESOLVE_ONLY', 'SUSPEND_AND_RESOLVE', 'REVOKE_AND_RESOLVE']),
  reason: z.string().trim().min(4, 'A reason is required').max(1000),
})

export async function decideCredentialAlerts(req, res) {
  const { action, reason } = req.valid.body
  const cred = await Credential.findOne({ credentialId: req.params.credentialId })
  if (!cred) throw new AppError(404, 'Credential not found')
  const subject = await subjectOf(cred)
  const alerts = await AnomalyAlert.find({ credentialId: cred.credentialId, status: { $ne: 'RESOLVED' } })

  if (action === 'SUSPEND_AND_RESOLVE' || action === 'REVOKE_AND_RESOLVE') {
    const targetStatus = action === 'SUSPEND_AND_RESOLVE' ? 'SUSPENDED' : 'REVOKED'
    if (cred.status === 'REVOKED' && targetStatus === 'SUSPENDED') {
      throw new AppError(409, 'A revoked credential cannot be changed. Issue a new registration instead.')
    }
    if (cred.status !== targetStatus) {
      cred.status = targetStatus
      if (targetStatus === 'REVOKED') cred.revocationReason = reason
      cred.history.unshift({ at: new Date(), status: targetStatus, reason, by: req.user.fullName })
      await cred.save()
      subject.licenceStatus = targetStatus
      await subject.save()
      const verb = targetStatus === 'SUSPENDED' ? 'Suspended' : 'Revoked'
      await audit(req, `${verb} credential ${cred.credentialId} of ${subject.fullName ?? subject.name} (reason: ${reason})`, 'Credential', cred.credentialId)
    }
  }

  const actionLabel = action === 'SUSPEND_AND_RESOLVE' ? 'SUSPENDED' : action === 'REVOKE_AND_RESOLVE' ? 'REVOKED' : 'RESOLVED'
  const now = new Date()
  await Promise.all(
    alerts.map((alert) => {
      alert.status = 'RESOLVED'
      alert.resolvedAt = now
      alert.notes.push({ at: now, by: req.user.fullName, text: `[${actionLabel}] ${reason}` })
      return alert.save()
    })
  )
  await audit(
    req,
    `Resolved ${alerts.length} alert(s) for credential ${cred.credentialId}: ${action}; ${reason}`,
    'Alert',
    cred.credentialId
  )
  res.json({ credential: { ...cred.toObject(), liveStatus: liveResult(cred) }, resolvedCount: alerts.length })
}

/* ---------------- fraud reports (FR16) ---------------- */
export const reportListSchema = z.object({ status: z.enum(['NEW', 'UNDER_REVIEW', 'ESCALATED', 'ACTIONED', 'DISMISSED']).optional(), ...page })
export const reportUpdateSchema = z.object({
  status: z.enum(['NEW', 'UNDER_REVIEW', 'ESCALATED', 'ACTIONED', 'DISMISSED']).optional(),
  note: z.string().trim().min(2).max(2000).optional(),
  finding: z.enum(['ESCALATED', 'DISMISS_RECOMMENDED']).optional(),
  action: z.literal('ASSIGN').optional(),
  county: z.enum(COUNTY_NAMES).optional(),
}).refine((b) => b.status || b.note || b.finding || b.action, 'Provide an action or note')

export async function listReports(req, res) {
  const { status, page: p, limit } = req.valid.query
  const filter = { ...alertCountyScope(req.user), ...(status ? { status } : {}) }
  const [items, total] = await Promise.all([
    FraudReport.find(filter).populate('assignedTo', 'fullName').populate('assignedInspectors', 'fullName county').sort({ submittedAt: -1 }).skip((p - 1) * limit).limit(limit).lean(),
    FraudReport.countDocuments(filter),
  ])
  res.json({ total, page: p, limit, items: await withSubjects(items) })
}

export async function updateReport(req, res) {
  res.json({ report: await updateCase(req, FraudReport, 'report') })
}

/* ---------------- scan log (FR13) and audit trail (FR18) ---------------- */
export const scanListSchema = z.object({ result: z.enum(['VALID', 'INVALID_SIGNATURE', 'NOT_FOUND', 'SUSPENDED', 'REVOKED', 'EXPIRED']).optional(), credentialId: z.string().optional(), from: z.coerce.date().optional(), to: z.coerce.date().optional(), ...page })

export async function listScans(req, res) {
  const { result, credentialId, from, to, page: p, limit } = req.valid.query
  const filter = { ...countyScope(req.user) }
  if (result) filter.result = result
  if (credentialId) filter.credentialId = credentialId
  if (from || to) filter.scannedAt = { ...(from ? { $gte: from } : {}), ...(to ? { $lte: to } : {}) }
  const [items, total] = await Promise.all([ScanEvent.find(filter).sort({ scannedAt: -1 }).skip((p - 1) * limit).limit(limit).lean(), ScanEvent.countDocuments(filter)])
  res.json({ total, page: p, limit, items: await withSubjects(items.map((s) => ({ ...s, lat: s.location?.coordinates[1] ?? null, lng: s.location?.coordinates[0] ?? null }))) })
}

export const auditListSchema = z.object({ q: z.string().trim().optional(), ...page })

export async function listAudit(req, res) {
  const { q, page: p, limit } = req.valid.query
  const filter = q ? { $or: [{ action: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }, { actorName: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }] } : {}
  const [items, total] = await Promise.all([AuditLog.find(filter).sort({ timestamp: -1 }).skip((p - 1) * limit).limit(limit).lean(), AuditLog.countDocuments(filter)])
  res.json({ total, page: p, limit, items })
}
