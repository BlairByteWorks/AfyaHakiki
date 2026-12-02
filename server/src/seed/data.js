/**
 * Synthetic pilot data (Section 4.2.4: no real practitioner records or photographs).
 * Names, registration numbers and facilities are invented for testing.
 */
import { COUNTY_ABBR, facilityStartSerial } from '../config/counties.js'
import { REG_PREFIX, REG_START_SERIAL } from '../config/registry.js'

const photo = (id) => `https://images.unsplash.com/photo-${id}?w=400&h=400&fit=crop&crop=faces&q=80`

export { COUNTY_ABBR, REG_PREFIX, REG_START_SERIAL }

/*
 * Categories follow the Kenya Master Health Facility List (KMHFL) facility types and KEPH levels:
 * Level 2 dispensaries and clinics, Level 3 health centres and nursing homes, Level 4 sub-county/county
 * hospitals, Level 5 county referral hospitals, Level 6 national referral. Stand-alone pharmacies,
 * laboratories and imaging centres are not tiered (level 0). County referral hospitals carry their real
 * public names and town locations; private premises are invented. Licence data is synthetic throughout.
 */
// key, name, category, level, ownership, county, lat, lng, status, days until expiry
const FACILITY_ROWS = [
  ['F1', 'Uhuru Highway Referral Hospital', 'Hospital', 5, 'Public', 'Nairobi', -1.3, 36.807, 'ACTIVE', 300],
  ['F2', 'Kilimani Family Hospital', 'Hospital', 4, 'Private', 'Nairobi', -1.292, 36.784, 'ACTIVE', 420],
  ['F3', 'Pwani Coast General Hospital', 'Hospital', 5, 'Public', 'Mombasa', -4.052, 39.664, 'ACTIVE', 380],
  ['F4', 'Lake Basin County Hospital', 'Hospital', 4, 'Public', 'Kisumu', -0.098, 34.762, 'ACTIVE', 260],
  ['F5', 'Nyalenda Health Centre', 'Health Centre', 3, 'Public', 'Kisumu', -0.108, 34.775, 'ACTIVE', 300],
  ['F6', 'Rift Highlands Teaching Hospital', 'Hospital', 6, 'Public', 'Uasin Gishu', 0.52, 35.281, 'ACTIVE', 500],
  ['F7', 'Lurambi Medical Clinic', 'Medical Clinic', 2, 'Private', 'Kakamega', 0.289, 34.758, 'ACTIVE', 210],
  ['F8', 'Athi River Community Dispensary', 'Dispensary', 2, 'Faith-based', 'Machakos', -1.456, 36.978, 'ACTIVE', 190],
  ['F9', 'Kericho Tea Estate Dispensary', 'Dispensary', 2, 'Private', 'Kericho', -0.371, 35.29, 'SUSPENDED', 90],
  ['F10', 'Menengai Chemists', 'Pharmacy', 0, 'Private', 'Nakuru', -0.298, 36.073, 'ACTIVE', 230],
  ['F11', 'Nakuru Town Pharmacy', 'Pharmacy', 0, 'Private', 'Nakuru', -0.285, 36.07, 'EXPIRED', -20],
  ['F12', 'Westlands Wellness Pharmacy', 'Pharmacy', 0, 'Private', 'Nairobi', -1.265, 36.803, 'ACTIVE', 330],
  ['F13', 'Homa Bay County Referral Hospital', 'Hospital', 5, 'Public', 'Homa Bay', -0.527, 34.457, 'ACTIVE', 350],
  ['F14', 'Wajir County Referral Hospital', 'Hospital', 5, 'Public', 'Wajir', 1.747, 40.057, 'ACTIVE', 400],
  ['F15', 'Nyeri Outspan Hospital', 'Hospital', 4, 'Private', 'Nyeri', -0.42, 36.951, 'ACTIVE', 310],
  ['F16', 'Al-Rahma Community Dispensary', 'Dispensary', 2, 'Faith-based', 'Wajir', 1.752, 40.063, 'ACTIVE', 280],
  ['F17', 'Busia Border Health Centre', 'Health Centre', 3, 'Public', 'Busia', 0.461, 34.111, 'ACTIVE', 340],
  ['F18', 'Migori Medicare Dispensary', 'Dispensary', 2, 'Private', 'Migori', -1.063, 34.473, 'ACTIVE', 220],
  ['F19', 'Kisii Central Pharmacy', 'Pharmacy', 0, 'Private', 'Kisii', -0.677, 34.78, 'ACTIVE', 365],
  ['F20', 'Karatina Town Chemists', 'Pharmacy', 0, 'Private', 'Nyeri', -0.481, 37.124, 'ACTIVE', 290],
  // Coast
  ['F21', 'Msambweni County Referral Hospital', 'Hospital', 5, 'Public', 'Kwale', -4.468, 39.48, 'ACTIVE', 410],
  ['F22', 'Ukunda Diagnostic Laboratory', 'Laboratory', 0, 'Private', 'Kwale', -4.287, 39.566, 'ACTIVE', 260],
  ['F23', 'Kilifi County Referral Hospital', 'Hospital', 5, 'Public', 'Kilifi', -3.632, 39.849, 'ACTIVE', 455],
  ['F24', 'Malindi Smile Dental Clinic', 'Dental Clinic', 2, 'Private', 'Kilifi', -3.219, 40.117, 'ACTIVE', 300],
  ['F25', 'Hola County Referral Hospital', 'Hospital', 4, 'Public', 'Tana River', -1.499, 40.03, 'ACTIVE', 370],
  ['F26', 'Garsen Health Centre', 'Health Centre', 3, 'Public', 'Tana River', -2.276, 40.117, 'ACTIVE', 330],
  ['F27', 'King Fahd County Hospital', 'Hospital', 4, 'Public', 'Lamu', -2.276, 40.902, 'ACTIVE', 390],
  ['F28', 'Lamu Old Town Pharmacy', 'Pharmacy', 0, 'Private', 'Lamu', -2.27, 40.899, 'ACTIVE', 240],
  ['F29', 'Moi County Referral Hospital, Voi', 'Hospital', 5, 'Public', 'Taita Taveta', -3.391, 38.566, 'ACTIVE', 420],
  ['F30', 'Wundanyi Nursing Home', 'Nursing Home', 3, 'Private', 'Taita Taveta', -3.398, 38.364, 'ACTIVE', 280],
  // North Eastern
  ['F31', 'Garissa County Referral Hospital', 'Hospital', 5, 'Public', 'Garissa', -0.456, 39.64, 'ACTIVE', 445],
  ['F32', 'Garissa Imaging and Diagnostic Centre', 'Radiology Centre', 0, 'Private', 'Garissa', -0.449, 39.648, 'ACTIVE', 310],
  ['F33', 'Mandera County Referral Hospital', 'Hospital', 5, 'Public', 'Mandera', 3.937, 41.856, 'ACTIVE', 360],
  ['F34', 'Al-Shifa Community Dispensary', 'Dispensary', 2, 'Faith-based', 'Mandera', 3.929, 41.849, 'ACTIVE', 270],
  // Upper Eastern
  ['F35', 'Marsabit County Referral Hospital', 'Hospital', 5, 'Public', 'Marsabit', 2.33, 37.99, 'ACTIVE', 400],
  ['F36', 'Marsabit Mountain Medical Clinic', 'Medical Clinic', 2, 'Private', 'Marsabit', 2.336, 37.985, 'SUSPENDED', 140],
  ['F37', 'Isiolo County Referral Hospital', 'Hospital', 5, 'Public', 'Isiolo', 0.352, 37.583, 'ACTIVE', 380],
  ['F38', 'Isiolo Town Chemists', 'Pharmacy', 0, 'Private', 'Isiolo', 0.355, 37.587, 'ACTIVE', 250],
  ['F39', 'Meru Teaching and Referral Hospital', 'Hospital', 5, 'Public', 'Meru', 0.051, 37.648, 'ACTIVE', 480],
  ['F40', 'Meru Physio and Rehabilitation Clinic', 'Medical Clinic', 2, 'Private', 'Meru', 0.047, 37.655, 'ACTIVE', 290],
  ['F41', 'Chuka County Referral Hospital', 'Hospital', 5, 'Public', 'Tharaka Nithi', -0.33, 37.65, 'ACTIVE', 350],
  ['F42', 'Chuka Town Medical Laboratory', 'Laboratory', 0, 'Private', 'Tharaka Nithi', -0.334, 37.645, 'ACTIVE', 230],
  ['F43', 'Embu Level 5 Hospital', 'Hospital', 5, 'Public', 'Embu', -0.537, 37.457, 'ACTIVE', 460],
  ['F44', 'Embu Smile Dental Centre', 'Dental Clinic', 2, 'Private', 'Embu', -0.531, 37.451, 'ACTIVE', 320],
  ['F45', 'Kitui County Referral Hospital', 'Hospital', 5, 'Public', 'Kitui', -1.373, 38.012, 'ACTIVE', 410],
  ['F46', 'Mwingi Nutrition and Wellness Clinic', 'Medical Clinic', 2, 'Private', 'Kitui', -0.934, 38.06, 'ACTIVE', 270],
  ['F47', 'Makueni County Referral Hospital', 'Hospital', 5, 'Public', 'Makueni', -1.791, 37.627, 'ACTIVE', 390],
  ['F48', 'Wote Town Pharmacy', 'Pharmacy', 0, 'Private', 'Makueni', -1.785, 37.632, 'EXPIRED', -12],
  // Central
  ['F49', 'J.M. Kariuki Memorial County Referral Hospital', 'Hospital', 5, 'Public', 'Nyandarua', -0.26, 36.378, 'ACTIVE', 370],
  ['F50', 'Ol Kalou Maternity and Nursing Home', 'Nursing Home', 3, 'Private', 'Nyandarua', -0.268, 36.383, 'ACTIVE', 300],
  ['F51', 'Kerugoya County Referral Hospital', 'Hospital', 5, 'Public', 'Kirinyaga', -0.498, 37.282, 'ACTIVE', 430],
  ['F52', 'Kutus Medical Laboratory', 'Laboratory', 0, 'Private', 'Kirinyaga', -0.567, 37.32, 'ACTIVE', 260],
  ['F53', "Murang'a County Referral Hospital", 'Hospital', 5, 'Public', "Murang'a", -0.721, 37.153, 'ACTIVE', 400],
  ['F54', "Murang'a Town Physiotherapy Clinic", 'Medical Clinic', 2, 'Private', "Murang'a", -0.717, 37.149, 'ACTIVE', 280],
  ['F55', 'Kiambu Level 5 Hospital', 'Hospital', 5, 'Public', 'Kiambu', -1.172, 36.833, 'ACTIVE', 470],
  ['F56', 'Thika Diagnostic Imaging Centre', 'Radiology Centre', 0, 'Private', 'Kiambu', -1.039, 37.083, 'ACTIVE', 340],
  // North Rift
  ['F57', 'Lodwar County Referral Hospital', 'Hospital', 5, 'Public', 'Turkana', 3.119, 35.597, 'ACTIVE', 380],
  ['F58', 'Lodwar Lake Road Dispensary', 'Dispensary', 2, 'Faith-based', 'Turkana', 3.125, 35.602, 'ACTIVE', 250],
  ['F59', 'Kapenguria County Referral Hospital', 'Hospital', 5, 'Public', 'West Pokot', 1.24, 35.113, 'ACTIVE', 360],
  ['F60', 'Makutano Medical Clinic', 'Medical Clinic', 2, 'Private', 'West Pokot', 1.245, 35.118, 'ACTIVE', 230],
  ['F61', 'Samburu County Referral Hospital', 'Hospital', 4, 'Public', 'Samburu', 1.097, 36.698, 'ACTIVE', 350],
  ['F62', 'Maralal Town Pharmacy', 'Pharmacy', 0, 'Private', 'Samburu', 1.1, 36.702, 'ACTIVE', 270],
  ['F63', 'Kitale County Referral Hospital', 'Hospital', 5, 'Public', 'Trans Nzoia', 1.017, 35.002, 'ACTIVE', 440],
  ['F64', 'Kitale Highlands Medical Laboratory', 'Laboratory', 0, 'Private', 'Trans Nzoia', 1.019, 35.006, 'ACTIVE', 290],
  ['F65', 'Iten County Referral Hospital', 'Hospital', 4, 'Public', 'Elgeyo Marakwet', 0.673, 35.508, 'ACTIVE', 380],
  ['F66', 'Iten Sports Physiotherapy Clinic', 'Medical Clinic', 2, 'Private', 'Elgeyo Marakwet', 0.67, 35.512, 'ACTIVE', 310],
  ['F67', 'Kapsabet County Referral Hospital', 'Hospital', 5, 'Public', 'Nandi', 0.203, 35.102, 'ACTIVE', 400],
  ['F68', 'Kapsabet Family Dental Clinic', 'Dental Clinic', 2, 'Private', 'Nandi', 0.2, 35.106, 'ACTIVE', 260],
  ['F69', 'Baringo County Referral Hospital', 'Hospital', 5, 'Public', 'Baringo', 0.491, 35.741, 'ACTIVE', 370],
  ['F70', 'Kabarnet Town Health Centre', 'Health Centre', 3, 'Public', 'Baringo', 0.495, 35.745, 'ACTIVE', 320],
  // Central and South Rift
  ['F71', 'Nanyuki Teaching and Referral Hospital', 'Hospital', 5, 'Public', 'Laikipia', 0.012, 37.07, 'ACTIVE', 420],
  ['F72', 'Nanyuki Equator Pharmacy', 'Pharmacy', 0, 'Private', 'Laikipia', 0.007, 37.074, 'ACTIVE', 280],
  ['F73', 'Narok County Referral Hospital', 'Hospital', 5, 'Public', 'Narok', -1.083, 35.87, 'ACTIVE', 410],
  ['F74', 'Narok Mara Medical Clinic', 'Medical Clinic', 2, 'Private', 'Narok', -1.079, 35.865, 'ACTIVE', 240],
  ['F75', 'Kajiado County Referral Hospital', 'Hospital', 5, 'Public', 'Kajiado', -1.852, 36.784, 'ACTIVE', 390],
  ['F76', 'Kitengela Medical Laboratory', 'Laboratory', 0, 'Private', 'Kajiado', -1.474, 36.961, 'ACTIVE', 300],
  ['F77', 'Longisa County Referral Hospital', 'Hospital', 5, 'Public', 'Bomet', -0.856, 35.389, 'ACTIVE', 380],
  ['F78', 'Bomet Town Pharmacy', 'Pharmacy', 0, 'Private', 'Bomet', -0.782, 35.342, 'ACTIVE', 250],
  // Western and Nyanza
  ['F79', 'Vihiga County Referral Hospital', 'Hospital', 5, 'Public', 'Vihiga', 0.083, 34.723, 'ACTIVE', 360],
  ['F80', 'Mbale Community Dispensary', 'Dispensary', 2, 'Faith-based', 'Vihiga', 0.079, 34.719, 'ACTIVE', 230],
  ['F81', 'Bungoma County Referral Hospital', 'Hospital', 5, 'Public', 'Bungoma', 0.566, 34.561, 'ACTIVE', 450],
  ['F82', 'Kanduyi Dental Clinic', 'Dental Clinic', 2, 'Private', 'Bungoma', 0.57, 34.566, 'ACTIVE', 290],
  ['F83', 'Siaya County Referral Hospital', 'Hospital', 5, 'Public', 'Siaya', 0.061, 34.288, 'ACTIVE', 400],
  ['F84', 'Bondo Lakeside Pharmacy', 'Pharmacy', 0, 'Private', 'Siaya', -0.098, 34.274, 'ACTIVE', 270],
  ['F85', 'Nyamira County Referral Hospital', 'Hospital', 5, 'Public', 'Nyamira', -0.567, 34.935, 'ACTIVE', 380],
  ['F86', 'Nyamira Highlands Medical Clinic', 'Medical Clinic', 2, 'Private', 'Nyamira', -0.563, 34.94, 'ACTIVE', 250],
]

// key, facilityCode, name, category, level, ownership, county, lat, lng, status, days until expiry
const facilitySerialByCounty = {}
export const FACILITIES = FACILITY_ROWS.map(([key, ...rest]) => {
  const county = rest[4]
  const next = facilitySerialByCounty[county] ?? facilityStartSerial(county)
  facilitySerialByCounty[county] = next + 1
  return [key, `FAC-${COUNTY_ABBR[county]}-${next}`, ...rest]
})

// Facility key -> local /facilities/<slug>.jpg or Unsplash photo URL.
// Generated locally for F1 showcase facility; remaining facilities use visually verified Unsplash images.
const facilityPhoto = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=800&q=80`
export const FACILITY_PHOTOS = {
  // 1. Hospital (41 Facilities)
  F1: '/facilities/uhuru-highway-referral-hospital.jpg',
  F2: facilityPhoto('1626315869436-d6781ba69d6e'),
  F3: facilityPhoto('1587351021821-f871837248c6'),
  F4: facilityPhoto('1586773860418-d37222d8fce3'),
  F6: facilityPhoto('1516549655169-df83a0774514'),
  F13: facilityPhoto('1769698678497-c41f0ab47c3e'),
  F14: facilityPhoto('1764885517847-79d62138cc58'),
  F15: facilityPhoto('1551038247-3d9af20df552'),
  F21: facilityPhoto('1580615631392-aeb060d526e4'),
  F23: facilityPhoto('1551076805-e1869033e561'),
  F25: facilityPhoto('1519494026892-80bbd2d6fd0d'),
  F27: facilityPhoto('1479839672679-a46483c0e7c8'),
  F29: facilityPhoto('1538108149393-fbbd81895907'),
  F31: facilityPhoto('1481026469463-66327c86e544'),
  F33: facilityPhoto('1517120026326-d87759a7b63b'),
  F35: facilityPhoto('1587351021759-3e566b6af7cc'),
  F37: facilityPhoto('1533042789716-e9a9c97cf4ee'),
  F39: facilityPhoto('1490351267196-b7a67e26e41b'),
  F41: facilityPhoto('1587351021821-f871837248c6'),
  F43: facilityPhoto('1586773860383-dab5f3bc1bcc'),
  F45: facilityPhoto('1764885517847-79d62138cc58'),
  F47: facilityPhoto('1587351021759-3e566b6af7cc'),
  F49: facilityPhoto('1719934398679-d764c1410770'),
  F51: facilityPhoto('1600851555921-d280ba3f019a'),
  F53: facilityPhoto('1626315869436-d6781ba69d6e'),
  F55: facilityPhoto('1586773860383-dab5f3bc1bcc'),
  F57: facilityPhoto('1761881917053-a48d16611196'),
  F59: facilityPhoto('1765294064316-6c72add9e9e6'),
  F61: facilityPhoto('1769147555720-71fc71bfc216'),
  F63: facilityPhoto('1765294152699-93a8a616fe48'),
  F65: facilityPhoto('1762603677582-7b809b5490d8'),
  F67: facilityPhoto('1551038247-3d9af20df552'),
  F69: facilityPhoto('1533042789716-e9a9c97cf4ee'),
  F71: facilityPhoto('1768800731928-455666ac34c7'),
  F73: facilityPhoto('1764885415480-558e5631d371'),
  F75: facilityPhoto('1777108329437-a93e8765a698'),
  F77: facilityPhoto('1665043548008-82dc5e992df2'),
  F79: facilityPhoto('1769147555720-71fc71bfc216'),
  F81: facilityPhoto('1719934398679-d764c1410770'),
  F83: facilityPhoto('1600851555921-d280ba3f019a'),
  F85: facilityPhoto('1777108329437-a93e8765a698'),

  // 2. Health Centre (4 Facilities)
  F5: facilityPhoto('1790309496664-ffa0a03f42f3'),
  F17: facilityPhoto('1790309496664-ffa0a03f42f3'),
  F26: facilityPhoto('1795238799891-917cc7c014c6'),
  F70: facilityPhoto('1597807037496-c56a1d8bc29a'),

  // 3. Dispensary (7 Facilities)
  F8: facilityPhoto('1766299892549-b56b257d1ddd'),
  F9: facilityPhoto('1710074213379-2a9c2653046a'),
  F16: facilityPhoto('1771574204208-b47e2d863bc5'),
  F18: facilityPhoto('1580281657702-257584239a55'),
  F34: facilityPhoto('1519494140681-8b17d830a3e9'),
  F58: facilityPhoto('1777269749032-d8d458ae594d'),
  F80: facilityPhoto('1795238799891-917cc7c014c6'),

  // 4. Medical Clinic (9 Facilities)
  F7: facilityPhoto('1710074213374-e68503a1b795'),
  F36: facilityPhoto('1778151270902-cb0ca572f2ee'),
  F40: facilityPhoto('1758691462878-6edc3d3da1be'),
  F46: facilityPhoto('1629909613654-28e377c37b09'),
  F54: facilityPhoto('1794996590927-bc8f64e90b02'),
  F60: facilityPhoto('1758691461935-202e2ef6b69f'),
  F66: facilityPhoto('1629909615184-74f495363b67'),
  F74: facilityPhoto('1576671494903-8e2bb9327205'),
  F86: facilityPhoto('1519494080410-f9aa76cb4283'),

  // 5. Nursing Home (2 Facilities)
  F30: facilityPhoto('1778151270757-f3793f65e2de'),
  F50: facilityPhoto('1512678080530-7760d81faba6'),

  // 6. Pharmacy (12 Facilities)
  F10: facilityPhoto('1696861308115-54a5e5a134b0'),
  F11: facilityPhoto('1696861286643-341a8d7a79e9'),
  F12: facilityPhoto('1671108503276-1d3d5ab23a3a'),
  F19: facilityPhoto('1586015555751-63bb77f4322a'),
  F20: facilityPhoto('1580281657527-47f249e8f4df'),
  F28: facilityPhoto('1642055514517-7b52288890ec'),
  F38: facilityPhoto('1671108503276-1d3d5ab23a3a'),
  F48: facilityPhoto('1642055514517-7b52288890ec'),
  F62: facilityPhoto('1576091358783-a212ec293ff3'),
  F72: facilityPhoto('1580281657529-557a6abb6387'),
  F78: facilityPhoto('1580281658223-9b93f18ae9ae'),
  F84: facilityPhoto('1597121870960-7b5391b88b84'),

  // 7. Laboratory (5 Facilities)
  F22: facilityPhoto('1602052577122-f73b9710adba'),
  F42: facilityPhoto('1614308460927-5024ba2e1dcb'),
  F52: facilityPhoto('1518152006812-edab29b069ac'),
  F64: facilityPhoto('1572884267966-02340ebc90ac'),
  F76: facilityPhoto('1581091007718-0c50d599bfd0'),

  // 8. Dental Clinic (4 Facilities)
  F24: facilityPhoto('1704455306251-b4634215d98f'),
  F44: facilityPhoto('1643916800611-1302e8d27c38'),
  F68: facilityPhoto('1777331903190-341a3dd0441b'),
  F82: facilityPhoto('1662837625421-5fd8ed6131a0'),

  // 9. Radiology Centre (2 Facilities)
  F32: facilityPhoto('1666214280352-db292c05fd80'),
  F56: facilityPhoto('1530497610245-94d3c16cda28'),
}

// key, fullName, category, specialty, Unsplash photo id, county, status, days until expiry, facility keys
export const PRACTITIONERS = [
  ['P1', 'Dr. Amina Wanjiru Kariuki', 'Doctor / Specialist', 'Paediatrics', '1678695972687-033fa0bdbac9', 'Nairobi', 'ACTIVE', 420, ['F1', 'F2']],
  ['P2', 'Dr. Brian Otieno Ouma', 'Doctor / Specialist', 'General Surgery', '1769072610024-5b8a50f05c73', 'Kisumu', 'ACTIVE', 300, ['F4']],
  ['P3', 'Dr. Samuel Kiprono Rotich', 'Doctor / Specialist', 'Internal Medicine', '1666887360445-e3b7bba7917c', 'Uasin Gishu', 'ACTIVE', 510, ['F6']],
  ['P4', 'Dr. Hassan Abdi Mohamed', 'Doctor / Specialist', 'Obstetrics and Gynaecology', '1645736594095-b9a4cabc1a7c', 'Mombasa', 'SUSPENDED', 200, ['F3']],
  ['P5', 'Dr. Peter Mwangi Njoroge', 'Doctor / Specialist', 'Medical Officer', '1627093143401-2ade923be6c2', 'Nairobi', 'ACTIVE', 640, ['F1']],
  ['P6', 'Grace Achieng Odhiambo', 'Nurse', 'Registered Nurse, Midwifery', '1784333250630-e647a26b2240', 'Kisumu', 'ACTIVE', 380, ['F4', 'F5']],
  ['P7', 'Mercy Nyambura Kamau', 'Nurse', 'Registered Nurse, Critical Care', '1741707039536-113e200f9e0d', 'Nairobi', 'ACTIVE', 250, ['F2']],
  ['P8', 'Faith Chebet Langat', 'Nurse', 'Enrolled Community Health Nurse', '1707306521518-761d0bd77780', 'Kericho', 'EXPIRED', -40, ['F9']],
  ['P9', 'Halima Said Omar', 'Nurse', 'Registered Nurse, Paediatrics', '1743866356146-19096d401273', 'Mombasa', 'ACTIVE', 470, ['F3']],
  ['P10', 'Kevin Mutua Musyoka', 'Clinical Officer', 'General Clinical Medicine', '1666887360742-974c8fce8e6b', 'Machakos', 'ACTIVE', 330, ['F8']],
  ['P11', 'Joseph Wekesa Simiyu', 'Clinical Officer', 'Clinical Officer, Anaesthesia', '1624283384435-1357a9102119', 'Kakamega', 'ACTIVE', 290, ['F7']],
  ['P12', 'Esther Wairimu Gitau', 'Clinical Officer', 'Clinical Officer, Reproductive Health', '1742934027594-876ca3626df4', 'Nakuru', 'REVOKED', 120, ['F10']],
  ['P13', 'Daniel Kimani Mwangi', 'Pharmacist', 'Registered Pharmacist', '1672655412906-8e10ba6ee373', 'Nakuru', 'ACTIVE', 410, ['F10', 'F11']],
  ['P14', 'Lucy Moraa Nyakundi', 'Pharmacist', 'Registered Pharmacist', '1784160053771-4e16aeeceaba', 'Nairobi', 'ACTIVE', 560, ['F12']],
  ['P15', 'Ruth Akinyi Onyango', 'Nurse', 'Registered Nurse, Oncology', '1677195063105-276fd4b95b21', 'Nairobi', 'ACTIVE', 600, ['F1']],
  ['P16', 'Collins Kipkemboi Kirui', 'Clinical Officer', 'Clinical Officer, Paediatrics', '1645736594009-7b16ba35f0bf', 'Uasin Gishu', 'ACTIVE', 220, ['F6']],
  ['P17', 'Dr. Tom Onyango Okello', 'Doctor / Specialist', 'General Surgery', '1622253692010-333f2da6031d', 'Homa Bay', 'ACTIVE', 450, ['F13']],
  ['P18', 'Beryl Anyango Ochieng', 'Nurse', 'Registered Nurse, Midwifery', '1643297654416-05795d62e39c', 'Homa Bay', 'ACTIVE', 320, ['F13']],
  ['P19', 'Dr. Mohamed Nur Abdirahman', 'Doctor / Specialist', 'Internal Medicine', '1666887360369-1901f341fdad', 'Wajir', 'ACTIVE', 380, ['F14']],
  ['P20', 'Fatuma Adan Hussein', 'Nurse', 'Enrolled Community Health Nurse', '1643297653753-2d3f459edc6b', 'Wajir', 'ACTIVE', 290, ['F14', 'F16']],
  ['P21', 'Ahmed Ibrahim Bare', 'Clinical Officer', 'General Clinical Medicine', '1784573333047-9195a36d36c8', 'Wajir', 'ACTIVE', 360, ['F16']],
  ['P22', "Dr. David Githinji Wang'ombe", 'Doctor / Specialist', 'Paediatrics', '1622253694238-3b22139576c6', 'Nyeri', 'ACTIVE', 410, ['F15']],
  ['P23', 'Mary Wambui Gikonyo', 'Nurse', 'Registered Nurse, Critical Care', '1638727295415-286409421143', 'Nyeri', 'ACTIVE', 340, ['F15']],
  ['P24', 'Joseph Mwangi Karani', 'Pharmacist', 'Registered Pharmacist', '1645736593932-2c877741fd6c', 'Nyeri', 'ACTIVE', 500, ['F20']],
  ['P25', 'Dr. Victor Barasa Wafula', 'Doctor / Specialist', 'Obstetrics and Gynaecology', '1672655412906-8e10ba6ee373', 'Busia', 'ACTIVE', 390, ['F17']],
  ['P26', 'Florence Nabwire Ouma', 'Clinical Officer', 'Clinical Officer, Reproductive Health', '1643297654397-97b3201abc7c', 'Busia', 'ACTIVE', 270, ['F17']],
  ['P27', 'Dr. George Omondi Otieno', 'Doctor / Specialist', 'Family Medicine', '1645736593731-4eef033ac37a', 'Migori', 'ACTIVE', 430, ['F18']],
  ['P28', 'Judith Atieno Odhiambo', 'Nurse', 'Registered Nurse, Community Health', '1768076636882-b8015d21c0d0', 'Migori', 'ACTIVE', 310, ['F18']],
  ['P29', 'Dennis Nyambane Mokaya', 'Clinical Officer', 'Clinical Officer, Anaesthesia', '1614023342667-6f060e9d1e04', 'Kisii', 'ACTIVE', 350, ['F19']],
  ['P30', 'Brenda Kerubo Ondieki', 'Pharmacist', 'Registered Pharmacist', '1666886573681-a8fbe983a3fd', 'Kisii', 'ACTIVE', 480, ['F19']],
  // Coast
  ['P31', 'Mwanasiti Bakari Mwinyi', 'Nurse', 'Registered Nurse, Midwifery', '1793313413615-44c316c5ee54', 'Kwale', 'ACTIVE', 390, ['F21']],
  ['P32', 'Hamisi Rashid Chidzuga', 'Laboratory Technologist', 'Medical Microbiology', '1542276677-0aab41a6190f', 'Kwale', 'ACTIVE', 310, ['F22']],
  ['P33', 'Dr. Kahindi Charo Baya', 'Doctor / Specialist', 'Paediatrics', '1605602517387-ec78b947335e', 'Kilifi', 'ACTIVE', 520, ['F23']],
  ['P34', 'Dr. Neema Kadzo Katana', 'Dentist', 'General Dental Practice', '1573497161161-c3e73707e25c', 'Kilifi', 'ACTIVE', 360, ['F24']],
  ['P35', 'Halima Galgalo Dida', 'Nurse', 'Registered Nurse, Community Health', '1636754906126-58a76fa5c45a', 'Tana River', 'ACTIVE', 300, ['F25', 'F26']],
  ['P36', 'Dr. Omar Athman Bwana', 'Doctor / Specialist', 'Medical Officer', '1659904577828-85836db5a45f', 'Lamu', 'ACTIVE', 440, ['F27']],
  ['P37', 'Zainab Shee Mohamed', 'Pharmaceutical Technologist', 'Diploma in Pharmacy', '1613005341945-35e159e522f1', 'Lamu', 'ACTIVE', 280, ['F28']],
  ['P38', 'Grace Wughanga Mwakio', 'Nurse', 'Registered Nurse, Midwifery', '1761234852472-85aeea9c3eac', 'Taita Taveta', 'ACTIVE', 25, ['F30']],
  ['P39', 'Dr. Josphat Mwangeka Mjomba', 'Doctor / Specialist', 'General Surgery', '1605602517229-cdbfc3dfb70c', 'Taita Taveta', 'ACTIVE', 470, ['F29']],
  // North Eastern
  ['P40', 'Dr. Abdullahi Hassan Farah', 'Doctor / Specialist', 'Internal Medicine', '1612720572242-fefde96650f6', 'Garissa', 'ACTIVE', 500, ['F31', 'F32']],
  ['P41', 'Sahra Abdi Ali', 'Nurse', 'Registered Nurse, Critical Care', '1665217140261-5bf310a696e9', 'Garissa', 'ACTIVE', 340, ['F31']],
  ['P42', 'Ibrahim Mohamed Adan', 'Clinical Officer', 'General Clinical Medicine', '1761370980973-a3e04e9f242b', 'Mandera', 'EXPIRED', -15, ['F34']],
  // Upper Eastern
  ['P43', 'Dr. Amina Golicha Roba', 'Doctor / Specialist', 'Obstetrics and Gynaecology', '1743692593927-420e5992fd85', 'Marsabit', 'ACTIVE', 410, ['F35']],
  ['P44', 'Boru Guyo Wario', 'Clinical Officer', 'General Clinical Medicine', '1741940423626-6710e2e06089', 'Marsabit', 'SUSPENDED', 160, ['F36']],
  ['P45', 'Abdia Halake Jillo', 'Pharmacist', 'Registered Pharmacist', '1718048170732-0ef8a77fce9e', 'Isiolo', 'ACTIVE', 330, ['F38']],
  ['P46', 'Dr. Kinoti Mwiti Murithi', 'Doctor / Specialist', 'Orthopaedic Surgery', '1617244147299-5ef406921c35', 'Meru', 'ACTIVE', 560, ['F39']],
  ['P47', 'Kendi Nkatha Mutwiri', 'Physiotherapist', 'Musculoskeletal Physiotherapy', '1573497491765-dccce02b29df', 'Meru', 'ACTIVE', 300, ['F40', 'F39']],
  ['P48', 'Mugendi Kirimi Njeru', 'Laboratory Technologist', 'Clinical Chemistry', '1767821853493-cf1aacf60010', 'Tharaka Nithi', 'ACTIVE', 270, ['F42']],
  ['P49', 'Dr. Wanjira Muthoni Nyaga', 'Dentist', 'Orthodontics', '1561406636-b80293969660', 'Embu', 'ACTIVE', 430, ['F44']],
  ['P50', 'Njiru Ireri Mbogo', 'Nurse', 'Registered Nurse, Theatre', '1771584969936-571ef1c3f130', 'Embu', 'ACTIVE', 350, ['F43']],
  ['P51', 'Mwikali Kavata Musembi', 'Nutritionist', 'Clinical Nutrition and Dietetics', '1645736353780-e70a7d508088', 'Kitui', 'ACTIVE', 290, ['F46', 'F45']],
  ['P52', 'Kyalo Mutinda Nzioka', 'Pharmaceutical Technologist', 'Diploma in Pharmacy', '1764169689207-e23fb66e1fcf', 'Makueni', 'ACTIVE', 240, ['F48']],
  // Central
  ['P53', 'Wairimu Njeri Mathenge', 'Nurse', 'Registered Nurse, Midwifery', '1640058909005-161a3a2db3b4', 'Nyandarua', 'ACTIVE', 380, ['F50']],
  ['P54', 'Muriuki Kariuki Gachoki', 'Laboratory Technologist', 'Haematology and Blood Transfusion', '1610903866883-c280999dcc0e', 'Kirinyaga', 'ACTIVE', 310, ['F52']],
  ['P55', 'Dr. Wangari Wambui Kinyua', 'Doctor / Specialist', 'Paediatrics', '1781296134652-1f9ad66dd29a', 'Kirinyaga', 'ACTIVE', 490, ['F51']],
  ["P56", "Kamau Gitau Ndung'u", 'Physiotherapist', 'Sports Physiotherapy', '1676151216182-765f05bb43d6', "Murang'a", 'ACTIVE', 330, ['F54']],
  ['P57', 'Dr. Njoki Wangui Karanja', 'Doctor / Specialist', 'Radiology', '1763757321139-e7e4de128cd9', 'Kiambu', 'ACTIVE', 520, ['F56', 'F55']],
  ['P58', 'Kimani Mburu Kinuthia', 'Clinical Officer', 'Clinical Officer, Orthopaedics', '1668752432076-3ba91a994219', 'Kiambu', 'ACTIVE', 360, ['F55']],
  // North Rift
  ['P59', 'Ekai Lokorio Ekuam', 'Clinical Officer', 'General Clinical Medicine', '1714118657863-2843a622718b', 'Turkana', 'ACTIVE', 300, ['F58']],
  ['P60', 'Esther Akiru Lokwang', 'Nurse', 'Registered Nurse, Community Health', '1580684828779-ca1f1bbbc31e', 'Turkana', 'ACTIVE', 340, ['F57']],
  ['P61', 'Dr. Samuel Lokales Lotee', 'Doctor / Specialist', 'Medical Officer', '1565884280295-98eb83e41c65', 'West Pokot', 'ACTIVE', 420, ['F59', 'F60']],
  ['P62', 'Naserian Lesuuda Lenaiyasa', 'Nurse', 'Registered Nurse, Midwifery', '1587751544229-1a13176e5d63', 'Samburu', 'ACTIVE', 360, ['F61']],
  ['P63', 'Lemaiyan Lesiamon Leparmorijo', 'Pharmacist', 'Registered Pharmacist', '1596529257881-85dfcdc8f880', 'Samburu', 'ACTIVE', 400, ['F62']],
  ['P64', 'Wanyonyi Barasa Simiyu', 'Laboratory Technologist', 'Medical Microbiology', '1606459431839-90b942dc3754', 'Trans Nzoia', 'ACTIVE', 280, ['F64']],
  ['P65', 'Dr. Nekesa Nafula Wekesa', 'Doctor / Specialist', 'Internal Medicine', '1616291446004-b89a8453561c', 'Trans Nzoia', 'ACTIVE', 450, ['F63']],
  ['P66', 'Kiprotich Kibet Kiptanui', 'Physiotherapist', 'Sports Physiotherapy', '1729691031378-d63d7e81bb38', 'Elgeyo Marakwet', 'ACTIVE', 370, ['F66']],
  ['P67', 'Jepkosgei Chelagat Kiplagat', 'Nurse', 'Registered Nurse, General', '1791487867226-123f52b322ba', 'Elgeyo Marakwet', 'ACTIVE', 310, ['F65']],
  ['P68', 'Dr. Kiplimo Kosgei Tanui', 'Dentist', 'Oral and Maxillofacial Surgery', '1769636929354-59165ba73c7e', 'Nandi', 'ACTIVE', 480, ['F68', 'F67']],
  ['P69', 'Jeruto Chebet Kibor', 'Clinical Officer', 'Clinical Officer, Reproductive Health', '1748290880596-2a2c80530bc0', 'Baringo', 'ACTIVE', 330, ['F70']],
  // Central and South Rift
  ['P70', 'Wambugu Maina Ngatia', 'Pharmacist', 'Registered Pharmacist', '1769636930047-4478f12cf430', 'Laikipia', 'ACTIVE', 390, ['F72']],
  ['P71', 'Dr. Nyokabi Wanjiku Mwangi', 'Doctor / Specialist', 'Anaesthesiology', '1769636930016-5d9f0ca653aa', 'Laikipia', 'ACTIVE', 440, ['F71']],
  ['P72', 'Dr. Lemayian Ole Sankale', 'Doctor / Specialist', 'General Surgery', '1793228101891-7e4d41abc373', 'Narok', 'ACTIVE', 510, ['F73']],
  ['P73', 'Nashipae Naisenya Koikai', 'Clinical Officer', 'General Clinical Medicine', '1793149216428-54e8e5279e91', 'Narok', 'ACTIVE', 290, ['F74']],
  ['P74', 'Naipanoi Seleina Parsimei', 'Laboratory Technologist', 'Haematology and Blood Transfusion', '1793318536254-deaf78880a76', 'Kajiado', 'ACTIVE', 320, ['F76']],
  ['P75', 'Dr. Kasaine Ole Nkoitiko', 'Doctor / Specialist', 'Family Medicine', '1527465162445-a65a97288ce0', 'Kajiado', 'ACTIVE', 470, ['F75']],
  ['P76', 'Chepngeno Cherono Langat', 'Pharmaceutical Technologist', 'Diploma in Pharmacy', '1769636929266-8057f2c5ed52', 'Bomet', 'ACTIVE', 260, ['F78']],
  ['P77', 'Kipkorir Rotich Koech', 'Nurse', 'Registered Nurse, Critical Care', '1612601006505-1254db3e290d', 'Bomet', 'ACTIVE', 350, ['F77']],
  // Western and Nyanza
  ['P78', 'Elizabeth Kageha Mmbaka', 'Nurse', 'Registered Nurse, Community Health', '1558266786-828039fddb36', 'Vihiga', 'ACTIVE', 300, ['F80', 'F79']],
  ['P79', 'Dr. Wafula Masinde Khaemba', 'Doctor / Specialist', 'Obstetrics and Gynaecology', '1769636929231-3cd7f853d038', 'Bungoma', 'ACTIVE', 460, ['F81']],
  ['P80', 'Dr. Nanjala Naliaka Wanjala', 'Dentist', 'Paediatric Dentistry', '1769636929388-99eff95d3bf1', 'Bungoma', 'ACTIVE', 380, ['F82']],
  ['P81', 'Otieno Odhiambo Ogola', 'Pharmacist', 'Registered Pharmacist', '1783012039560-5690190a9b9b', 'Siaya', 'ACTIVE', 410, ['F84']],
  ['P82', "Kemunto Bosibori Nyang'au", 'Clinical Officer', 'Clinical Officer, Paediatrics', '1769636930152-238ed1f7e07f', 'Nyamira', 'ACTIVE', 300, ['F86']],
  ['P83', 'Dr. Ongeri Nyakundi Momanyi', 'Doctor / Specialist', 'Internal Medicine', '1565148343401-5e4aa8f9c2cf', 'Nyamira', 'ACTIVE', 430, ['F85']],
].map((() => {
  const serialByCategory = {}
  return ([key, fullName, category, specialty, ph, county, status, days, facilities]) => {
    const next = serialByCategory[category] ?? REG_START_SERIAL[category]
    serialByCategory[category] = next + 1
    return { key, regNo: `${REG_PREFIX[category]}/${next}`, fullName, category, specialty, photoUrl: photo(ph), county, status, days, facilities }
  }
})())

export const regNoFor = (p) => p.regNo

// Staff accounts. Every county has its own health inspector (NFR9); emails are personal, not role aliases.
const DOMAIN = 'afyahakiki.go.ke'
export const emailFor = (fullName) => `${fullName.toLowerCase().replace(/[^a-z ]/g, '').trim().split(/\s+/).join('.')}@${DOMAIN}`
// county, inspector name (ordered by official county code 001-047)
export const INSPECTORS = [
  ['Mombasa', 'Fatuma Juma'], ['Kwale', 'Salim Mwachiti'], ['Kilifi', 'Kazungu Ngumbao'], ['Tana River', 'Hadija Godana'],
  ['Lamu', 'Abubakar Shee'], ['Taita Taveta', 'Joyce Wakesho'], ['Garissa', 'Abdirahman Gedi'], ['Wajir', 'Hawa Abdille'],
  ['Mandera', 'Mohamed Issack'], ['Marsabit', 'Galgallo Boru'], ['Isiolo', 'Asha Hussein'], ['Meru', 'Gitonga Mutuma'],
  ['Tharaka Nithi', 'Nkirote Mugambi'], ['Embu', 'Ireri Njagi'], ['Kitui', 'Mwende Kilonzo'], ['Machakos', 'Mutuku Nzioki'],
  ['Makueni', 'Ndinda Muli'], ['Nyandarua', 'Gichuki Ndirangu'], ['Nyeri', 'Wanjiru Maina'], ['Kirinyaga', 'Kinyua Muriithi'],
  ["Murang'a", 'Nyambura Kamande'], ['Kiambu', 'Njuguna Kibe'], ['Turkana', 'Ekiru Lokol'], ['West Pokot', 'Domtila Chesang'],
  ['Samburu', 'Lekaada Lemarti'], ['Trans Nzoia', 'Nasimiyu Wafula'], ['Uasin Gishu', 'Kipchumba Sang'], ['Elgeyo Marakwet', 'Jepchirchir Kimaiyo'],
  ['Nandi', 'Kipngetich Bett'], ['Baringo', 'Jebet Kandie'], ['Laikipia', 'Mwangi Wachira'], ['Nakuru', 'Kiprop Chelimo'],
  ['Narok', 'Leshan Sironka'], ['Kajiado', 'Nalangu Sankaire'], ['Kericho', 'Kipkemoi Mutai'], ['Bomet', 'Chepkirui Sigei'],
  ['Kakamega', 'Shiundu Makokha'], ['Vihiga', 'Lilian Kadenyi'], ['Bungoma', 'Juma Wanyonyi'], ['Busia', 'Emojong Okiror'],
  ['Siaya', 'Akinyi Odera'], ['Kisumu', 'Omondi Ojwang'], ['Homa Bay', 'Awino Obura'], ['Migori', 'Mwita Chacha'],
  ['Kisii', 'Kwamboka Ondari'], ['Nyamira', 'Onchiri Mokua'], ['Nairobi', 'Otieno Barasa'],
]

// fullName, email, role, county
export const USERS = [
  ['Tony B. Okwaro', 'admin@afyahakiki.go.ke', 'ADMIN', null],
  ...INSPECTORS.map(([county, name]) => [name, emailFor(name), 'INSPECTOR', county]),
]

// Approximate county headquarters, used for the engineered fraud scenarios.
export const TOWNS = {
  Nairobi: { lat: -1.286, lng: 36.817 }, Mombasa: { lat: -4.043, lng: 39.668 }, Kisumu: { lat: -0.092, lng: 34.768 },
  Nakuru: { lat: -0.303, lng: 36.08 }, Machakos: { lat: -1.517, lng: 37.263 }, Garissa: { lat: -0.453, lng: 39.646 },
}
