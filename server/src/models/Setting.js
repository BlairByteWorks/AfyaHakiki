import mongoose from 'mongoose'

/** D10 Rule parameters (Figure 4.9, Table 4.5): configurable anomaly thresholds. */
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    value: { type: mongoose.Schema.Types.Mixed, required: true },
    updatedBy: { type: String, default: null },
  },
  { timestamps: true, collection: 'settings' },
)

export default mongoose.model('Setting', settingSchema)
