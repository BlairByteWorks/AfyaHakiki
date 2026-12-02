import { AnomalyAlert, Credential, Facility, Practitioner, ScanEvent } from '../models/index.js'
import { fromPoint, haversineKm } from '../utils/geo.js'
import { getThresholds } from './settings.service.js'

/**
 * Built-in copy of the anomaly rules (Figure 4.4, Table 4.5). The Python/Flask analytics
 * service implements the same rules; this copy is used when that service is not running.
 */
export function evaluate(scan, history, anchors, t, registeredCounties = []) {
  if (!scan.location) return []
  const here = fromPoint(scan.location)
  const at = new Date(scan.scannedAt).getTime()
  const located = history.filter((h) => String(h._id) !== String(scan._id) && h.location).sort((a, b) => new Date(b.scannedAt) - new Date(a.scannedAt))
  const out = []

  const prev = located[0]
  if (prev) {
    const d = haversineKm(here, fromPoint(prev.location))
    const minutes = Math.max(1, (at - new Date(prev.scannedAt).getTime()) / 60000)
    const v = d / (minutes / 60)
    if (d > t.dMinKm && v > t.vMaxKmh) out.push({ alertType: 'IMPOSSIBLE_TRAVEL', riskScore: Math.min(99, Math.round(60 + Math.log10(v / t.vMaxKmh + 1) * 40)), detail: `${d.toFixed(0)} km in ${minutes.toFixed(0)} min implies ${v.toFixed(0)} km/h, above the ${t.vMaxKmh} km/h limit.`, distanceKm: +d.toFixed(1), minutes: Math.round(minutes), speedKmh: Math.round(v), scanIds: [prev._id, scan._id] })
  }

  const regList = [...new Set((registeredCounties || []).map((c) => String(c || '').trim()).filter(Boolean))]
  const regSet = new Set(regList.map((c) => c.toLowerCase()))
  const scanCounty = String(scan.county || '').trim()

  if (regSet.size > 0 && scanCounty) {
    if (!regSet.has(scanCounty.toLowerCase())) {
      const nearest = anchors.length ? Math.min(...anchors.map((a) => haversineKm(here, a))) : null
      const finding = {
        alertType: 'LOCATION_MISMATCH',
        riskScore: nearest !== null ? Math.min(90, Math.round(35 + Math.min(nearest, 400) / 8)) : 55,
        detail:
          nearest !== null
            ? `Scanned in ${scanCounty} (not registered in this county; registered in ${regList.join(', ')}) — ${nearest.toFixed(1)} km from nearest registered facility.`
            : `Scanned in ${scanCounty} (not registered in this county; registered in ${regList.join(', ')}).`,
        scanIds: [scan._id],
      }
      if (nearest !== null) finding.distanceKm = +nearest.toFixed(1)
      out.push(finding)
    }
  } else if (anchors.length) {
    const nearest = Math.min(...anchors.map((a) => haversineKm(here, a)))
    if (nearest > t.radiusKm) out.push({ alertType: 'LOCATION_MISMATCH', riskScore: Math.min(90, Math.round(35 + Math.min(nearest, 400) / 8)), detail: `Scanned ${nearest.toFixed(1)} km from the nearest registered facility (limit ${t.radiusKm} km).`, distanceKm: +nearest.toFixed(1), scanIds: [scan._id] })
  }

  const recent = [scan, ...located.filter((h) => new Date(h.scannedAt).getTime() >= at - t.windowMin * 60000)]
  const sites = []
  for (const s of recent) if (sites.every((x) => haversineKm(fromPoint(x.location), fromPoint(s.location)) > t.dMinKm)) sites.push(s)
  if (sites.length >= t.maxSites) out.push({ alertType: 'HIGH_FREQUENCY', riskScore: Math.min(95, 55 + sites.length * 10), detail: `${sites.length} distinct sites more than ${t.dMinKm} km apart within ${t.windowMin} min.`, scanIds: sites.map((s) => s._id) })
  return out
}

/** Analyses one stored scan event and creates or updates alerts. Returns the alerts touched. */
export async function analyseScan(scanId) {
  const scan = await ScanEvent.findById(scanId)
  if (!scan?.credentialId || !scan.location) return []
  const cred = await Credential.findOne({ credentialId: scan.credentialId })
  if (!cred) return []
  let anchors = [], subjectCounty = scan.county, registeredCounties = []
  if (cred.subjectType === 'FACILITY') {
    const f = await Facility.findById(cred.subjectId)
    if (f) {
      anchors = [fromPoint(f.location)]
      subjectCounty = f.county
      registeredCounties = f.county ? [f.county] : []
    }
  } else {
    const p = await Practitioner.findById(cred.subjectId)
    if (p) {
      const facs = await Facility.find({ _id: { $in: p.facilityIds } })
      anchors = facs.map((f) => fromPoint(f.location))
      subjectCounty = p.county
      registeredCounties = [...new Set([...(p.counties || []), p.county, ...facs.map((f) => f.county)].filter(Boolean))]
    }
  }
  const history = await ScanEvent.find({ credentialId: cred.credentialId, location: { $exists: true }, scannedAt: { $lte: scan.scannedAt } }).sort({ scannedAt: -1 }).limit(50)
  const scanById = new Map([scan, ...history].map((x) => [String(x._id), x]))
  const findings = evaluate(scan, history, anchors, await getThresholds(), registeredCounties)
  const touched = []
  for (const f of findings) {
    const scanCounties =
      f.alertType === 'LOCATION_MISMATCH'
        ? [scan.county]
        : f.scanIds.map((sid) => scanById.get(String(sid))?.county)
    const counties = [...new Set([...scanCounties, scan.county, ...registeredCounties, subjectCounty].filter(Boolean))]
    const open = await AnomalyAlert.findOne({ credentialId: cred.credentialId, alertType: f.alertType, status: { $ne: 'RESOLVED' } })
    if (open) {
      Object.assign(open, { riskScore: Math.max(open.riskScore, f.riskScore), detail: f.detail, distanceKm: f.distanceKm, minutes: f.minutes, speedKmh: f.speedKmh })
      open.scanIds = [...new Set([...open.scanIds.map(String), ...f.scanIds.map(String)])]
      open.involvedCounties = [...new Set([...(open.involvedCounties || []), open.county, ...counties].filter(Boolean))]
      touched.push(await open.save())
    } else {
      touched.push(await AnomalyAlert.create({ ...f, credentialId: cred.credentialId, county: scan.county || subjectCounty, involvedCounties: counties }))
    }
  }
  return touched
}
