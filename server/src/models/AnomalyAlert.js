import mongoose from 'mongoose'
import { COUNTY_NAMES } from '../config/counties.js'
import { inspectorReportSchema } from './InspectorReport.js'

/** D7 Anomaly alerts (FR14, FR15). scanIds embeds the ALERT_SCAN relationship (Figure 4.10). */
const noteSchema = new mongoose.Schema({ at: { type: Date, default: Date.now }, by: String, text: String }, { _id: false })

const anomalyAlertSchema = new mongoose.Schema(
  {
    credentialId: { type: String, required: true, index: true },
    alertType: { type: String, enum: ['IMPOSSIBLE_TRAVEL', 'LOCATION_MISMATCH', 'HIGH_FREQUENCY'], required: true },
    riskScore: { type: Number, min: 0, max: 99, required: true },
    detail: { type: String, required: true },
    scanIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'ScanEvent' }],
    distanceKm: Number,
    minutes: Number,
    speedKmh: Number,
    county: { type: String, enum: COUNTY_NAMES, required: true },
    involvedCounties: [{ type: String, enum: COUNTY_NAMES }],
    status: { type: String, enum: ['OPEN', 'INVESTIGATING', 'RESOLVED', 'ESCALATED'], default: 'OPEN' },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    assignedInspectors: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    notes: [noteSchema],
    inspectorReport: { type: inspectorReportSchema, default: null },
    inspectorReports: { type: [inspectorReportSchema], default: [] },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'anomaly_alerts' },
)

anomalyAlertSchema.index({ county: 1, status: 1, riskScore: -1 }) // inspector's county queue
anomalyAlertSchema.index({ involvedCounties: 1, status: 1, riskScore: -1 }) // multi-county inspector queue

export default mongoose.model('AnomalyAlert', anomalyAlertSchema)
