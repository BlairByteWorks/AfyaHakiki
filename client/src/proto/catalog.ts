import type { KeyRecord } from './lib/crypto'
import type { AlertType, Thresholds } from './lib/geo'

export const PRACTITIONER_CATEGORIES = ['Doctor / Specialist', 'Dentist', 'Nurse', 'Clinical Officer', 'Pharmacist', 'Pharmaceutical Technologist', 'Laboratory Technologist', 'Physiotherapist', 'Nutritionist'] as const
/** KMHFL facility types. */
export const FACILITY_CATEGORIES = ['Hospital', 'Health Centre', 'Dispensary', 'Medical Clinic', 'Nursing Home', 'Pharmacy', 'Laboratory', 'Dental Clinic', 'Radiology Centre'] as const
export type PractitionerCategory = (typeof PRACTITIONER_CATEGORIES)[number]
export type FacilityCategory = (typeof FACILITY_CATEGORIES)[number]
export type LicenceStatus = 'ACTIVE' | 'SUSPENDED' | 'REVOKED' | 'EXPIRED'
export type ScanResult = 'VALID' | 'INVALID_SIGNATURE' | 'NOT_FOUND' | 'SUSPENDED' | 'REVOKED' | 'EXPIRED'
export type Role = 'ADMIN' | 'INSPECTOR'

export type Practitioner = { id: string; regNo: string; name: string; category: PractitionerCategory; specialty: string; photo: string; county: string; counties?: string[]; status: LicenceStatus; licenceExpiry: string; facilityIds: string[]; createdAt: string }
export type Facility = { id: string; credentialId?: string; code: string; name: string; category: FacilityCategory; level: number; ownership: string; county: string; photo?: string; lat: number; lng: number; status: LicenceStatus; licenceExpiry: string }
export type Credential = { id: string; subjectType: 'PRACTITIONER' | 'FACILITY'; subjectId: string; payloadHash: string; signature: string; kid: string; status: LicenceStatus; issuedAt: string; expiresAt: string; qrText: string; issuedBy: string; history: { at: string; status: LicenceStatus; reason: string; by: string }[] }
export type ScanEvent = { id: string; credentialId: string | null; subjectType?: 'PRACTITIONER' | 'FACILITY'; subjectId?: string; channel: 'QR' | 'MANUAL'; result: ScanResult; lat: number | null; lng: number | null; county: string | null; deviceHash: string; responseMs?: number | null; at: string; reason?: string }
export type AlertStatus = 'OPEN' | 'INVESTIGATING' | 'RESOLVED' | 'ESCALATED'
export type AssignedInspector = { id: string; name: string; county: string }
export type InspectorAlertReport = { by: string; county: string; at: string; finding: 'ESCALATED' | 'ERRONEOUS'; reason: string }
export type Alert = { id: string; credentialId: string; type: AlertType; risk: number; detail: string; scanIds: string[]; status: AlertStatus; county: string; involvedCounties?: string[]; createdAt: string; assignedTo: string | null; assignedInspectors?: AssignedInspector[]; inspectorReport?: InspectorAlertReport | null; inspectorReports?: InspectorAlertReport[]; notes: { at: string; by: string; text: string }[]; distanceKm?: number; minutes?: number; speedKmh?: number }
export type FraudReportNote = { at: string; by: string; text: string; action?: 'REVIEWED' | 'ACTIONED' | 'ESCALATED' | 'DISMISSED' | 'NOTE' }
export type InspectorFraudReport = { by: string; county: string; at: string; finding: 'ESCALATED' | 'DISMISS_RECOMMENDED'; reason: string }
export type FraudReport = { id: string; reference?: string; credentialId: string | null; scanId: string | null; subjectName: string; county: string; involvedCounties?: string[]; description: string; contact: string; status: 'NEW' | 'UNDER_REVIEW' | 'ESCALATED' | 'ACTIONED' | 'DISMISSED'; at: string; assignedTo?: string | null; assignedInspectors?: AssignedInspector[]; inspectorReport?: InspectorFraudReport | null; inspectorReports?: InspectorFraudReport[]; notes?: FraudReportNote[] }
export type AuditEntry = { id: string; actor: string; action: string; entity: string; at: string; ip: string }
export type User = { id: string; name: string; email: string; role: Role; county: string | null; passwordHash: string; failed: number; lockedUntil: string | null; status: 'ACTIVE' | 'DISABLED'; lastLogin: string | null }

export type State = {
  version: number
  practitioners: Practitioner[]
  facilities: Facility[]
  credentials: Credential[]
  keys: KeyRecord[]
  scans: ScanEvent[]
  alerts: Alert[]
  reports: FraudReport[]
  audit: AuditEntry[]
  users: User[]
  thresholds: Thresholds
  retentionDays: number
}

export const REG_PREFIX: Record<PractitionerCategory, string> = { 'Doctor / Specialist': 'KMPDC/D', Dentist: 'KMPDC/DN', Nurse: 'NCK/RN', 'Clinical Officer': 'COC/CO', Pharmacist: 'PPB/PH', 'Pharmaceutical Technologist': 'PPB/PT', 'Laboratory Technologist': 'KMLTTB/LT', Physiotherapist: 'PCK/PT', Nutritionist: 'KNDI/ND' }

export const SPECIALTIES_BY_CATEGORY: Record<PractitionerCategory, readonly string[]> = {
  'Doctor / Specialist': ['Medical Officer (General Practice)', 'Paediatrics', 'Internal Medicine', 'General Surgery', 'Obstetrics and Gynaecology', 'Orthopaedic Surgery', 'Family Medicine', 'Radiology', 'Anaesthesiology'],
  Dentist: ['General Dental Practice', 'Orthodontics', 'Oral and Maxillofacial Surgery', 'Paediatric Dentistry', 'Periodontology', 'Prosthodontics'],
  Nurse: ['Registered Nurse, General', 'Registered Nurse, Midwifery', 'Registered Nurse, Critical Care', 'Registered Nurse, Paediatrics', 'Registered Nurse, Community Health', 'Registered Nurse, Theatre', 'Registered Nurse, Oncology', 'Enrolled Community Health Nurse'],
  'Clinical Officer': ['General Clinical Medicine', 'Clinical Officer, Paediatrics', 'Clinical Officer, Reproductive Health', 'Clinical Officer, Anaesthesia', 'Clinical Officer, Orthopaedics'],
  Pharmacist: ['Registered Pharmacist', 'Clinical Pharmacist', 'Hospital Pharmacist', 'Industrial & Regulatory Pharmacy'],
  'Pharmaceutical Technologist': ['Diploma in Pharmacy', 'Community Pharmacy Practice', 'Hospital Dispensing Practice'],
  'Laboratory Technologist': ['Medical Microbiology', 'Clinical Chemistry', 'Haematology and Blood Transfusion', 'Histopathology and Cytology'],
  Physiotherapist: ['Musculoskeletal Physiotherapy', 'Sports Physiotherapy', 'Neurological Rehabilitation', 'Cardiopulmonary Physiotherapy'],
  Nutritionist: ['Clinical Nutrition and Dietetics', 'Community Nutrition', 'Maternal and Child Nutrition'],
}

export const COUNTY_ABBR: Record<string, string> = {
  Mombasa: 'MSA', Kwale: 'KWL', Kilifi: 'KLF', 'Tana River': 'TRV', Lamu: 'LMU', 'Taita Taveta': 'TTV', Garissa: 'GRS', Wajir: 'WJR',
  Mandera: 'MDR', Marsabit: 'MRS', Isiolo: 'ISL', Meru: 'MRU', 'Tharaka Nithi': 'TNT', Embu: 'EMB', Kitui: 'KTI', Machakos: 'MKS',
  Makueni: 'MKN', Nyandarua: 'NYD', Nyeri: 'NYI', Kirinyaga: 'KRG', "Murang'a": 'MRG', Kiambu: 'KMB', Turkana: 'TRK', 'West Pokot': 'WPK',
  Samburu: 'SBR', 'Trans Nzoia': 'TNZ', 'Uasin Gishu': 'UGS', 'Elgeyo Marakwet': 'EMK', Nandi: 'NND', Baringo: 'BRG', Laikipia: 'LKP',
  Nakuru: 'NKR', Narok: 'NRK', Kajiado: 'KJD', Kericho: 'KRC', Bomet: 'BMT', Kakamega: 'KKG', Vihiga: 'VHG', Bungoma: 'BGM', Busia: 'BSA',
  Siaya: 'SYA', Kisumu: 'KSM', 'Homa Bay': 'HBY', Migori: 'MGR', Kisii: 'KSI', Nyamira: 'NYM', Nairobi: 'NBI',
}
