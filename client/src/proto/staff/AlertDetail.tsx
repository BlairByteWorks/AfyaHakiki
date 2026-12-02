import { useState } from 'react'
import { ArrowUpRight, Ban, CheckCircle2, Clock, FileCheck2, Gauge, PauseCircle, Route, Send, ShieldAlert, UserCheck, UserPlus } from 'lucide-react'
import { StaffShell, useStaff } from './StaffShell'
import { AlertStatusPill } from './Alerts'
import { assignAlertToCountyInspector, countyInspectorPlan, decideCredentialAlerts, subjectOf, submitInspectorAlertReport, updateAlert, useStore, type InspectorAlertReport } from '../store'
import { href } from '../router'
import { AlertTypeTag, Avatar, Btn, Card, CatTag, MapView, RESULT_LABEL, RiskBadge, fmtTime, inputCls, type MapPoint } from '../ui'
import { t as tr } from '../i18n'

export default function AlertDetail({ path, id }: { path: string; id: string }) {
  const user = useStaff()
  const s = useStore((st) => st)
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  const [busyDecision, setBusyDecision] = useState(false)
  const [confirmRevoke, setConfirmRevoke] = useState(false)
  const a = s.alerts.find((x) => x.id === id)
  if (!user) return null
  const isAdmin = user.role === 'ADMIN'
  const inspectorHasAccess = Boolean(a && (a.county === user.county || a.involvedCounties?.includes(user.county ?? '')))
  if (!a || (!isAdmin && !inspectorHasAccess)) {
    return (
      <StaffShell path={path} title={tr('Alert')}>
        <p className="text-[var(--fg-5D7380)]">{tr('Alert not found in your county.')}</p>
      </StaffShell>
    )
  }

  const c = s.credentials.find((x) => x.id === a.credentialId)!
  const sub = subjectOf(s, c)

  // Centralize all alerts and county reports tied to this credential for Admin review
  const relatedAlerts = s.alerts
    .filter((x) => x.credentialId === a.credentialId)
    .sort((x, y) => (x.status === 'RESOLVED' ? 1 : 0) - (y.status === 'RESOLVED' ? 1 : 0) || y.risk - x.risk)
  const openRelatedAlerts = relatedAlerts.filter((x) => x.status !== 'RESOLVED')
  const visibleCaseAlerts = isAdmin ? relatedAlerts : [a]

  const allCounties = [...new Set(visibleCaseAlerts.flatMap((x) => [x.county, ...(x.involvedCounties || [])]).filter(Boolean))]
  const { entries: countyEntries, assignedNames, unassignedAssignable } = countyInspectorPlan(s, a, allCounties)
  const scanIdSet = new Set(visibleCaseAlerts.flatMap((x) => x.scanIds))
  const scans = s.scans.filter((x) => scanIdSet.has(x.id)).sort((x, y) => +new Date(x.at) - +new Date(y.at))

  // Gather latest report per county across the consolidated credential case (or single alert for inspector)
  const reportByCounty = new Map<string, InspectorAlertReport>()
  for (const al of visibleCaseAlerts) {
    const list = al.inspectorReports && al.inspectorReports.length > 0 ? al.inspectorReports : al.inspectorReport ? [al.inspectorReport] : []
    for (const r of list) {
      const prev = reportByCounty.get(r.county)
      if (!prev || +new Date(r.at) >= +new Date(prev.at)) reportByCounty.set(r.county, r)
    }
  }
  const countyReports = [...reportByCounty.values()].sort((x, y) => +new Date(y.at) - +new Date(x.at))
  const pendingCounties = allCounties.filter((co) => !reportByCounty.has(co))
  const myCountyReport = user.county ? reportByCounty.get(user.county) : undefined

  const registered = sub.kind === 'F' ? [sub.f] : s.facilities.filter((f) => sub.p.facilityIds.includes(f.id))
  const points: MapPoint[] = [
    ...registered.map((f) => ({ lat: f.lat, lng: f.lng, color: '#0B2545', radius: 8, label: tr('Registered: {name}', { name: f.name }) })),
    ...scans
      .filter((x) => x.lat != null)
      .map((x, i) => ({ lat: x.lat!, lng: x.lng!, color: '#C2410C', radius: 7, label: `${tr('Scan {n}', { n: i + 1 })} · ${x.county} · ${fmtTime(x.at)}` })),
  ]
  const lines =
    scans.filter((x) => x.lat != null).length > 1
      ? [scans.filter((x) => x.lat != null).map((x) => [x.lat!, x.lng!] as [number, number])]
      : []
  const t = s.thresholds

  async function handleInspectorSubmit(finding: 'ESCALATED' | 'ERRONEOUS') {
    if (!note.trim()) {
      setErr('Please enter your investigation findings and reason before submitting to the administrator.')
      return
    }
    setErr('')
    const ok = await submitInspectorAlertReport(a!.id, finding, note.trim(), user!.name, user!.county || a!.county)
    if (ok) setNote('')
  }

  async function handleAdminDecision(action: 'RESOLVE_ONLY' | 'SUSPEND_AND_RESOLVE' | 'REVOKE_AND_RESOLVE') {
    const reason = note.trim()
    if (reason.length < 4) {
      setErr('Please enter a brief administrative decision reason (at least 4 characters).')
      return
    }
    setErr('')
    setBusyDecision(true)
    const ok = await decideCredentialAlerts(c.id, action, reason)
    setBusyDecision(false)
    if (ok) {
      setNote('')
      setConfirmRevoke(false)
    }
  }

  return (
    <StaffShell
      path={path}
      title={tr('Alert investigation')}
      actions={
        <a href={href('/staff/alerts')} className="text-[13px] font-semibold text-[var(--fg-159F98)]">
          {tr('All alerts')}
        </a>
      }
    >
      <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
        <div className="grid gap-5">
          <Card>
            <div className="flex flex-wrap items-start gap-4 p-5">
              <RiskBadge r={a.risk} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <AlertTypeTag t={a.type} />
                  <AlertStatusPill s={a.status} forAdmin={isAdmin} />
                  <span className="text-[12px] text-[var(--fg-7C909B)]">
                    {tr('raised')} {fmtTime(a.createdAt)} · {allCounties.join(' · ')}
                  </span>
                </div>
                <h2 className="mt-2 font-[Lexend] text-[20px] font-extrabold tracking-[-0.4px]">
                  {tr('Why this alert fired')}
                </h2>
                <p className="mt-1 text-[14px] leading-relaxed text-[var(--fg-3D5563)]">{tr(a.detail)}</p>

                {isAdmin && relatedAlerts.length > 1 && (
                  <div className="mt-3 rounded-[10px] border border-[var(--bd-E1E8E6)] bg-[var(--bg-F7FAF9)] px-3.5 py-2.5 text-[12px]">
                    <div className="font-bold text-[var(--fg-173B57)]">
                      {tr('Multi-county case · {n} linked alerts for this credential', { n: relatedAlerts.length })}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {relatedAlerts.map((rel) => (
                        <a
                          key={rel.id}
                          href={href(`/staff/alerts/${rel.id}`)}
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            rel.id === a.id
                              ? 'bg-[var(--bg-173B57)] text-white'
                              : 'border border-[var(--bd-CBD8DC)] bg-[var(--surface)] text-[var(--fg-3D5563)] hover:bg-[var(--bg-E3F5F2)]'
                          }`}
                        >
                          <span>{rel.type.replace('_', ' ')}</span>
                          <span className="opacity-75">· {rel.county}</span>
                          {rel.status === 'RESOLVED' && <CheckCircle2 size={11} />}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            {(() => {
              const metrics: [React.ReactNode, string, string, string][] =
                a.type === 'IMPOSSIBLE_TRAVEL'
                  ? [
                      [<Route size={16} />, 'Distance', a.distanceKm != null ? `${a.distanceKm.toFixed(1)} km` : '—', tr('min D = {v} km', { v: t.dMinKm })],
                      [<Clock size={16} />, 'Time between', a.minutes != null ? `${a.minutes.toFixed(0)} min` : '—', ''],
                      [<Gauge size={16} />, 'Implied speed', a.speedKmh != null ? `${a.speedKmh.toFixed(0)} km/h` : '—', tr('limit V = {v} km/h', { v: t.vMaxKmh })],
                      [<ShieldAlert size={16} />, 'Scans cited', String(scans.length), ''],
                    ]
                  : a.type === 'LOCATION_MISMATCH'
                    ? [
                        [<Route size={16} />, 'Distance', a.distanceKm != null ? `${a.distanceKm.toFixed(1)} km` : '—', tr('limit R = {v} km', { v: t.radiusKm })],
                        [<ShieldAlert size={16} />, 'Scans cited', String(scans.length), ''],
                      ]
                    : [
                        [<Clock size={16} />, 'Time between', `${t.windowMin} min`, tr('window {v} min', { v: t.windowMin })],
                        [<Route size={16} />, 'Distance', `> ${t.dMinKm} km`, tr('min D = {v} km', { v: t.dMinKm })],
                        [<ShieldAlert size={16} />, 'Scans cited', String(scans.length), tr('N = {v} sites', { v: t.maxSites })],
                      ]
              const gridCols =
                metrics.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : metrics.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2'
              return (
                <div className={`grid border-t border-[var(--bd-EDF2F1)] ${gridCols}`}>
                  {metrics.map(([icon, l, v, h]) => (
                    <div key={l} className="border-r border-[var(--bd-EDF2F1)] px-5 py-4 last:border-0">
                      <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--fg-5D7380)]">
                        {icon}
                        {tr(l)}
                      </div>
                      <div className="mt-1 font-[Lexend] text-[20px] font-extrabold tabular-nums">{v}</div>
                      <div className="text-[11.5px] text-[var(--fg-7C909B)]">{h}</div>
                    </div>
                  ))}
                </div>
              )
            })()}
          </Card>

          <Card title={isAdmin && relatedAlerts.length > 1 ? tr('Combined scan trail') : tr('Scan trail')}>
            <div className="p-4">
              <MapView points={points} lines={lines} className="h-[340px]" fitTo="points" />
              <div className="mt-2 flex gap-4 text-[11.5px] text-[var(--fg-5D7380)]">
                <span className="flex items-center gap-1">
                  <i className="h-2.5 w-2.5 rounded-full bg-[var(--bg-173B57)]" />
                  {tr('Registered facility')}
                </span>
                <span className="flex items-center gap-1">
                  <i className="h-2.5 w-2.5 rounded-full bg-[var(--bg-C2410C)]" />
                  {tr('Flagged scan')}
                </span>
              </div>
            </div>
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[var(--bg-F7FAF9)] text-[11.5px] uppercase tracking-[0.5px] text-[var(--fg-7C909B)]">
                <tr>
                  <th className="px-5 py-2">#</th>
                  <th>{tr('Time')}</th>
                  <th>{tr('County')}</th>
                  <th>{tr('Coordinates')}</th>
                  <th>{tr('Result')}</th>
                  <th>{tr('Device')}</th>
                </tr>
              </thead>
              <tbody>
                {scans.map((x, i) => (
                  <tr key={x.id} className="border-t border-[var(--bd-EDF2F1)]">
                    <td className="px-5 py-2.5 font-semibold">{i + 1}</td>
                    <td>{fmtTime(x.at)}</td>
                    <td>{x.county ?? '—'}</td>
                    <td className="font-mono text-[12px]">{x.lat != null ? `${x.lat.toFixed(3)}, ${x.lng!.toFixed(3)}` : tr('not shared')}</td>
                    <td>{RESULT_LABEL[x.result]}</td>
                    <td className="font-mono text-[12px] text-[var(--fg-7C909B)]">{x.deviceHash.slice(0, 8)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>

        <div className="grid content-start gap-5">
          <Card title={tr('Credential concerned')}>
            <div className="flex items-center gap-4 p-5">
              {sub.kind === 'P' ? <Avatar src={sub.p.photo} name={sub.p.name} size={60} /> : null}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CatTag t={sub.kind === 'P' ? sub.p.category : sub.f.category} />
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ${
                      c.status === 'ACTIVE'
                        ? 'bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]'
                        : c.status === 'SUSPENDED'
                          ? 'bg-[var(--bg-FDF3E1)] text-[var(--fg-93600F)]'
                          : 'bg-[var(--bg-FDECE6)] text-[var(--fg-C2410C)]'
                    }`}
                  >
                    {tr(c.status)}
                  </span>
                </div>
                <div className="mt-1 font-[Lexend] text-[17px] font-extrabold">{sub.kind === 'P' ? sub.p.name : sub.f.name}</div>
                <div className="font-mono text-[12px] text-[var(--fg-7C909B)]">
                  {sub.kind === 'P' ? sub.p.regNo : sub.f.code} · {c.id}
                </div>
              </div>
            </div>
            <div className="border-t border-[var(--bd-EDF2F1)] px-5 py-3 text-[13px]">
              <span className="text-[var(--fg-5D7380)]">{tr('Registered at:')} </span>
              {registered.map((f) => f.name).join(', ')}
            </div>
            {isAdmin && (
              <div className="border-t border-[var(--bd-EDF2F1)] px-5 py-3">
                <a
                  className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--fg-159F98)]"
                  href={href(sub.kind === 'P' ? `/staff/practitioners/${sub.p.id}` : `/staff/facilities/${sub.f.id}`)}
                >
                  {tr('Open record and credential')}
                  <ArrowUpRight size={14} />
                </a>
              </div>
            )}
          </Card>

          <Card title={isAdmin ? tr('Inspector reports & regulatory decision') : tr('County investigation & report')}>
            <div className="grid gap-3.5 p-5">
              {/* Involved Counties & Assignment Status */}
              <div className="grid gap-2.5 rounded-[10px] bg-[var(--bg-F7FAF9)] px-3.5 py-2.5 text-[13px] ring-1 ring-[var(--bd-EDF2F1)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[var(--fg-5D7380)]">{allCounties.length > 1 ? tr('Counties involved:') : tr('County inspector:')} </span>
                    <b className="text-[var(--fg-173B57)]">
                      {allCounties.length > 1 ? allCounties.join(', ') : (assignedNames[0] ?? tr('Not yet started'))}
                    </b>
                    {allCounties.length <= 1 && <span className="ml-2 text-[12px] text-[var(--fg-7C909B)]">({a.county})</span>}
                  </div>
                  {isAdmin && a.status !== 'RESOLVED' && unassignedAssignable.length > 0 && (
                    <button
                      type="button"
                      onClick={() => assignAlertToCountyInspector(a.id, user.name)}
                      className="inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--bg-173B57)] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[var(--bg-0F2C43)]"
                    >
                      <UserPlus size={14} />
                      {unassignedAssignable.length > 1
                        ? unassignedAssignable.length === 2
                          ? tr('Assign both inspectors')
                          : tr('Assign all inspectors ({n})', { n: unassignedAssignable.length })
                        : unassignedAssignable[0]?.inspector
                          ? `${tr('Assign to')} ${unassignedAssignable[0].inspector.name}`
                          : tr('Assign county inspector')}
                    </button>
                  )}
                </div>

                {(allCounties.length > 1 || isAdmin) && (
                  <div className="grid gap-1.5 border-t border-[var(--bd-EDF2F1)] pt-2">
                    {countyEntries.map((entry) => (
                      <div key={entry.county} className="flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-[var(--fg-173B57)]">{entry.county}:</span>
                          <span className="text-[var(--fg-3D5563)]">
                            {entry.assignedName ?? entry.inspector?.name ?? tr('No active inspector')}
                          </span>
                        </div>
                        {entry.assigned ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-E3F5F2)] px-2 py-0.5 text-[11px] font-bold text-[var(--fg-0E6F69)]">
                            <CheckCircle2 size={11} />
                            {tr('Assigned')}
                          </span>
                        ) : (
                          isAdmin && a.status !== 'RESOLVED' && entry.inspector && entry.inspector.status === 'ACTIVE' && (
                            <button
                              type="button"
                              onClick={() => assignAlertToCountyInspector(a.id, user.name, entry.county)}
                              className="inline-flex items-center gap-1 rounded-[7px] border border-[var(--bd-CBD8DC)] bg-[var(--surface)] px-2.5 py-1 text-[11.5px] font-semibold text-[var(--fg-173B57)] hover:bg-[var(--bg-E3F5F2)]"
                            >
                              <UserPlus size={12} />
                              {tr('Assign')}
                            </button>
                          )
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Centralized County Inspector Reports (all counties visible together) */}
              {countyReports.length > 0 ? (
                <div className="grid gap-2.5">
                  <div className="flex items-center justify-between text-[11.5px] font-bold uppercase tracking-[0.5px] text-[var(--fg-5D7380)]">
                    <span>{tr('All submitted inspector reports')} ({countyReports.length})</span>
                  </div>
                  {countyReports.map((rep) => (
                    <div
                      key={`${rep.county}-${rep.at}`}
                      className={`rounded-[12px] border p-3.5 text-[13px] ${
                        rep.finding === 'ESCALATED'
                          ? 'border-[var(--bd-F6CDBF)] bg-[var(--bg-FDECE6)]'
                          : 'border-[var(--bd-BFE7E0)] bg-[var(--bg-E3F5F2)]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-bold uppercase tracking-[0.4px] text-[var(--fg-173B57)]">
                        <span>
                          {rep.finding === 'ESCALATED'
                            ? tr('Inspector Escalation Report — Alarming Findings')
                            : tr('Inspector Clearance Report — Erroneous Alert')}
                        </span>
                        <span className="rounded-full bg-[var(--surface)]/80 px-2 py-0.5 font-mono text-[11px] text-[var(--fg-3D5563)]">
                          {rep.county}
                        </span>
                      </div>
                      <p className="mt-1.5 font-medium leading-relaxed text-[var(--fg-173B57)]">“{tr(rep.reason)}”</p>
                      <div className="mt-1.5 text-[11.5px] text-[var(--fg-5D7380)]">
                        {tr('Reported by')} <b>{rep.by}</b> · {fmtTime(rep.at)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                isAdmin && (
                  <div className="rounded-[10px] border border-dashed border-[var(--bd-CBD8DC)] px-3.5 py-3 text-[12.5px] text-[var(--fg-5D7380)]">
                    {tr('No county inspector report submitted yet. You can still act directly below if the evidence on record is sufficient.')}
                  </div>
                )
              )}

              {pendingCounties.length > 0 && (
                <div className="text-[12px] text-[var(--fg-7C909B)]">
                  <span className="font-semibold">{tr('Awaiting report from:')}</span> {pendingCounties.join(', ')}
                </div>
              )}

              {/* Inspector View */}
              {!isAdmin && a.status !== 'RESOLVED' && (
                <>
                  {a.status === 'OPEN' ? (
                    <div className="grid gap-2">
                      <p className="text-[13px] text-[var(--fg-5D7380)]">
                        {tr('Click below to begin investigating this anomaly in your county.')}
                      </p>
                      <Btn
                        kind="teal"
                        onClick={() => updateAlert(a.id, { status: 'INVESTIGATING', assignedTo: user.name }, 'Investigation started by county inspector.', user.name)}
                      >
                        <UserCheck size={16} />
                        {tr('Start investigation')}
                      </Btn>
                    </div>
                  ) : (
                    <div className="grid gap-2.5 border-t border-[var(--bd-EDF2F1)] pt-3">
                      <label className="text-[12.5px] font-semibold text-[var(--fg-3D5563)]">
                        {myCountyReport
                          ? tr('Update your county findings ({county}) *', { county: user.county ?? '' })
                          : tr('Investigation findings & reason (sent to Administrator) *')}
                      </label>
                      <textarea
                        value={note}
                        onChange={(e) => {
                          setNote(e.target.value)
                          if (err) setErr('')
                        }}
                        rows={3}
                        className={inputCls}
                        placeholder={tr('Write your findings: either why this case is alarming fraud, or why it was an erroneous alert...')}
                      />
                      {err && <p className="text-[12.5px] font-semibold text-[var(--fg-C2410C)]">{tr(err)}</p>}
                      <div className="flex flex-wrap gap-2">
                        <Btn kind="danger" onClick={() => handleInspectorSubmit('ESCALATED')}>
                          <Send size={15} />
                          {tr('Escalate to Administrator')}
                        </Btn>
                        <Btn kind="secondary" onClick={() => handleInspectorSubmit('ERRONEOUS')}>
                          <FileCheck2 size={15} />
                          {tr('Report as Erroneous to Administrator')}
                        </Btn>
                      </div>
                      <p className="text-[11.5px] text-[var(--fg-7C909B)]">
                        {tr('Every finding is reported to the central Administrator, who holds sole authority to formally resolve alerts or suspend credentials.')}
                      </p>
                    </div>
                  )}
                </>
              )}

              {/* Centralized One-Stop Administrator Decision Panel */}
              {isAdmin && openRelatedAlerts.length > 0 && (
                <div className="grid gap-3 border-t border-[var(--bd-EDF2F1)] pt-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[12.5px] font-bold text-[var(--fg-173B57)]">
                      {tr('Centralized regulatory action')}
                    </span>
                    <span className="text-[11.5px] font-semibold text-[var(--fg-5D7380)]">
                      {openRelatedAlerts.length > 1
                        ? tr('Applies to {n} open alerts for this credential', { n: openRelatedAlerts.length })
                        : tr('Applies to this alert and credential')}
                    </span>
                  </div>
                  <textarea
                    value={note}
                    onChange={(e) => {
                      setNote(e.target.value)
                      if (err) setErr('')
                    }}
                    rows={3}
                    className={inputCls}
                    placeholder={tr('Record administrative decision reason (e.g. multi-county verification review or credential action)...')}
                  />
                  {err && <p className="text-[12.5px] font-semibold text-[var(--fg-C2410C)]">{tr(err)}</p>}
                  <div className="flex flex-wrap gap-2">
                    {c.status === 'ACTIVE' && (
                      <Btn kind="danger" disabled={busyDecision || note.trim().length < 4} onClick={() => void handleAdminDecision('SUSPEND_AND_RESOLVE')}>
                        <PauseCircle size={16} />
                        {openRelatedAlerts.length > 1 ? tr('Suspend & Resolve All') : tr('Suspend & Resolve')}
                      </Btn>
                    )}
                    {c.status !== 'REVOKED' && (
                      !confirmRevoke ? (
                        <Btn kind="secondary" disabled={busyDecision || note.trim().length < 4} onClick={() => setConfirmRevoke(true)}>
                          <Ban size={15} />
                          {openRelatedAlerts.length > 1 ? tr('Revoke & Resolve All') : tr('Revoke & Resolve')}
                        </Btn>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <Btn kind="danger" disabled={busyDecision || note.trim().length < 4} onClick={() => void handleAdminDecision('REVOKE_AND_RESOLVE')}>
                            <Ban size={15} />
                            {tr('Confirm permanent revoke')}
                          </Btn>
                          <Btn kind="ghost" disabled={busyDecision} onClick={() => setConfirmRevoke(false)}>
                            {tr('Cancel')}
                          </Btn>
                        </div>
                      )
                    )}
                    <Btn kind="teal" disabled={busyDecision || note.trim().length < 4} onClick={() => void handleAdminDecision('RESOLVE_ONLY')}>
                      <CheckCircle2 size={16} />
                      {openRelatedAlerts.length > 1 ? tr('Resolve All (Keep Active)') : tr('Resolve Alert')}
                    </Btn>
                  </div>
                  <p className="text-[11.5px] text-[var(--fg-7C909B)]">
                    {tr('As the central Regulatory Administrator, you hold final authority to review inspector reports, suspend credentials, or resolve alerts.')}
                  </p>
                </div>
              )}

              {openRelatedAlerts.length === 0 && a.status === 'RESOLVED' && (
                <div className="rounded-[10px] bg-[var(--bg-E3F5F2)] px-3.5 py-2.5 text-[13px] font-semibold text-[var(--fg-0E6F69)]">
                  {tr('This alert has been formally resolved by the Administrator.')}
                </div>
              )}
            </div>

            <ol className="border-t border-[var(--bd-EDF2F1)] px-5 py-3">
              <li className="mb-2 text-[11px] font-bold uppercase tracking-[0.5px] text-[var(--fg-7C909B)]">
                {tr('Case history & reports')}
              </li>
              {a.notes.length === 0 && <li className="py-2 text-[13px] text-[var(--fg-7C909B)]">{tr('No notes yet.')}</li>}
              {[...a.notes].reverse().map((n, i) => (
                <li key={i} className="border-b border-dashed border-[var(--bd-E1E8E6)] py-2.5 text-[13px] last:border-0">
                  <div className="text-[11.5px] text-[var(--fg-7C909B)]">
                    <b className="text-[var(--fg-173B57)]">{n.by}</b> · {fmtTime(n.at)}
                  </div>
                  <div className="mt-0.5">{tr(n.text)}</div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </StaffShell>
  )
}
