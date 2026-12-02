/** Haversine great-circle distance in km (Equation 4.1). Points are { lat, lng }. */
export function haversineKm(a, b) {
  const r = 6371
  const rad = (d) => (d * Math.PI) / 180
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2
  return 2 * r * Math.asin(Math.sqrt(h))
}

/** GeoJSON stores [lng, lat]; round to 3 decimal places (about 110 m). */
export const toPoint = ({ lat, lng }) => ({ type: 'Point', coordinates: [Math.round(lng * 1000) / 1000, Math.round(lat * 1000) / 1000] })
export const fromPoint = (p) => ({ lat: p.coordinates[1], lng: p.coordinates[0] })
