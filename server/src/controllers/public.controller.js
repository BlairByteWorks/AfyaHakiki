import { z } from 'zod'
import { COUNTY_NAMES } from '../config/counties.js'
import { Credential, Facility, FraudReport, Practitioner, SigningKey } from '../models/index.js'
import { AppError } from '../middleware/errors.js'
import { newCredentialId, liveResult } from '../services/credential.service.js'
import { verifyManual, verifyQr } from '../services/verify.service.js'

const optionalCounty = z.preprocess((v) => (v === null || (typeof v === 'string' && v.trim() === '') ? undefined : v), z.enum(COUNTY_NAMES).optional())
const location = z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180), accuracyM: z.number().nonnegative().optional(), county: optionalCounty }).optional().nullable()

export const verifySchema = z.object({ qrText: z.string().min(1).max(2000), location, deviceId: z.string().max(100).optional() })
export const manualSchema = z.object({ credentialId: z.string().min(4).max(20), location, deviceId: z.string().max(100).optional() })
export const searchSchema = z.object({ q: z.string().trim().min(3, 'Type at least 3 characters').max(80), type: z.enum(['P', 'F']).default('P'), category: z.string().optional(), county: z.enum(COUNTY_NAMES).optional() })
export const reportSchema = z.object({ subjectName: z.string().trim().min(2).max(160), county: z.enum(COUNTY_NAMES), description: z.string().trim().min(10).max(2000), contact: z.string().trim().max(120).optional().default(''), credentialId: z.string().max(20).optional().nullable(), scanId: z.string().regex(/^[a-f0-9]{24}$/).optional().nullable() })

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export async function verify(req, res) {
  res.json(await verifyQr(req.valid.body))
}

export async function verifyByRecord(req, res) {
  res.json(await verifyManual(req.valid.body))
}

/** FR10: at least 3 characters, at most 10 results, so the registry cannot be harvested. */
export async function search(req, res) {
  const { q, type, category, county } = req.valid.query
  const rx = new RegExp(escape(q), 'i')
  const Model = type === 'P' ? Practitioner : Facility
  const filter = {}
  const nameClause = type === 'P' ? { $or: [{ fullName: rx }, { regNo: rx }] } : { $or: [{ name: rx }, { facilityCode: rx }] }
  if (category) filter.category = category
  if (county) {
    if (type === 'P') filter.$and = [nameClause, { $or: [{ county }, { counties: county }] }]
    else { Object.assign(filter, nameClause); filter.county = county }
  } else {
    Object.assign(filter, nameClause)
  }
  const docs = await Model.find(filter).limit(10).lean()
  const creds = await Credential.find({ subjectId: { $in: docs.map((d) => d._id) } }).lean()
  res.json({
    assurance: 'Registry match only: no certificate signature is checked. Use the photo, category and county to choose the right record.',
    results: docs.map((d) => {
      const c = creds.find((x) => String(x.subjectId) === String(d._id))
      return type === 'P'
        ? { credentialId: c?.credentialId, name: d.fullName, regNo: d.regNo, category: d.category, specialty: d.specialty, county: d.county, counties: d.counties?.length ? d.counties : [d.county], photoUrl: d.photoUrl, status: c ? liveResult(c) : null }
        : { credentialId: c?.credentialId, name: d.name, facilityCode: d.facilityCode, category: d.category, level: d.level, county: d.county, photoUrl: d.photoUrl || '', status: c ? liveResult(c) : null }
    }),
  })
}

/** FR16: anyone may report; no account and no contact details required. */
export async function submitReport(req, res) {
  const body = req.valid.body
  let registeredCounties = []
  if (body.credentialId) {
    const cred = await Credential.findOne({ credentialId: body.credentialId }).lean()
    if (!cred) throw new AppError(400, 'Unknown credential ID')
    if (cred.subjectType === 'FACILITY') {
      const f = await Facility.findById(cred.subjectId).lean()
      if (f?.county) registeredCounties = [f.county]
    } else {
      const p = await Practitioner.findById(cred.subjectId).lean()
      if (p) {
        const facs = await Facility.find({ _id: { $in: p.facilityIds || [] } }).lean()
        registeredCounties = [...(p.counties || []), p.county, ...facs.map((f) => f.county)]
      }
    }
  }
  const involvedCounties = [...new Set([body.county, ...registeredCounties].filter(Boolean))]
  const report = await FraudReport.create({ ...body, involvedCounties, reference: 'R-' + newCredentialId() })
  res.status(201).json({ reference: report.reference, message: 'Thank you. County health inspectors will review your report.' })
}

/** Published public keys, so anyone can verify signatures independently. */
export async function publicKeys(req, res) {
  const keys = await SigningKey.find({}, 'keyId algorithm publicKeyPem status createdAt retiredAt').sort({ createdAt: -1 }).lean()
  res.json({ keys })
}
