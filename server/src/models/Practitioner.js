import mongoose from 'mongoose'
import { COUNTY_NAMES } from '../config/counties.js'
import { LICENCE_STATUS, PRACTITIONER_CATEGORIES } from './common.js'

/**
 * D2 Practitioners (FR4). facilityIds resolves the PRACTITIONER_FACILITY relationship (Figure 4.10).
 * photoUrl points to object storage; the image itself is not stored in MongoDB.
 */
const practitionerSchema = new mongoose.Schema(
  {
    regNo: { type: String, required: true, unique: true, trim: true, uppercase: true },
    fullName: { type: String, required: true, trim: true },
    category: { type: String, enum: PRACTITIONER_CATEGORIES, required: true },
    specialty: { type: String, required: true, trim: true },
    photoUrl: { type: String, default: '' },
    county: { type: String, enum: COUNTY_NAMES, required: true },
    counties: [{ type: String, enum: COUNTY_NAMES }],
    facilityIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Facility' }],
    licenceStatus: { type: String, enum: LICENCE_STATUS, default: 'ACTIVE' },
    licenceExpiry: { type: Date, required: true },
  },
  { timestamps: true, collection: 'practitioners' },
)

// Name search with a category filter (FR10).
practitionerSchema.index({ fullName: 'text' })
practitionerSchema.index({ category: 1, county: 1 })

export default mongoose.model('Practitioner', practitionerSchema)
