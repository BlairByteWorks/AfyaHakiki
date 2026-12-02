import type { Alert, AssignedInspector, AuditEntry, Credential, Facility, FraudReport, Practitioner, ScanEvent, User } from './catalog'

// API boundary: MongoDB ObjectIds are serialized strings; view models retain
// their original field names so the existing UI does not need a visual rewrite.
type Doc = Record<string, any>
const id = (v: any) => String(v?._id ?? v?.id ?? v ?? '')
const iso = (v: any) => v ? new Date(v).toISOString() : ''
const date = (v: any) => iso(v).slice(0, 10)
const assigned = (v: any) => v?.fullName || (typeof v === 'string' ? v : null)
const assignedList = (v: any): AssignedInspector[] =>
  Array.isArray(v)
    ? v
        .filter((u) => u && typeof u === 'object' && u.fullName)
        .map((u) => ({ id: id(u), name: String(u.fullName), county: String(u.county || '') }))
    : []

export const mapUser = (d: Doc): User => ({
  id: id(d), name: d.fullName, email: d.email, role: d.role, county: d.county,
  passwordHash: '', failed: 0, lockedUntil: d.lockedUntil || null,
  status: d.status || 'ACTIVE', lastLogin: d.lastLoginAt || null,
})
export const mapPractitioner = (d: Doc): Practitioner => {
  const counties: string[] = Array.isArray(d.counties) && d.counties.length > 0 ? d.counties : d.county ? [d.county] : []
  return {
    id: id(d), name: d.fullName ?? d.name, regNo: d.regNo, category: d.category,
    specialty: d.specialty || '', photo: d.photoUrl || '', county: d.county || counties[0] || '', counties,
    status: d.licenceStatus || (d.status === 'VALID' ? 'ACTIVE' : d.status) || 'ACTIVE',
    licenceExpiry: date(d.licenceExpiry), facilityIds: (d.facilityIds || []).map(id), createdAt: iso(d.createdAt),
  }
}
export const mapFacility = (d: Doc): Facility => ({
  id: id(d), credentialId: d.credentialId || undefined, name: d.name, code: d.facilityCode || '', category: d.category,
  county: d.county, photo: d.photoUrl || '', ownership: d.ownership || '', level: d.level || 0,
  lat: d.location?.coordinates?.[1] ?? d.location?.lat ?? 0,
  lng: d.location?.coordinates?.[0] ?? d.location?.lng ?? 0,
  status: d.licenceStatus || (d.status === 'VALID' ? 'ACTIVE' : d.status) || 'ACTIVE',
  licenceExpiry: date(d.licenceExpiry),
})
export const mapCredential = (d: Doc): Credential => ({
  id: d.credentialId, subjectType: d.subjectType, subjectId: id(d.subjectId),
  payloadHash: d.payloadHash || '', signature: d.signature || '', kid: d.keyId || '',
  status: d.status, issuedAt: iso(d.issuedAt), expiresAt: date(d.expiresAt),
  qrText: d.qrText || '', issuedBy: id(d.issuedBy), history: d.history || [],
})
export const mapScan = (d: Doc): ScanEvent => ({
  id: id(d), credentialId: d.credentialId || null, channel: d.channel,
  result: d.result, lat: d.location?.coordinates?.[1] ?? d.lat ?? null,
  lng: d.location?.coordinates?.[0] ?? d.lng ?? null, county: d.county || null,
  deviceHash: d.deviceHash || '', responseMs: typeof d.responseMs === 'number' ? d.responseMs : null,
  at: iso(d.scannedAt ?? d.checkedAt), reason: d.reason,
})
export const mapAlert = (d: Doc): Alert => ({
  id: id(d), credentialId: d.credentialId, type: d.alertType, risk: d.riskScore,
  detail: d.detail, scanIds: (d.scanIds || []).map(id), status: d.status,
  county: d.county,
  involvedCounties: Array.isArray(d.involvedCounties) && d.involvedCounties.length > 0 ? d.involvedCounties : d.county ? [d.county] : [],
  createdAt: iso(d.createdAt), assignedTo: assigned(d.assignedTo),
  assignedInspectors: assignedList(d.assignedInspectors),
  inspectorReport: d.inspectorReport,
  inspectorReports: Array.isArray(d.inspectorReports) && d.inspectorReports.length > 0 ? d.inspectorReports : d.inspectorReport ? [d.inspectorReport] : [],
  notes: d.notes || [], distanceKm: d.distanceKm,
  minutes: d.minutes, speedKmh: d.speedKmh,
})
export const mapReport = (d: Doc): FraudReport => ({
  id: id(d), reference: d.reference, credentialId: d.credentialId || null, scanId: d.scanId ? id(d.scanId) : null,
  subjectName: d.subjectName, county: d.county,
  involvedCounties: Array.isArray(d.involvedCounties) && d.involvedCounties.length > 0 ? d.involvedCounties : d.county ? [d.county] : [],
  description: d.description,
  contact: d.contact || '', status: d.status, at: iso(d.submittedAt), assignedTo: assigned(d.assignedTo),
  assignedInspectors: assignedList(d.assignedInspectors),
  inspectorReport: d.inspectorReport,
  inspectorReports: Array.isArray(d.inspectorReports) && d.inspectorReports.length > 0 ? d.inspectorReports : d.inspectorReport ? [d.inspectorReport] : [],
  notes: d.notes || [],
})
export const mapAudit = (d: Doc): AuditEntry => ({
  id: id(d), actor: d.actorName, action: d.action, entity: d.entityType,
  at: iso(d.timestamp), ip: d.ipAddress || '',
})
