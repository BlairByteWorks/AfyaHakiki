import mongoose from 'mongoose'
import { COUNTY_NAMES } from '../config/counties.js'
import { inspectorReportSchema } from './InspectorReport.js'

/** D8 Fraud reports (FR16). Contact details are optional; reports can be anonymous. */
const fraudReportSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true },
    credentialId: { type: String, default: null },
    scanId: { type: mongoose.Schema.Types.ObjectId, ref: 'ScanEvent', default: null },
    subjectName: { type: String, required: true, trim: true },
    county: { type: String, enum: COUNTY_NAMES, required: true },
    involvedCounties: [{ type: String, enum: COUNTY_NAMES }],
    description: { type: String, required: true, maxlength: 2000 },
    contact: { type: String, default: '' },
    status: { type: String, enum: ['NEW', 'UNDER_REVIEW', 'ESCALATED', 'ACTIONED', 'DISMISSED'], default: 'NEW' },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    assignedInspectors: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    inspectorReport: { type: inspectorReportSchema, default: null },
    inspectorReports: { type: [inspectorReportSchema], default: [] },
    notes: [{ _id: false, at: { type: Date, default: Date.now }, by: String, text: String, action: String }],
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: 'submittedAt', updatedAt: true }, collection: 'fraud_reports' },
)

fraudReportSchema.index({ county: 1, status: 1 })
fraudReportSchema.index({ involvedCounties: 1, status: 1 })

export default mongoose.model('FraudReport', fraudReportSchema)
