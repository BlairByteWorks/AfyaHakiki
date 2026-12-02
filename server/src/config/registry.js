export const REG_PREFIX = { 'Doctor / Specialist': 'KMPDC/D', Dentist: 'KMPDC/DN', Nurse: 'NCK/RN', 'Clinical Officer': 'COC/CO', Pharmacist: 'PPB/PH', 'Pharmaceutical Technologist': 'PPB/PT', 'Laboratory Technologist': 'KMLTTB/LT', Physiotherapist: 'PCK/PT', Nutritionist: 'KNDI/ND' }

export const REG_START_SERIAL = {
  'Doctor / Specialist': 10234,
  Dentist: 15410,
  Nurse: 31820,
  'Clinical Officer': 24150,
  Pharmacist: 28161,
  'Pharmaceutical Technologist': 36210,
  'Laboratory Technologist': 42710,
  Physiotherapist: 51340,
  Nutritionist: 60890,
}

export const SPECIALTIES_BY_CATEGORY = {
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

