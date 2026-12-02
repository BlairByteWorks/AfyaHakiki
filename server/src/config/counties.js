/** Kenya's 47 counties with their official codes (Figure 4.10, COUNTY). */
export const COUNTIES = [
  ['001', 'Mombasa'], ['002', 'Kwale'], ['003', 'Kilifi'], ['004', 'Tana River'], ['005', 'Lamu'],
  ['006', 'Taita Taveta'], ['007', 'Garissa'], ['008', 'Wajir'], ['009', 'Mandera'], ['010', 'Marsabit'],
  ['011', 'Isiolo'], ['012', 'Meru'], ['013', 'Tharaka Nithi'], ['014', 'Embu'], ['015', 'Kitui'],
  ['016', 'Machakos'], ['017', 'Makueni'], ['018', 'Nyandarua'], ['019', 'Nyeri'], ['020', 'Kirinyaga'],
  ["021", "Murang'a"], ['022', 'Kiambu'], ['023', 'Turkana'], ['024', 'West Pokot'], ['025', 'Samburu'],
  ['026', 'Trans Nzoia'], ['027', 'Uasin Gishu'], ['028', 'Elgeyo Marakwet'], ['029', 'Nandi'], ['030', 'Baringo'],
  ['031', 'Laikipia'], ['032', 'Nakuru'], ['033', 'Narok'], ['034', 'Kajiado'], ['035', 'Kericho'],
  ['036', 'Bomet'], ['037', 'Kakamega'], ['038', 'Vihiga'], ['039', 'Bungoma'], ['040', 'Busia'],
  ['041', 'Siaya'], ['042', 'Kisumu'], ['043', 'Homa Bay'], ['044', 'Migori'], ['045', 'Kisii'],
  ['046', 'Nyamira'], ['047', 'Nairobi'],
].map(([code, name]) => ({ code, name }))

export const COUNTY_NAMES = COUNTIES.map((c) => c.name)

export const COUNTY_ABBR = {
  Mombasa: 'MSA', Kwale: 'KWL', Kilifi: 'KLF', 'Tana River': 'TRV', Lamu: 'LMU', 'Taita Taveta': 'TTV', Garissa: 'GRS', Wajir: 'WJR',
  Mandera: 'MDR', Marsabit: 'MRS', Isiolo: 'ISL', Meru: 'MRU', 'Tharaka Nithi': 'TNT', Embu: 'EMB', Kitui: 'KTI', Machakos: 'MKS',
  Makueni: 'MKN', Nyandarua: 'NYD', Nyeri: 'NYI', Kirinyaga: 'KRG', "Murang'a": 'MRG', Kiambu: 'KMB', Turkana: 'TRK', 'West Pokot': 'WPK',
  Samburu: 'SBR', 'Trans Nzoia': 'TNZ', 'Uasin Gishu': 'UGS', 'Elgeyo Marakwet': 'EMK', Nandi: 'NND', Baringo: 'BRG', Laikipia: 'LKP',
  Nakuru: 'NKR', Narok: 'NRK', Kajiado: 'KJD', Kericho: 'KRC', Bomet: 'BMT', Kakamega: 'KKG', Vihiga: 'VHG', Bungoma: 'BGM', Busia: 'BSA',
  Siaya: 'SYA', Kisumu: 'KSM', 'Homa Bay': 'HBY', Migori: 'MGR', Kisii: 'KSI', Nyamira: 'NYM', Nairobi: 'NBI',
}

export function facilityStartSerial(countyName) {
  const c = COUNTIES.find((x) => x.name === countyName)
  return 1000 + Number(c?.code || 1) * 100 + 1
}

/** Approximate county headquarters (lat, lng), used to label scans with a county. */
export const COUNTY_HQ = {
  Mombasa: [-4.043, 39.668], Kwale: [-4.174, 39.452], Kilifi: [-3.63, 39.85], 'Tana River': [-1.5, 40.03], Lamu: [-2.271, 40.902],
  'Taita Taveta': [-3.396, 38.556], Garissa: [-0.453, 39.646], Wajir: [1.747, 40.057], Mandera: [3.937, 41.856], Marsabit: [2.335, 37.99],
  Isiolo: [0.354, 37.582], Meru: [0.047, 37.65], 'Tharaka Nithi': [-0.333, 37.646], Embu: [-0.531, 37.45], Kitui: [-1.367, 38.01],
  Machakos: [-1.517, 37.263], Makueni: [-1.783, 37.633], Nyandarua: [-0.27, 36.38], Nyeri: [-0.42, 36.951], Kirinyaga: [-0.499, 37.28],
  "Murang'a": [-0.717, 37.15], Kiambu: [-1.171, 36.835], Turkana: [3.119, 35.597], 'West Pokot': [1.239, 35.112], Samburu: [1.097, 36.698],
  'Trans Nzoia': [1.015, 35.006], 'Uasin Gishu': [0.514, 35.27], 'Elgeyo Marakwet': [0.67, 35.508], Nandi: [0.204, 35.105], Baringo: [0.492, 35.743],
  Laikipia: [0.006, 37.074], Nakuru: [-0.303, 36.08], Narok: [-1.078, 35.86], Kajiado: [-1.852, 36.776], Kericho: [-0.367, 35.283],
  Bomet: [-0.782, 35.342], Kakamega: [0.282, 34.752], Vihiga: [0.083, 34.723], Bungoma: [0.563, 34.561], Busia: [0.461, 34.111],
  Siaya: [0.061, 34.288], Kisumu: [-0.092, 34.768], 'Homa Bay': [-0.527, 34.457], Migori: [-1.063, 34.473], Kisii: [-0.677, 34.78],
  Nyamira: [-0.567, 34.935], Nairobi: [-1.286, 36.817],
}

/** Nearest county headquarters to a point. An approximation; production would use county boundary polygons. */
export function nearestCounty({ lat, lng }) {
  let best = 'Nairobi', d = Infinity
  for (const [name, [a, b]] of Object.entries(COUNTY_HQ)) {
    const x = (a - lat) ** 2 + ((b - lng) * Math.cos((lat * Math.PI) / 180)) ** 2
    if (x < d) { d = x; best = name }
  }
  return best
}

/** Approximate geographic bounding boxes [latMin, latMax, lngMin, lngMax] for each of Kenya's 47 counties. */
export const COUNTY_BOUNDS = {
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

export function isWithinCountyBounds(countyName, { lat, lng }) {
  const b = COUNTY_BOUNDS[countyName]
  if (!b) return false
  const [latMin, latMax, lngMin, lngMax] = b
  return lat >= latMin && lat <= latMax && lng >= lngMin && lng <= lngMax
}
