import { AnomalyAlert, FraudReport, ScanEvent } from '../models/index.js'
import { alertCountyScope, countyScope } from '../middleware/auth.js'

/** D2 overview: headline counts, 7-day series and result breakdown (FR17), scoped by county. */
export async function overview(req, res) {
  const scope = countyScope(req.user)
  const alertScope = alertCountyScope(req.user)
  const since = new Date(Date.now() - 7 * 86400000)
  const [byResult, byDay, openAlerts, escalated, newReports, totalReports] = await Promise.all([
    ScanEvent.aggregate([{ $match: { ...scope, scannedAt: { $gte: since } } }, { $group: { _id: '$result', n: { $sum: 1 } } }]),
    ScanEvent.aggregate([{ $match: { ...scope, scannedAt: { $gte: since } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$scannedAt' } }, total: { $sum: 1 }, valid: { $sum: { $cond: [{ $eq: ['$result', 'VALID'] }, 1, 0] } }, meanMs: { $avg: '$responseMs' } } }, { $sort: { _id: 1 } }]),
    AnomalyAlert.countDocuments({ ...alertScope, status: { $in: ['OPEN', 'INVESTIGATING'] } }),
    AnomalyAlert.countDocuments({ ...alertScope, status: 'ESCALATED' }),
    FraudReport.countDocuments({ ...alertScope, status: 'NEW' }),
    FraudReport.countDocuments(alertScope),
  ])
  const counts = Object.fromEntries(byResult.map((r) => [r._id, r.n]))
  const total = byResult.reduce((a, r) => a + r.n, 0)
  res.json({
    scope: req.user.role === 'ADMIN' ? 'All counties' : `${req.user.county} County`,
    last7Days: { total, verified: counts.VALID || 0, warning: (counts.SUSPENDED || 0) + (counts.REVOKED || 0) + (counts.EXPIRED || 0), notVerified: (counts.INVALID_SIGNATURE || 0) + (counts.NOT_FOUND || 0), byResult: counts, perDay: byDay.map((d) => ({ date: d._id, total: d.total, valid: d.valid, meanResponseMs: d.meanMs ? Math.round(d.meanMs) : null })) },
    alerts: { open: openAlerts, escalated },
    fraudReports: { new: newReports, total: totalReports },
  })
}
