import mongoose from 'mongoose'

/** D9 Audit log (FR18, NFR11): append-only record of every administrative action. */
const auditLogSchema = new mongoose.Schema(
  {
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    actorName: { type: String, required: true },
    action: { type: String, required: true },
    entityType: { type: String, required: true },
    entityId: { type: String, default: null },
    ipAddress: { type: String, default: null },
    timestamp: { type: Date, default: Date.now, immutable: true },
  },
  { collection: 'audit_logs' },
)

auditLogSchema.index({ timestamp: -1 })

// Append-only: block every update and delete operation at the model level.
const block = function () { throw new Error('audit_logs is append-only: entries cannot be changed or deleted') }
for (const op of ['updateOne', 'updateMany', 'findOneAndUpdate', 'replaceOne', 'deleteOne', 'deleteMany', 'findOneAndDelete']) {
  auditLogSchema.pre(op, block)
}

export default mongoose.model('AuditLog', auditLogSchema)
