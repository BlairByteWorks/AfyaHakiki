import { AuditLog } from '../models/index.js'

/** FR18: append-only record of who did what, when and from where. */
export function audit(req, action, entityType, entityId = null) {
  return AuditLog.create({ actorId: req.user?._id ?? null, actorName: req.user?.fullName ?? 'System', action, entityType, entityId: entityId ? String(entityId) : null, ipAddress: req.ip })
}
