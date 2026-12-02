import { AppError } from '../middleware/errors.js'

/** Authorizes transitions before any case is saved. County access is checked by controllers. */
export function caseDecision(user, record, body, kind) {
  const alert = kind === 'alert'
  const open = alert ? 'OPEN' : 'NEW'
  const investigating = alert ? 'INVESTIGATING' : 'UNDER_REVIEW'
  const closed = alert ? ['RESOLVED'] : ['ACTIONED', 'DISMISSED']
  const note = body.note?.trim()
  if (closed.includes(record.status)) throw new AppError(409, 'This case is already closed')
  if (user.role === 'ADMIN') {
    if (body.finding || body.status === 'ESCALATED') throw new AppError(403, 'Only inspectors submit field findings')
    const hasReport = Boolean(record.inspectorReport || (record.inspectorReports && record.inspectorReports.length > 0))
    if (closed.includes(body.status) && (!hasReport || !note || note.length < 4)) {
      throw new AppError(400, 'An inspector report and an administrator reason are required to close this case')
    }
  } else {
    if (body.action === 'ASSIGN' || closed.includes(body.status) || body.status === open) {
      throw new AppError(403, 'Only administrators assign inspectors or close cases')
    }
    const isMultiCounty = (record.involvedCounties?.length || 0) > 1
    if (!isMultiCounty && record.assignedTo && String(record.assignedTo) !== String(user._id)) {
      throw new AppError(403, 'This case is assigned to another inspector')
    }
    if (body.finding || body.status === 'ESCALATED') {
      if (record.status === open) throw new AppError(409, 'Start the investigation before submitting findings')
      if (!note || note.length < 4) throw new AppError(400, 'Written investigation findings are required')
    }
  }
  const finding = body.finding || (body.status === 'ESCALATED' ? 'ESCALATED' : null)
  return { note, finding, investigating }
}
