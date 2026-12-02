import mongoose from 'mongoose'

// Shared by alerts and citizen reports. Identity is always filled by the API.
export const inspectorReportSchema = new mongoose.Schema({
  by: { type: String, required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  county: { type: String, required: true },
  at: { type: Date, default: Date.now },
  finding: { type: String, enum: ['ESCALATED', 'ERRONEOUS', 'DISMISS_RECOMMENDED'], required: true },
  reason: { type: String, required: true, maxlength: 2000 },
}, { _id: false })
