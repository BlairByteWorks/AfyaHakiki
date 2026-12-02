import mongoose from 'mongoose'
import { COUNTY_NAMES } from '../config/counties.js'

/** D1 Users: administrators and county health inspectors (FR1, FR2). */
const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false }, // bcrypt, never returned by default
    role: { type: String, enum: ['ADMIN', 'INSPECTOR'], required: true },
    county: { type: String, enum: [...COUNTY_NAMES, null], default: null, required: function () { return this.role === 'INSPECTOR' } },
    status: { type: String, enum: ['ACTIVE', 'DISABLED'], default: 'ACTIVE' },
    failedLoginAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'users' },
)

export default mongoose.model('User', userSchema)
