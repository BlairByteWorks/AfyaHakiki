import mongoose from 'mongoose'

export const LICENCE_STATUS = ['ACTIVE', 'SUSPENDED', 'REVOKED', 'EXPIRED']
export const PRACTITIONER_CATEGORIES = ['Doctor / Specialist', 'Dentist', 'Nurse', 'Clinical Officer', 'Pharmacist', 'Pharmaceutical Technologist', 'Laboratory Technologist', 'Physiotherapist', 'Nutritionist']
// KMHFL facility types.
export const FACILITY_CATEGORIES = ['Hospital', 'Health Centre', 'Dispensary', 'Medical Clinic', 'Nursing Home', 'Pharmacy', 'Laboratory', 'Dental Clinic', 'Radiology Centre']

/** GeoJSON point. Note the order: [longitude, latitude]. */
export const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: {
      type: [Number],
      validate: { validator: (v) => v.length === 2 && v[0] >= -180 && v[0] <= 180 && v[1] >= -90 && v[1] <= 90, message: 'coordinates must be [lng, lat]' },
    },
  },
  { _id: false },
)
