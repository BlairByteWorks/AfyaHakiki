import { z } from 'zod'
import { COUNTY_BOUNDS, COUNTY_NAMES, isWithinCountyBounds } from '../config/counties.js'
import { Credential, Facility, Practitioner, ScanEvent } from '../models/index.js'
import { FACILITY_CATEGORIES, LICENCE_STATUS, PRACTITIONER_CATEGORIES } from '../models/common.js'
import { AppError } from '../middleware/errors.js'
import { audit } from '../services/audit.service.js'
import { issueCredential, liveResult, newCredentialId, resignCredential } from '../services/credential.service.js'
import { toPoint } from '../utils/geo.js'
import { allocateNumber } from '../services/registration.service.js'
import { REG_PREFIX, SPECIALTIES_BY_CATEGORY } from '../config/registry.js'

const objectId = z.string().regex(/^[a-f0-9]{24}$/, 'must be an ObjectId')
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const page = { page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(25) }
const futureDate = z.coerce.date().refine((d) => d > new Date(), 'must be in the future')

/* ---------------- practitioners (FR3, FR4) ---------------- */
export const practitionerListSchema = z.object({ q: z.string().trim().optional(), category: z.enum(PRACTITIONER_CATEGORIES).optional(), county: z.enum(COUNTY_NAMES).optional(), status: z.enum(LICENCE_STATUS).optional(), ...page })
const photoUrl = z.string().max(1500000).refine((value) =>
  /^https?:\/\/[^\s]+$/i.test(value) ||
  /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value),
  'Provide a photograph URL or a PNG/JPEG/WebP upload (maximum 1 MB)')
const countiesArray = z.array(z.enum(COUNTY_NAMES)).min(1).max(3).refine((cs) => new Set(cs).size === cs.length, 'Choose distinct counties')
export const practitionerCreateSchema = z.object({ regNo: z.string().trim().min(3).max(40), fullName: z.string().trim().min(3).max(120), category: z.enum(PRACTITIONER_CATEGORIES), specialty: z.string().trim().min(2).max(120), photoUrl, county: z.enum(COUNTY_NAMES), counties: countiesArray.optional(), facilityIds: z.array(objectId).min(1).max(3).refine((ids) => new Set(ids).size === ids.length, 'Choose distinct facilities'), licenceExpiry: futureDate })
export const practitionerUpdateSchema = practitionerCreateSchema.omit({ regNo: true, licenceExpiry: true }).partial()

export async function listPractitioners(req, res) {
  const { q, category, county, status, page: p, limit } = req.valid.query
  const filter = {}
  const clauses = []
  if (q) clauses.push({ $or: [{ fullName: new RegExp(escape(q), 'i') }, { regNo: new RegExp(escape(q), 'i') }] })
  if (county) clauses.push({ $or: [{ county }, { counties: county }] })
  if (clauses.length === 1) Object.assign(filter, clauses[0])
  else if (clauses.length > 1) filter.$and = clauses
  if (category) filter.category = category
  if (status) filter.licenceStatus = status
  const [items, total] = await Promise.all([Practitioner.find(filter).sort({ fullName: 1 }).skip((p - 1) * limit).limit(limit).lean(), Practitioner.countDocuments(filter)])
  const creds = await Credential.find({ subjectId: { $in: items.map((i) => i._id) } }, 'credentialId subjectId status expiresAt').lean()
  res.json({ total, page: p, limit, items: items.map((i) => { const c = creds.find((x) => String(x.subjectId) === String(i._id)); return { ...i, counties: i.counties?.length ? i.counties : [i.county], credentialId: c?.credentialId, liveStatus: c ? liveResult(c) : null } }) })
}

export async function getPractitioner(req, res) {
  const p = await Practitioner.findById(req.params.id).populate('facilityIds', 'name facilityCode category county').lean()
  if (!p) throw new AppError(404, 'Practitioner not found')
  const credential = await Credential.findOne({ subjectId: p._id }).lean()
  const recentScans = credential ? await ScanEvent.find({ credentialId: credential.credentialId }).sort({ scannedAt: -1 }).limit(10).lean() : []
  res.json({ practitioner: { ...p, counties: p.counties?.length ? p.counties : [p.county] }, credential: credential && { ...credential, liveStatus: liveResult(credential) }, recentScans })
}

export async function createPractitioner(req, res) {
  const body = req.valid.body
  if (!body.regNo.startsWith(`${REG_PREFIX[body.category]}/`)) throw new AppError(400, 'Registration prefix does not match category')
  if (!SPECIALTIES_BY_CATEGORY[body.category].includes(body.specialty)) throw new AppError(400, 'Select a specialty belonging to the selected category')
  const facs = await Facility.find({ _id: { $in: body.facilityIds } }, 'county').lean()
  if (facs.length !== body.facilityIds.length) throw new AppError(400, 'One or more facilityIds do not exist')
  const counties = Array.from(new Set([...(body.counties?.length ? body.counties : [body.county]), ...facs.map((f) => f.county)])).slice(0, 3)
  const county = counties[0] || body.county
  const p = await Practitioner.create({ ...body, county, counties, licenceStatus: 'ACTIVE' })
  const credentialId = newCredentialId()
  let credential
  try {
    [credential] = await Promise.all([
      issueCredential(p, 'PRACTITIONER', req.user, credentialId),
      audit(req, `Created practitioner ${p.fullName} (${p.regNo}) and issued credential ${credentialId}`, 'Practitioner', p._id),
    ])
  } catch (error) {
    await Practitioner.deleteOne({ _id: p._id })
    throw error
  }
  res.status(201).json({ practitioner: p, credential })
}

export async function updatePractitioner(req, res) {
  const p = await Practitioner.findById(req.params.id)
  if (!p) throw new AppError(404, 'Practitioner not found')
  const body = req.valid.body
  if (body.facilityIds && (await Facility.countDocuments({ _id: { $in: body.facilityIds } })) !== body.facilityIds.length) throw new AppError(400, 'One or more facilityIds do not exist')
  const signedChanged = (body.fullName && body.fullName !== p.fullName) || (body.category && body.category !== p.category)
  Object.assign(p, body)
  await p.save()
  if (signedChanged) {
    const cred = await Credential.findOne({ subjectId: p._id })
    if (cred) await resignCredential(cred, p, 'Re-signed after a change to signed details (name or category)', req.user)
  }
  await audit(req, `Updated practitioner ${p.fullName}: ${Object.keys(body).join(', ')}${signedChanged ? ' (credential re-signed; reprint required)' : ''}`, 'Practitioner', p._id)
  res.json({ practitioner: p, credentialResigned: !!signedChanged })
}

/* ---------------- facilities (FR5) ---------------- */
export const facilityListSchema = z.object({ q: z.string().trim().optional(), category: z.enum(FACILITY_CATEGORIES).optional(), county: z.enum(COUNTY_NAMES).optional(), status: z.enum(LICENCE_STATUS).optional(), ...page })
const facilityPhotoUrl = z.string().max(1500000).refine((value) =>
  value === '' ||
  (/^\/facilities\/[A-Za-z0-9._-]+$/.test(value)) ||
  /^https?:\/\/[^\s]+$/i.test(value) ||
  /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value),
  'Provide an image URL, /facilities/ path, or a PNG/JPEG/WebP upload (maximum 1 MB)')
export const facilityCreateSchema = z.object({ facilityCode: z.string().trim().min(3).max(40), name: z.string().trim().min(3).max(160), category: z.enum(FACILITY_CATEGORIES), level: z.number().int().min(0).max(6), ownership: z.enum(['Public', 'Private', 'Faith-based']), county: z.enum(COUNTY_NAMES), photoUrl: facilityPhotoUrl.optional().default(''), location: z.object({ lat: z.number().min(-5).max(5.5), lng: z.number().min(33.5).max(42.5) }), licenceExpiry: futureDate })
export const facilityUpdateSchema = facilityCreateSchema.omit({ facilityCode: true, licenceExpiry: true }).partial()

export async function listFacilities(req, res) {
  const { q, category, county, status, page: p, limit } = req.valid.query
  const filter = {}
  if (q) filter.$or = [{ name: new RegExp(escape(q), 'i') }, { facilityCode: new RegExp(escape(q), 'i') }]
  if (category) filter.category = category
  if (county) filter.county = county
  if (status) filter.licenceStatus = status
  const [items, total] = await Promise.all([Facility.find(filter).sort({ name: 1 }).skip((p - 1) * limit).limit(limit).lean(), Facility.countDocuments(filter)])
  const creds = await Credential.find({ subjectId: { $in: items.map((i) => i._id) } }, 'credentialId subjectId status expiresAt').lean()
  res.json({ total, page: p, limit, items: items.map((i) => { const c = creds.find((x) => String(x.subjectId) === String(i._id)); return { ...i, credentialId: c?.credentialId, liveStatus: c ? liveResult(c) : null } }) })
}

export async function getFacility(req, res) {
  const f = await Facility.findById(req.params.id).lean()
  if (!f) throw new AppError(404, 'Facility not found')
  const [credential, practitioners] = await Promise.all([Credential.findOne({ subjectId: f._id }).lean(), Practitioner.find({ facilityIds: f._id }, 'fullName regNo category photoUrl').lean()])
  res.json({ facility: f, credential: credential && { ...credential, liveStatus: liveResult(credential) }, practitioners })
}

export async function createFacility(req, res) {
  const { location, ...rest } = req.valid.body
  if (!isWithinCountyBounds(rest.county, location)) {
    const [latMin, latMax, lngMin, lngMax] = COUNTY_BOUNDS[rest.county]
    throw new AppError(400, `Coordinates must be within ${rest.county} County (lat ${latMin} to ${latMax}, lng ${lngMin} to ${lngMax})`)
  }
  const f = await Facility.create({ ...rest, location: toPoint(location), licenceStatus: 'ACTIVE' })
  const credentialId = newCredentialId()
  let credential
  try {
    [credential] = await Promise.all([
      issueCredential(f, 'FACILITY', req.user, credentialId),
      audit(req, `Created facility ${f.name} (${f.facilityCode}) and issued credential ${credentialId}`, 'Facility', f._id),
    ])
  } catch (error) {
    await Facility.deleteOne({ _id: f._id })
    throw error
  }
  res.status(201).json({ facility: f, credential })
}

export async function updateFacility(req, res) {
  const f = await Facility.findById(req.params.id)
  if (!f) throw new AppError(404, 'Facility not found')
  const { location, ...rest } = req.valid.body
  const targetCounty = rest.county ?? f.county
  const targetLoc = location ?? { lat: f.location.coordinates[1], lng: f.location.coordinates[0] }
  if (!isWithinCountyBounds(targetCounty, targetLoc)) {
    const [latMin, latMax, lngMin, lngMax] = COUNTY_BOUNDS[targetCounty]
    throw new AppError(400, `Coordinates must be within ${targetCounty} County (lat ${latMin} to ${latMax}, lng ${lngMin} to ${lngMax})`)
  }
  const signedChanged = (rest.name && rest.name !== f.name) || (rest.category && rest.category !== f.category)
  Object.assign(f, rest)
  if (location) f.location = toPoint(location)
  await f.save()
  if (signedChanged) {
    const cred = await Credential.findOne({ subjectId: f._id })
    if (cred) await resignCredential(cred, f, 'Re-signed after a change to signed details (name or category)', req.user)
  }
  await audit(req, `Updated facility ${f.name}: ${Object.keys(req.valid.body).join(', ')}${signedChanged ? ' (credential re-signed; reprint required)' : ''}`, 'Facility', f._id)
  res.json({ facility: f, credentialResigned: !!signedChanged })
}

export const numberSchema = z.object({
  type: z.enum(['P', 'F']),
  category: z.enum(PRACTITIONER_CATEGORIES).optional(),
  county: z.enum(COUNTY_NAMES).optional(),
}).refine((v) => v.type === 'P' ? Boolean(v.category) : Boolean(v.county), 'Category or county required')

export async function nextNumber(req, res) {
  const { type, category, county } = req.valid.body
  const number = await allocateNumber(type, category, county)
  res.json({ number })
}
