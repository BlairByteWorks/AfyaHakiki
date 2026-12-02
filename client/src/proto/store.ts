import { useSyncExternalStore } from 'react'
import { API_BASE, ApiError, hasToken, request, setToken } from './api'
import { mapAlert, mapAudit, mapCredential, mapFacility, mapPractitioner, mapReport, mapScan, mapUser } from './api-data'
import type { Alert, Credential, Facility, FraudReport, FraudReportNote, LicenceStatus, Practitioner, PractitionerCategory, ScanEvent, ScanResult, State, User } from './catalog'
import type { Thresholds } from './lib/geo'
import { DEFAULT_THRESHOLDS } from './lib/geo'
export * from './catalog'
export { API_BASE }

type Doc = Record<string, any>
const empty = (): State => ({ version: 6, practitioners: [], facilities: [], credentials: [], keys: [], scans: [], alerts: [], reports: [], audit: [], users: [], thresholds: { ...DEFAULT_THRESHOLDS }, retentionDays: 365 })
let state = empty()
const SESSION_USER_KEY = 'afyahakiki-session-user'
function loadStoredSession(): User | null {
  if (!hasToken()) return null
  try {
    const raw = sessionStorage.getItem(SESSION_USER_KEY)
    return raw ? (JSON.parse(raw) as User) : null
  } catch {
    return null
  }
}
function saveSession(user: User | null) {
  session = user
  try {
    if (user) sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(user))
    else sessionStorage.removeItem(SESSION_USER_KEY)
  } catch { /* ignore storage quota errors */ }
}
let session: User | null = loadStoredSession()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }
export const getState = () => state
export function useStore<T>(select: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => select(state))
}
let activity: { busy: boolean; error: string; connected: boolean; updatedAt: number | null } = { busy: false, error: '', connected: false, updatedAt: null }
export function useApiStatus() { return useSyncExternalStore(subscribe, () => activity) }
export function clearApiError() { activity = { ...activity, error: '' }; emit() }
function failure(error: unknown) {
  if (error instanceof ApiError && error.status === 401 && hasToken()) {
    setToken(null); saveSession(null); state = empty()
  }
  activity = { ...activity, busy: false, error: error instanceof Error ? error.message : 'Request failed. Please try again.' }
  emit()
}
let inFlight = 0
async function operation<T>(fn: () => Promise<T>): Promise<T | null> {
  inFlight++; activity = { ...activity, busy: true, error: '' }; emit()
  try { return await fn() }
  catch (error) { failure(error); return null }
  finally { inFlight--; activity = { ...activity, busy: inFlight > 0 }; emit() }
}

const jwkCache = new Map<string, JsonWebKey>()
async function importPublicJwk(keyId: string, publicKeyPem: string): Promise<JsonWebKey> {
  const cacheKey = `${keyId}:${publicKeyPem}`
  const hit = jwkCache.get(cacheKey)
  if (hit) return hit
  const pem = publicKeyPem.replace(/-----[^-]+-----/g, '').replace(/\s/g, '')
  const key = await crypto.subtle.importKey('spki', Uint8Array.from(atob(pem), (c) => c.charCodeAt(0)), { name: 'ECDSA', namedCurve: 'P-256' }, true, ['verify'])
  const jwk = await crypto.subtle.exportKey('jwk', key)
  jwkCache.set(cacheKey, jwk)
  return jwk
}

let refreshPromise: Promise<void> | null = null
export async function refreshWorkspace() {
  if (!hasToken()) return
  if (refreshPromise) return refreshPromise
  refreshPromise = (async () => {
    const d = await request('/workspace')
    const keys = await Promise.all(d.keys.map(async (k: Doc) => ({
      kid: k.keyId,
      publicJwk: await importPublicJwk(k.keyId, k.publicKeyPem),
      status: k.status,
      createdAt: k.createdAt,
    })))
    state = {
      ...empty(), practitioners: d.practitioners.map(mapPractitioner), facilities: d.facilities.map(mapFacility),
      credentials: d.credentials.map(mapCredential), scans: d.scans.map(mapScan).sort((a: ScanEvent, b: ScanEvent) => a.at.localeCompare(b.at)),
      alerts: d.alerts.map(mapAlert), reports: d.reports.map(mapReport), users: d.users.map(mapUser), audit: d.audit.map(mapAudit), keys,
      thresholds: d.thresholds,
    }
    if (session && !state.users.some((u) => u.id === session!.id)) state.users.push(session)
    activity = { ...activity, connected: true, updatedAt: Date.now() }; emit()
  })().finally(() => { refreshPromise = null })
  return refreshPromise
}
export async function refreshFromServer(background = false) {
  if (background) {
    try { await refreshWorkspace(); return true }
    catch (error) { failure(error); return null }
  }
  return operation(async () => { await refreshWorkspace(); return true })
}
export async function init() {
  const saved = sessionStorage.getItem('afyahakiki-last-api-result')
  if (saved) { try { acceptVerification(JSON.parse(saved)) } catch { sessionStorage.removeItem('afyahakiki-last-api-result') } }
  const healthReq = request('/health')
  if (hasToken()) {
    const sessionReq = Promise.all([
      request('/auth/me').then((d) => saveSession(mapUser(d.user))),
      refreshWorkspace(),
    ])
    try {
      const health = await healthReq
      activity = { ...activity, connected: health.database === 'connected' }
    } catch {
      activity = { ...activity, connected: false }
      emit()
      return
    }
    try {
      await sessionReq
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setToken(null); saveSession(null); state = empty()
      }
    }
  } else {
    try {
      const health = await healthReq
      activity = { ...activity, connected: health.database === 'connected' }
    } catch {
      activity = { ...activity, connected: false }
    }
  }
  emit()
}

export type SearchMatch = { credentialId: string; name: string; regNo?: string; facilityCode?: string; category: string; specialty?: string; county: string; counties?: string[]; photoUrl?: string; level?: number; status: string }
export async function searchRegistry(q: string, type: 'P' | 'F', category = '', county = '', signal?: AbortSignal): Promise<SearchMatch[]> {
  const query = new URLSearchParams({ q: q.trim(), type })
  if (category) query.set('category', category)
  if (county) query.set('county', county)
  return (await request(`/search?${query}`, { signal })).results
}
export type Located = { lat: number; lng: number; county?: string } | null
const upsert = <T extends { id: string }>(items: T[], item: T) => [...items.filter((x) => x.id !== item.id), item]
function acceptVerification(d: Doc) {
  const subject = d.subject
  const sid = subject?.id
  const status = d.result === 'VALID' ? 'ACTIVE' : d.result
  if (subject?.type === 'PRACTITIONER') {
    const facilities = (subject.facilities || []).map((f: Doc) => {
      const mapped = mapFacility(f)
      const existing = state.facilities.find((x) => x.id === mapped.id)
      return existing
        ? {
            ...existing,
            ...mapped,
            photo: mapped.photo || existing.photo,
            credentialId: mapped.credentialId || existing.credentialId,
            code: mapped.code || existing.code,
            level: mapped.level || existing.level,
            ownership: mapped.ownership || existing.ownership,
          }
        : mapped
    })
    for (const f of facilities) state.facilities = upsert(state.facilities, f)
    state.practitioners = upsert(state.practitioners, mapPractitioner({ ...subject, licenceStatus: status, facilityIds: facilities.map((f: Facility) => f.id) }))
  } else if (subject?.type === 'FACILITY') {
    state.facilities = upsert(state.facilities, mapFacility({ ...subject, credentialId: d.credentialId, licenceStatus: status }))
  }
  if (subject && d.credentialId) {
    const previous = state.credentials.find((c) => c.id === d.credentialId)
    state.credentials = upsert(state.credentials, previous ? { ...previous, status, expiresAt: subject.licenceExpiry } : mapCredential({ credentialId: d.credentialId, subjectType: subject.type, subjectId: sid,
      status, expiresAt: subject.licenceExpiry, issuedAt: d.checkedAt, keyId: d.assurance?.keyId, payloadHash: d.assurance?.payloadHash }))
  }
  state.scans = upsert(state.scans, {
    id: d.scanId, credentialId: subject ? d.credentialId : null, subjectType: subject?.type, subjectId: sid,
    channel: d.channel, result: d.result, lat: d.location?.lat ?? null, lng: d.location?.lng ?? null,
    county: d.location?.county ?? null, deviceHash: '', at: d.checkedAt, reason: d.reason,
  })
  state = { ...state }; emit()
}
function deviceId() {
  let id = localStorage.getItem('afyahakiki-device')
  if (!id) { id = crypto.randomUUID(); localStorage.setItem('afyahakiki-device', id) }
  return id
}
async function verify(path: string, body: Doc) {
  return operation(async () => {
    const d = await request(path, { method: 'POST', body: { ...body, deviceId: deviceId() } })
    acceptVerification(d)
    sessionStorage.setItem('afyahakiki-last-api-result', JSON.stringify(d))
    return d.scanId as string
  })
}
export const verifyQr = (qrText: string, location: Located) => verify('/verify', { qrText, location })
export const verifyManual = (credentialId: string, location: Located) => verify('/verify/manual', { credentialId, location })
export function statusResult(c: Credential): ScanResult {
  if (c.status === 'SUSPENDED' || c.status === 'REVOKED') return c.status
  if (c.status === 'EXPIRED' || new Date(c.expiresAt) < new Date(new Date().toDateString())) return 'EXPIRED'
  return 'VALID'
}
export const getSession = () => session
export async function login(email: string, password: string): Promise<{ ok: true; user: User } | { ok: false; error: string }> {
  try {
    const d = await request('/auth/login', { method: 'POST', body: { email: email.trim(), password } })
    setToken(d.token); saveSession(mapUser(d.user))
    activity = { ...activity, connected: true, error: '' }; emit()
    void refreshFromServer(false)
    return { ok: true, user: session! }
  } catch (error) {
    setToken(null); saveSession(null); state = empty()
    activity = { ...activity, busy: false, error: '' }; emit()
    return { ok: false, error: error instanceof Error ? error.message : 'Sign-in failed' }
  }
}
export async function logout(reason?: 'idle') {
  try { if (hasToken()) await request('/auth/logout', { method: 'POST', body: reason ? { reason } : undefined }) }
  catch (error) { failure(error) }
  finally { setToken(null); saveSession(null); state = empty(); sessionStorage.removeItem('afyahakiki-last-api-result'); emit() }
}
async function mutate(path: string, body: unknown, method = 'PATCH') {
  return operation(async () => {
    await request(path, { method, body })
    try { await refreshWorkspace() }
    catch { throw new Error('The change was saved by the API, but refreshing the dashboard failed. Use Refresh; do not submit the change again.') }
    return true
  })
}
export const setCredentialStatus = (id: string, status: LicenceStatus, reason: string, _by: string) => mutate(`/credentials/${id}/status`, { status, reason })
export const renewCredential = (id: string, years: number, _by: string) => mutate(`/credentials/${id}/renew`, { years }, 'POST')
export const rotateKey = (_by: string) => mutate('/settings/keys/rotate', {}, 'POST')
export const updateThresholds = (t: Thresholds, _by: string) => mutate('/settings/thresholds', t, 'PUT')
export const updateAlert = (id: string, patch: Partial<Alert>, note: string | null, _by: string) => mutate(`/alerts/${id}`, { status: patch.status, note: note || undefined })
export function inspectorForCounty(s: State, county: string) {
  return (
    s.users.find((u) => u.role === 'INSPECTOR' && u.county === county && u.status === 'ACTIVE') ||
    s.users.find((u) => u.role === 'INSPECTOR' && u.county === county)
  )
}
export function countyInspectorPlan(
  s: State,
  item: { county: string; assignedTo?: string | null; assignedInspectors?: { id: string; name: string; county: string }[] },
  counties: string[],
) {
  const list = item.assignedInspectors || []
  const entries = counties.map((county) => {
    const inspector = inspectorForCounty(s, county)
    const explicit = list.find((a) => a.county === county)
    const legacyName = list.length === 0 && county === item.county ? item.assignedTo : null
    const assignedName = explicit?.name || legacyName || null
    return { county, inspector, assignedName, assigned: Boolean(assignedName) }
  })
  const assignedNames = [...new Set([...list.map((a) => a.name), ...(list.length === 0 && item.assignedTo ? [item.assignedTo] : [])].filter(Boolean))]
  const unassignedAssignable = entries.filter((e) => !e.assigned && e.inspector && e.inspector.status === 'ACTIVE')
  return { entries, assignedNames, unassignedAssignable }
}
export const assignAlertToCountyInspector = (id: string, _by: string, county?: string) =>
  mutate(`/alerts/${id}`, county ? { action: 'ASSIGN', county } : { action: 'ASSIGN' })
export const submitInspectorAlertReport = (id: string, finding: 'ESCALATED' | 'ERRONEOUS', reason: string, _by: string, _county: string) => mutate(`/alerts/${id}`, { finding, note: reason })
export const decideCredentialAlerts = (credentialId: string, action: 'RESOLVE_ONLY' | 'SUSPEND_AND_RESOLVE' | 'REVOKE_AND_RESOLVE', reason: string) =>
  mutate(`/alerts/credential/${credentialId}/decide`, { action, reason }, 'POST')
export async function addReport(r: Omit<FraudReport, 'id' | 'at' | 'status' | 'notes'>) {
  return operation(async () => {
    const d = await request('/reports', { method: 'POST', body: { subjectName: r.subjectName, county: r.county, description: r.description, contact: r.contact, credentialId: r.credentialId, scanId: r.scanId } })
    return d.reference as string
  })
}
export const updateReport = (id: string, status: FraudReport['status'], _by: string, note?: string, _action?: FraudReportNote['action']) => mutate(`/fraud-reports/${id}`, { status, note })
export const assignReportToCountyInspector = (id: string, _by: string, county?: string) =>
  mutate(`/fraud-reports/${id}`, county ? { action: 'ASSIGN', county } : { action: 'ASSIGN' })
export const submitInspectorFraudReport = (id: string, finding: 'ESCALATED' | 'DISMISS_RECOMMENDED', reason: string, _by: string, _county: string) => mutate(`/fraud-reports/${id}`, { finding, note: reason })
export async function allocateRegistration(type: 'P' | 'F', value: string) {
  return (await request('/registry/number', { method: 'POST', body: type === 'P' ? { type, category: value } : { type, county: value } })).number as string
}
export async function addPractitioner(p: Omit<Practitioner, 'id' | 'createdAt'>, _by: string) {
  return operation(async () => {
    const counties = p.counties && p.counties.length > 0 ? p.counties : [p.county]
    const d = await request('/practitioners', { method: 'POST', body: { fullName: p.name, regNo: p.regNo, category: p.category, specialty: p.specialty, county: counties[0], counties, facilityIds: p.facilityIds, photoUrl: p.photo, licenceExpiry: p.licenceExpiry } })
    const mappedP = mapPractitioner(d.practitioner)
    const mappedC = d.credential ? mapCredential(d.credential) : null
    state = {
      ...state,
      practitioners: upsert(state.practitioners, mappedP),
      credentials: mappedC ? upsert(state.credentials, mappedC) : state.credentials,
    }
    emit()
    void refreshFromServer(true)
    return mappedP.id
  })
}
export async function addFacility(f: Omit<Facility, 'id'>, _by: string) {
  return operation(async () => {
    const d = await request('/facilities', { method: 'POST', body: { name: f.name, facilityCode: f.code, category: f.category, level: f.level, ownership: f.ownership, county: f.county, photoUrl: f.photo || '', location: { lat: f.lat, lng: f.lng }, licenceExpiry: f.licenceExpiry } })
    const mappedF = mapFacility(d.facility)
    const mappedC = d.credential ? mapCredential(d.credential) : null
    state = {
      ...state,
      facilities: upsert(state.facilities, mappedF),
      credentials: mappedC ? upsert(state.credentials, mappedC) : state.credentials,
    }
    emit()
    void refreshFromServer(true)
    return mappedF.id
  })
}
export const createStaffUser = (u: { fullName: string; email: string; role: 'ADMIN' | 'INSPECTOR'; county?: string | null; password: string }) => mutate('/users', u, 'POST')
export const updateStaffUser = (id: string, patch: { fullName?: string; status?: 'ACTIVE' | 'DISABLED'; county?: string; password?: string; unlock?: boolean }) => mutate(`/users/${id}`, patch, 'PATCH')
export function subjectOf(s: State, c: Credential) {
  return c.subjectType === 'PRACTITIONER' ? { kind: 'P' as const, p: s.practitioners.find((x) => x.id === c.subjectId)! } : { kind: 'F' as const, f: s.facilities.find((x) => x.id === c.subjectId)! }
}
export function subjectName(c: Credential) {
  return c.subjectType === 'PRACTITIONER' ? state.practitioners.find((p) => p.id === c.subjectId)?.name ?? '' : state.facilities.find((f) => f.id === c.subjectId)?.name ?? ''
}
export const credentialOf = (s: State, id: string) => s.credentials.find((c) => c.subjectId === id)
