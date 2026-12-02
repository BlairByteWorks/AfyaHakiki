import { Router } from 'express'
import mongoose from 'mongoose'
import { env } from '../config/env.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { loginLimiter, reportLimiter, searchLimiter, verifyLimiter } from '../middleware/rateLimits.js'
import { validate } from '../middleware/validate.js'
import * as pub from '../controllers/public.controller.js'
import * as auth from '../controllers/auth.controller.js'
import * as stats from '../controllers/stats.controller.js'
import * as reg from '../controllers/registry.controller.js'
import * as cred from '../controllers/credentials.controller.js'
import * as mon from '../controllers/monitoring.controller.js'
import * as admin from '../controllers/admin.controller.js'
import { workspace } from '../controllers/workspace.controller.js'

const r = Router()
const ADMIN = requireRole('ADMIN')
const STAFF = requireRole('ADMIN', 'INSPECTOR')

/* ---- public (no account, FR9-FR12, FR16) ---- */
r.get('/health', async (req, res) => {
  let analytics = env.analyticsFallback ? 'built-in rules' : 'disabled'
  if (env.analyticsUrl) {
    const up = await fetch(`${env.analyticsUrl}/health`, { signal: AbortSignal.timeout(2000) }).then((x) => x.ok).catch(() => false)
    analytics = up ? `python service (${env.analyticsUrl})` : `python service unreachable${env.analyticsFallback ? '; using built-in rules' : ''}`
  }
  res.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected', analytics, time: new Date().toISOString() })
})
r.post('/verify', verifyLimiter, validate(pub.verifySchema), pub.verify)
r.post('/verify/manual', verifyLimiter, validate(pub.manualSchema), pub.verifyByRecord)
r.get('/search', searchLimiter, validate(pub.searchSchema, 'query'), pub.search)
r.post('/reports', reportLimiter, validate(pub.reportSchema), pub.submitReport)
r.get('/keys', pub.publicKeys)

/* ---- authentication (FR1) ---- */
r.post('/auth/login', loginLimiter, validate(auth.loginSchema), auth.login)
r.get('/auth/me', requireAuth, auth.me)
r.post('/auth/logout', requireAuth, auth.logout)

/* ---- staff: administrators and inspectors, county-scoped (FR2, FR13-FR17) ---- */
r.get('/stats/overview', requireAuth, STAFF, stats.overview)
r.get('/workspace', requireAuth, STAFF, workspace)
r.get('/alerts', requireAuth, STAFF, validate(mon.alertListSchema, 'query'), mon.listAlerts)
r.get('/alerts/:id', requireAuth, STAFF, mon.getAlert)
r.patch('/alerts/:id', requireAuth, STAFF, validate(mon.alertUpdateSchema), mon.updateAlert)
r.get('/fraud-reports', requireAuth, STAFF, validate(mon.reportListSchema, 'query'), mon.listReports)
r.patch('/fraud-reports/:id', requireAuth, STAFF, validate(mon.reportUpdateSchema), mon.updateReport)
r.get('/scans', requireAuth, STAFF, validate(mon.scanListSchema, 'query'), mon.listScans)

/* ---- administrators only (FR3-FR8, FR18, NFR1, NFR12) ---- */
r.get('/practitioners', requireAuth, ADMIN, validate(reg.practitionerListSchema, 'query'), reg.listPractitioners)
r.post('/practitioners', requireAuth, ADMIN, validate(reg.practitionerCreateSchema), reg.createPractitioner)
r.post('/registry/number', requireAuth, ADMIN, validate(reg.numberSchema), reg.nextNumber)
r.get('/practitioners/:id', requireAuth, ADMIN, reg.getPractitioner)
r.patch('/practitioners/:id', requireAuth, ADMIN, validate(reg.practitionerUpdateSchema), reg.updatePractitioner)

r.get('/facilities', requireAuth, ADMIN, validate(reg.facilityListSchema, 'query'), reg.listFacilities)
r.post('/facilities', requireAuth, ADMIN, validate(reg.facilityCreateSchema), reg.createFacility)
r.get('/facilities/:id', requireAuth, ADMIN, reg.getFacility)
r.patch('/facilities/:id', requireAuth, ADMIN, validate(reg.facilityUpdateSchema), reg.updateFacility)

r.get('/credentials/:credentialId', requireAuth, ADMIN, cred.getCredential)
r.get('/credentials/:credentialId/qr.png', requireAuth, ADMIN, cred.credentialQr)
r.patch('/credentials/:credentialId/status', requireAuth, ADMIN, validate(cred.statusSchema), cred.setStatus)
r.post('/credentials/:credentialId/renew', requireAuth, ADMIN, validate(cred.renewSchema), cred.renew)
r.post('/alerts/credential/:credentialId/decide', requireAuth, ADMIN, validate(mon.credentialDecisionSchema), mon.decideCredentialAlerts)

r.get('/audit', requireAuth, ADMIN, validate(mon.auditListSchema, 'query'), mon.listAudit)
r.get('/users', requireAuth, ADMIN, admin.listUsers)
r.post('/users', requireAuth, ADMIN, validate(admin.userCreateSchema), admin.createUser)
r.patch('/users/:id', requireAuth, ADMIN, validate(admin.userUpdateSchema), admin.updateUser)
r.get('/settings/thresholds', requireAuth, ADMIN, admin.readThresholds)
r.put('/settings/thresholds', requireAuth, ADMIN, validate(admin.thresholdSchema), admin.writeThresholds)
r.get('/settings/keys', requireAuth, ADMIN, admin.listKeys)
r.post('/settings/keys/rotate', requireAuth, ADMIN, admin.rotate)

export default r
