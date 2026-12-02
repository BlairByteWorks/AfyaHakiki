import mongoose from 'mongoose'
import { COUNTY_NAMES } from '../config/counties.js'
import { FACILITY_CATEGORIES, LICENCE_STATUS, pointSchema } from './common.js'

/** D3 Facilities (FR5). The GPS location is the reference for location-mismatch detection. */
const facilitySchema = new mongoose.Schema(
  {
    facilityCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, enum: FACILITY_CATEGORIES, required: true },
    level: { type: Number, min: 0, max: 6, default: 0 },
    ownership: { type: String, enum: ['Public', 'Private', 'Faith-based'], required: true },
    county: { type: String, enum: COUNTY_NAMES, required: true },
    photoUrl: { type: String, default: '' },
    location: { type: pointSchema, required: true },
    licenceStatus: { type: String, enum: LICENCE_STATUS, default: 'ACTIVE' },
    licenceExpiry: { type: Date, required: true },
  },
  { timestamps: true, collection: 'facilities' },
)

facilitySchema.index({ location: '2dsphere' })
facilitySchema.index({ name: 'text' })
facilitySchema.index({ category: 1, county: 1 })

export default mongoose.model('Facility', facilitySchema)
