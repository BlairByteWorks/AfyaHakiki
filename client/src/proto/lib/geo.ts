// Counties configured for the pilot, haversine distance and the anomaly rules (FR14, Table 4.5).

export type CountyBounds = { latMin: number; latMax: number; lngMin: number; lngMax: number }
export type County = { name: string; code: string; lat: number; lng: number }
// Approximate headquarters of all 47 counties, alphabetical for pickers (NFR9).
export const COUNTIES: County[] = [
  { name: 'Baringo', code: '030', lat: 0.492, lng: 35.743 },
  { name: 'Bomet', code: '036', lat: -0.782, lng: 35.342 },
  { name: 'Bungoma', code: '039', lat: 0.563, lng: 34.561 },
  { name: 'Busia', code: '040', lat: 0.461, lng: 34.111 },
  { name: 'Elgeyo Marakwet', code: '028', lat: 0.67, lng: 35.508 },
  { name: 'Embu', code: '014', lat: -0.531, lng: 37.45 },
  { name: 'Garissa', code: '007', lat: -0.453, lng: 39.646 },
  { name: 'Homa Bay', code: '043', lat: -0.527, lng: 34.457 },
  { name: 'Isiolo', code: '011', lat: 0.354, lng: 37.582 },
  { name: 'Kajiado', code: '034', lat: -1.852, lng: 36.776 },
  { name: 'Kakamega', code: '037', lat: 0.282, lng: 34.752 },
  { name: 'Kericho', code: '035', lat: -0.367, lng: 35.283 },
  { name: 'Kiambu', code: '022', lat: -1.171, lng: 36.835 },
  { name: 'Kilifi', code: '003', lat: -3.63, lng: 39.85 },
  { name: 'Kirinyaga', code: '020', lat: -0.499, lng: 37.28 },
  { name: 'Kisii', code: '045', lat: -0.677, lng: 34.78 },
  { name: 'Kisumu', code: '042', lat: -0.092, lng: 34.768 },
  { name: 'Kitui', code: '015', lat: -1.367, lng: 38.01 },
  { name: 'Kwale', code: '002', lat: -4.174, lng: 39.452 },
  { name: 'Laikipia', code: '031', lat: 0.006, lng: 37.074 },
  { name: 'Lamu', code: '005', lat: -2.271, lng: 40.902 },
  { name: 'Machakos', code: '016', lat: -1.517, lng: 37.263 },
  { name: 'Makueni', code: '017', lat: -1.783, lng: 37.633 },
  { name: 'Mandera', code: '009', lat: 3.937, lng: 41.856 },
  { name: 'Marsabit', code: '010', lat: 2.335, lng: 37.99 },
  { name: 'Meru', code: '012', lat: 0.047, lng: 37.65 },
  { name: 'Migori', code: '044', lat: -1.063, lng: 34.473 },
  { name: 'Mombasa', code: '001', lat: -4.043, lng: 39.668 },
  { name: "Murang'a", code: '021', lat: -0.717, lng: 37.15 },
  { name: 'Nairobi', code: '047', lat: -1.286, lng: 36.817 },
  { name: 'Nakuru', code: '032', lat: -0.303, lng: 36.08 },
  { name: 'Nandi', code: '029', lat: 0.204, lng: 35.105 },
  { name: 'Narok', code: '033', lat: -1.078, lng: 35.86 },
  { name: 'Nyamira', code: '046', lat: -0.567, lng: 34.935 },
  { name: 'Nyandarua', code: '018', lat: -0.27, lng: 36.38 },
  { name: 'Nyeri', code: '019', lat: -0.42, lng: 36.951 },
  { name: 'Samburu', code: '025', lat: 1.097, lng: 36.698 },
  { name: 'Siaya', code: '041', lat: 0.061, lng: 34.288 },
  { name: 'Taita Taveta', code: '006', lat: -3.396, lng: 38.556 },
  { name: 'Tana River', code: '004', lat: -1.5, lng: 40.03 },
  { name: 'Tharaka Nithi', code: '013', lat: -0.333, lng: 37.646 },
  { name: 'Trans Nzoia', code: '026', lat: 1.015, lng: 35.006 },
  { name: 'Turkana', code: '023', lat: 3.119, lng: 35.597 },
  { name: 'Uasin Gishu', code: '027', lat: 0.514, lng: 35.27 },
  { name: 'Vihiga', code: '038', lat: 0.083, lng: 34.723 },
  { name: 'Wajir', code: '008', lat: 1.747, lng: 40.057 },
  { name: 'West Pokot', code: '024', lat: 1.239, lng: 35.112 },
]
export const county = (name: string) => COUNTIES.find((c) => c.name === name) ?? COUNTIES.find((c) => c.name === 'Nairobi')!

/** Approximate geographic bounding boxes [latMin, latMax, lngMin, lngMax] for each of Kenya's 47 counties. */
const RAW_COUNTY_BOUNDS: Record<string, readonly [number, number, number, number]> = {
  Baringo: [-0.15, 1.65, 35.5, 36.45],
  Bomet: [-1.05, -0.45, 35.0, 35.65],
  Bungoma: [0.42, 1.15, 34.35, 35.05],
  Busia: [0.0, 0.78, 33.9, 34.45],
  'Elgeyo Marakwet': [0.15, 1.3, 35.3, 35.75],
  Embu: [-0.85, -0.2, 37.25, 37.95],
  Garissa: [-2.15, 0.85, 38.6, 41.5],
  'Homa Bay': [-0.95, -0.25, 34.0, 34.95],
  Isiolo: [-0.15, 1.85, 36.8, 39.7],
  Kajiado: [-3.2, -1.1, 36.05, 37.95],
  Kakamega: [0.05, 0.85, 34.35, 35.15],
  Kericho: [-0.65, 0.05, 35.0, 35.65],
  Kiambu: [-1.35, -0.85, 36.45, 37.35],
  Kilifi: [-4.05, -2.3, 39.1, 40.3],
  Kirinyaga: [-0.75, -0.15, 37.1, 37.5],
  Kisii: [-0.95, -0.45, 34.6, 35.05],
  Kisumu: [-0.45, 0.15, 34.45, 35.35],
  Kitui: [-3.1, -0.05, 37.6, 39.1],
  Kwale: [-4.72, -3.55, 38.55, 39.65],
  Laikipia: [-0.25, 0.85, 36.2, 37.4],
  Lamu: [-2.55, -1.65, 40.25, 41.55],
  Machakos: [-1.8, -0.75, 36.85, 37.75],
  Makueni: [-3.0, -1.45, 37.15, 38.5],
  Mandera: [2.1, 4.65, 39.8, 41.95],
  Marsabit: [1.15, 4.45, 36.0, 39.65],
  Meru: [-0.35, 0.75, 37.15, 38.45],
  Migori: [-1.45, -0.65, 34.05, 34.85],
  Mombasa: [-4.16, -3.9, 39.55, 39.78],
  "Murang'a": [-1.1, -0.55, 36.65, 37.45],
  Nairobi: [-1.45, -1.15, 36.65, 37.1],
  Nakuru: [-1.15, 0.25, 35.45, 36.6],
  Nandi: [-0.15, 0.55, 34.75, 35.45],
  Narok: [-2.05, -0.45, 34.75, 36.45],
  Nyamira: [-0.85, -0.45, 34.75, 35.15],
  Nyandarua: [-0.9, 0.15, 36.15, 36.75],
  Nyeri: [-0.65, -0.05, 36.6, 37.3],
  Samburu: [0.45, 2.55, 36.25, 38.15],
  Siaya: [-0.3, 0.35, 34.0, 34.6],
  'Taita Taveta': [-4.15, -2.65, 37.6, 39.2],
  'Tana River': [-2.65, 0.1, 38.4, 40.7],
  'Tharaka Nithi': [-0.6, -0.05, 37.3, 38.2],
  'Trans Nzoia': [0.8, 1.35, 34.6, 35.35],
  Turkana: [1.05, 5.45, 33.9, 36.7],
  'Uasin Gishu': [0.05, 0.95, 34.85, 35.65],
  Vihiga: [-0.05, 0.25, 34.5, 34.9],
  Wajir: [0.3, 3.6, 39.05, 41.1],
  'West Pokot': [1.05, 2.65, 34.75, 35.85],
}

export function countyBounds(name: string): CountyBounds {
  const [latMin, latMax, lngMin, lngMax] = RAW_COUNTY_BOUNDS[name] ?? RAW_COUNTY_BOUNDS.Nairobi
  return { latMin, latMax, lngMin, lngMax }
}

export function isWithinCountyBounds(name: string, lat: number, lng: number): boolean {
  const b = countyBounds(name)
  return lat >= b.latMin && lat <= b.latMax && lng >= b.lngMin && lng <= b.lngMax
}

export type LatLng = { lat: number; lng: number }

/** Haversine great-circle distance in km (Equation 4.1). */
export function haversineKm(a: LatLng, b: LatLng) {
  const r = 6371
  const rad = (d: number) => (d * Math.PI) / 180
  const dphi = rad(b.lat - a.lat)
  const dl = rad(b.lng - a.lng)
  const h = Math.sin(dphi / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dl / 2) ** 2
  return 2 * r * Math.asin(Math.sqrt(h))
}

/** Location is rounded to 3 decimal places (about 110 m) before storage (NFR4). */
export const round3 = (v: number) => Math.round(v * 1000) / 1000

/** Small random offset so simulated scans in a county are not all on one point. */
export function jitter(p: LatLng, km = 1.2): LatLng {
  const d = (Math.random() * km) / 111
  const t = Math.random() * Math.PI * 2
  return { lat: p.lat + d * Math.cos(t), lng: p.lng + d * Math.sin(t) }
}

export type Thresholds = { dMinKm: number; vMaxKmh: number; radiusKm: number; maxSites: number; windowMin: number }
export const DEFAULT_THRESHOLDS: Thresholds = { dMinKm: 5, vMaxKmh: 200, radiusKm: 2, maxSites: 3, windowMin: 60 }

export type AlertType = 'IMPOSSIBLE_TRAVEL' | 'LOCATION_MISMATCH' | 'HIGH_FREQUENCY'
export type Finding = { type: AlertType; risk: number; detail: string; distanceKm?: number; minutes?: number; speedKmh?: number; relatedScanIds: string[] }

type ScanLike = { id: string; lat: number | null; lng: number | null; at: string }

/**
 * Rule evaluation for one new scan against the credential's recent scan history.
 * `anchors` are the registered facility locations (for a practitioner: every affiliated facility).
 */
export function evaluateScan(scan: ScanLike, history: ScanLike[], anchors: LatLng[], t: Thresholds): Finding[] {
  if (scan.lat == null || scan.lng == null) return []
  const here = { lat: scan.lat, lng: scan.lng }
  const out: Finding[] = []
  const located = history.filter((h) => h.id !== scan.id && h.lat != null && h.lng != null).sort((a, b) => +new Date(b.at) - +new Date(a.at))

  const prev = located[0]
  if (prev) {
    const d = haversineKm(here, { lat: prev.lat!, lng: prev.lng! })
    const minutes = Math.max(1, (+new Date(scan.at) - +new Date(prev.at)) / 60000)
    const v = d / (minutes / 60)
    if (d > t.dMinKm && v > t.vMaxKmh) {
      out.push({ type: 'IMPOSSIBLE_TRAVEL', risk: Math.min(99, Math.round(60 + Math.log10(v / t.vMaxKmh + 1) * 40)), detail: `${d.toFixed(0)} km in ${minutes.toFixed(0)} min implies ${v.toFixed(0)} km/h, above the ${t.vMaxKmh} km/h limit.`, distanceKm: d, minutes, speedKmh: v, relatedScanIds: [prev.id, scan.id] })
    }
  }

  if (anchors.length) {
    const nearest = Math.min(...anchors.map((a) => haversineKm(here, a)))
    if (nearest > t.radiusKm) {
      out.push({ type: 'LOCATION_MISMATCH', risk: Math.min(90, Math.round(35 + Math.min(nearest, 400) / 8)), detail: `Scanned ${nearest.toFixed(1)} km from the nearest registered facility (limit ${t.radiusKm} km).`, distanceKm: nearest, relatedScanIds: [scan.id] })
    }
  }

  const windowStart = +new Date(scan.at) - t.windowMin * 60000
  const recent = [scan, ...located.filter((h) => +new Date(h.at) >= windowStart)]
  const sites: ScanLike[] = []
  for (const s of recent) if (sites.every((x) => haversineKm({ lat: x.lat!, lng: x.lng! }, { lat: s.lat!, lng: s.lng! }) > t.dMinKm)) sites.push(s)
  if (sites.length >= t.maxSites) {
    out.push({ type: 'HIGH_FREQUENCY', risk: Math.min(95, 55 + sites.length * 10), detail: `${sites.length} distinct sites more than ${t.dMinKm} km apart within ${t.windowMin} min.`, relatedScanIds: sites.map((s) => s.id) })
  }
  return out
}
