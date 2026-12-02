import { useMemo, useState } from 'react'
import { CheckCircle2, ChevronDown, ChevronUp, Clock3, FileCheck2, Flag, Link2, Search, Send, ShieldAlert, UserCheck, UserPlus, X, XCircle } from 'lucide-react'
import { StaffShell, useStaff } from './StaffShell'
import { scope } from './scope'
import { assignReportToCountyInspector, countyInspectorPlan, subjectOf, submitInspectorFraudReport, updateReport, useStore, type FraudReport } from '../store'
import { COUNTIES } from '../lib/geo'
import { href } from '../router'
import { Btn, Card, Empty, ago, fmtTime, inputCls } from '../ui'
import { t as tr } from '../i18n'

const TONE: Record<FraudReport['status'], string> = {
  NEW: 'bg-[var(--bg-FDECE6)] text-[var(--fg-A3340B)]',
  UNDER_REVIEW: 'bg-[var(--bg-FDF3E1)] text-[var(--fg-93600F)]',
  ESCALATED: 'bg-[var(--bg-173B57)] text-white',
  ACTIONED: 'bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]',
  DISMISSED: 'bg-[var(--bg-EAF1F2)] text-[var(--fg-5D7380)]',
}

function ReportItem({ r }: { r: FraudReport }) {
  const user = useStaff()!
  const s = useStore((st) => st)
  const isAdmin = user.role === 'ADMIN'
  const [open, setOpen] = useState(r.status !== 'ACTIONED' && r.status !== 'DISMISSED')
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  const c = r.credentialId ? s.credentials.find((x) => x.id === r.credentialId) : null
  const sub = c ? subjectOf(s, c) : null

  const counties = r.involvedCounties && r.involvedCounties.length > 0 ? r.involvedCounties : [r.county]
  const { entries: countyEntries, assignedNames, unassignedAssignable } = countyInspectorPlan(s, r, counties)
  const reportsList =
    r.inspectorReports && r.inspectorReports.length > 0
      ? r.inspectorReports
      : r.inspectorReport
        ? [r.inspectorReport]
        : []
  const displayStatus = isAdmin && r.status === 'ESCALATED' ? 'UNDER_REVIEW' : r.status

  async function handleInspectorReport(finding: 'ESCALATED' | 'DISMISS_RECOMMENDED') {
    if (!note.trim()) {
      setErr('Please enter your investigation findings and reason so it can be reported to the Administrator.')
      return
    }
    setErr('')
    const ok = await submitInspectorFraudReport(r.id, finding, note.trim(), user.name, user.county || r.county)
    if (ok) setNote('')
  }

  async function handleAdminDecision(decision: 'ACTIONED' | 'DISMISSED') {
    const defaultText =
      decision === 'ACTIONED'
        ? 'Administrative enforcement action completed based on county inspection report.'
        : 'Report formally dismissed by Administrator after reviewing county inspector findings.'
    const ok = await updateReport(r.id, decision, user.name, note.trim() || defaultText, decision)
    if (ok) setNote('')
    setErr('')
  }

  return (
    <li className="border-b border-[var(--bd-EDF2F1)] p-5 last:border-0">
      <div className="grid gap-3 md:grid-cols-[1fr_auto]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2.5 py-[3px] text-[11px] font-bold uppercase tracking-[0.4px] ${TONE[displayStatus]}`}>
              {tr(displayStatus.replace('_', ' ').toLowerCase())}
            </span>
            {r.status !== 'ACTIONED' && r.status !== 'DISMISSED' &&
              reportsList.map((rep) => (
                <span
                  key={rep.county}
                  className={`rounded-full px-2.5 py-[2px] text-[11px] font-bold ${
                    rep.finding === 'ESCALATED'
                      ? 'bg-[var(--bg-FDECE6)] text-[var(--fg-C2410C)]'
                      : 'bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]'
                  }`}
                >
                  {rep.county}:{' '}
                  {rep.finding === 'ESCALATED'
                    ? tr('Inspector escalated: Serious fraud')
                    : tr('Inspector recommended dismissal')}
                </span>
              ))}
            <span className="font-[Lexend] text-[16px] font-extrabold text-[var(--fg-173B57)]">{r.subjectName}</span>
            <span className="text-[12px] text-[var(--fg-7C909B)]">
              {counties.join(' · ')} · {ago(r.at)} {tr('· ref')} {r.reference ?? r.id.toUpperCase()}
            </span>
          </div>

          <p className="mt-2 max-w-[820px] rounded-[10px] border border-[var(--bd-EDF2F1)] bg-[var(--bg-F7FAF9)] p-3 text-[14px] leading-relaxed text-[var(--fg-3D5563)]">
            “{tr(r.description)}”
          </p>

          <div className="mt-2 flex flex-wrap gap-3 text-[12px] text-[var(--fg-5D7380)]">
            {c && sub && (
              <span className="inline-flex items-center gap-1 font-medium">
                <Link2 size={13} />
                {tr('Linked credential')} <span className="font-mono text-[var(--fg-173B57)]">{c.id}</span>
                {isAdmin && (
                  <>
                    {' '}
                    ·{' '}
                    <a
                      className="font-semibold text-[var(--fg-159F98)] hover:underline"
                      href={href(sub.kind === 'P' ? `/staff/practitioners/${sub.p.id}` : `/staff/facilities/${sub.f.id}`)}
                    >
                      {tr('open record')}
                    </a>
                  </>
                )}
              </span>
            )}
            {r.scanId && <span>{tr('From scan at')} {fmtTime(s.scans.find((x) => x.id === r.scanId)?.at ?? r.at)}</span>}
            <span>
              {tr('Complainant contact:')} <b className="text-[var(--fg-3D5563)]">{r.contact || tr('anonymous')}</b>
            </span>
            <span>
              {assignedNames.length > 1 ? tr('County inspectors:') : tr('County inspector:')}{' '}
              <b className="text-[var(--fg-173B57)]">{assignedNames.length > 0 ? assignedNames.join(', ') : tr('Not yet started')}</b>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-start gap-2 self-start md:justify-end">
          {isAdmin && r.status !== 'ACTIONED' && r.status !== 'DISMISSED' && unassignedAssignable.length > 0 && (
            <button
              type="button"
              onClick={() => assignReportToCountyInspector(r.id, user.name)}
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--bg-173B57)] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[var(--bg-0F2C43)]"
            >
              <UserPlus size={14} />
              {unassignedAssignable.length > 1
                ? unassignedAssignable.length === 2
                  ? tr('Assign both inspectors')
                  : tr('Assign all inspectors ({n})', { n: unassignedAssignable.length })
                : unassignedAssignable[0]?.inspector
                  ? `${tr('Assign')} ${unassignedAssignable[0].inspector.name}`
                  : tr('Assign inspector')}
            </button>
          )}
          {!isAdmin && r.status === 'NEW' && (
            <Btn
              kind="teal"
              onClick={() => {
                updateReport(r.id, 'UNDER_REVIEW', user.name, 'Investigation started by county health inspector.', 'REVIEWED')
                setOpen(true)
              }}
            >
              <UserCheck size={15} />
              {tr('Start investigation')}
            </Btn>
          )}
          <button
            type="button"
            onClick={() => setOpen(!open)}
            className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--bd-CBD8DC)] bg-[var(--surface)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--fg-3D5563)] hover:bg-[var(--bg-F2F6F7)]"
          >
            {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            {tr('Details & report')}
          </button>
        </div>
      </div>

      {open && (
        <div className="mt-4 rounded-[12px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-4">
          {/* County Inspectors Assignment Breakdown */}
          {(counties.length > 1 || isAdmin) && (
            <div className="mb-4 grid gap-1.5 rounded-[10px] bg-[var(--bg-F7FAF9)] px-3.5 py-2.5 text-[12.5px] ring-1 ring-[var(--bd-EDF2F1)]">
              <div className="text-[11px] font-bold uppercase tracking-[0.5px] text-[var(--fg-5D7380)]">
                {counties.length > 1 ? tr('Counties & inspectors involved') : tr('Assigned county inspector')}
              </div>
              {countyEntries.map((entry) => (
                <div key={entry.county} className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-[var(--fg-173B57)]">{entry.county}:</span>
                    <span className="text-[var(--fg-3D5563)]">
                      {entry.assignedName ?? entry.inspector?.name ?? (isAdmin ? tr('No active inspector') : tr('Not yet assigned'))}
                    </span>
                  </div>
                  {entry.assigned ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-E3F5F2)] px-2 py-0.5 text-[11px] font-bold text-[var(--fg-0E6F69)]">
                      <CheckCircle2 size={11} />
                      {tr('Assigned')}
                    </span>
                  ) : (
                    isAdmin && r.status !== 'ACTIONED' && r.status !== 'DISMISSED' && entry.inspector && entry.inspector.status === 'ACTIVE' && (
                      <button
                        type="button"
                        onClick={() => assignReportToCountyInspector(r.id, user.name, entry.county)}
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

          {/* Inspector Submitted Reports & Reasons */}
          {reportsList.map((rep) => (
            <div
              key={rep.county}
              className={`mb-4 rounded-[10px] border p-3.5 text-[13px] ${
                rep.finding === 'ESCALATED'
                  ? 'border-[var(--bd-F6CDBF)] bg-[var(--bg-FDECE6)]'
                  : 'border-[var(--bd-BFE7E0)] bg-[var(--bg-E3F5F2)]'
              }`}
            >
              <div className="flex items-center justify-between text-[11.5px] font-bold uppercase tracking-[0.5px] text-[var(--fg-173B57)]">
                <span>
                  {rep.finding === 'ESCALATED'
                    ? tr('Inspector Field Report — Serious Fraud Escalation')
                    : tr('Inspector Field Report — Dismissal Reason')}
                </span>
                <span className="font-mono text-[var(--fg-5D7380)]">{rep.county}</span>
              </div>
              <p className="mt-1.5 font-medium leading-relaxed text-[var(--fg-173B57)]">“{tr(rep.reason)}”</p>
              <div className="mt-1.5 text-[11.5px] text-[var(--fg-5D7380)]">
                {tr('Submitted by')} <b>{rep.by}</b> · {fmtTime(rep.at)}
              </div>
            </div>
          ))}

          {/* Inspector Controls */}
          {!isAdmin && r.status !== 'ACTIONED' && r.status !== 'DISMISSED' && r.status !== 'NEW' && (
            <div className="grid gap-2.5">
              <div className="text-[12px] font-bold uppercase tracking-[0.5px] text-[var(--fg-5D7380)]">
                {tr('Submit Investigation Report to Administrator *')}
              </div>
              <textarea
                value={note}
                onChange={(e) => {
                  setNote(e.target.value)
                  if (err) setErr('')
                }}
                rows={3}
                className={inputCls}
                placeholder={tr('Write your inspection report: either evidence of serious fraud for escalation, or the reason why this report should be dismissed...')}
              />
              {err && <p className="text-[12.5px] font-semibold text-[var(--fg-C2410C)]">{tr(err)}</p>}
              <div className="flex flex-wrap gap-2">
                <Btn kind="danger" onClick={() => handleInspectorReport('ESCALATED')}>
                  <Send size={15} />
                  {tr('Escalate to Administrator (Serious Fraud)')}
                </Btn>
                <Btn kind="secondary" onClick={() => handleInspectorReport('DISMISS_RECOMMENDED')}>
                  <FileCheck2 size={15} />
                  {tr('Submit Dismissal Reason to Administrator')}
                </Btn>
              </div>
              <p className="text-[11.5px] text-[var(--fg-7C909B)]">
                {tr('All outcomes and reasons are reported to the Administrator, who holds final authority to sanction or close reports.')}
              </p>
            </div>
          )}

          {/* Administrator Controls (No Escalate option — acts on inspector reports) */}
          {isAdmin && reportsList.length > 0 && r.status !== 'ACTIONED' && r.status !== 'DISMISSED' && (
            <div className="grid gap-2.5">
              <div className="text-[12px] font-bold uppercase tracking-[0.5px] text-[var(--fg-5D7380)]">
                {tr('Regulatory Decision & Resolution')}
              </div>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                className={inputCls}
                placeholder={tr('Record regulatory action or closing determination after reviewing the inspector’s report...')}
              />
              <div className="flex flex-wrap gap-2">
                {c && sub && (
                  <a
                    href={href(sub.kind === 'P' ? `/staff/practitioners/${sub.p.id}` : `/staff/facilities/${sub.f.id}`)}
                    className="inline-flex items-center gap-1.5 rounded-[10px] bg-[var(--bg-C2410C)] px-4 py-2.5 text-[13.5px] font-semibold text-white hover:bg-[var(--bg-A3340B)]"
                  >
                    <ShieldAlert size={15} />
                    {tr('Review & Suspend Credential')}
                  </a>
                )}
                <Btn kind="teal" disabled={note.trim().length < 4} onClick={() => handleAdminDecision('ACTIONED')}>
                  <CheckCircle2 size={15} />
                  {tr('Mark Actioned & Resolved')}
                </Btn>
                <Btn kind="secondary" disabled={note.trim().length < 4} onClick={() => handleAdminDecision('DISMISSED')}>
                  <XCircle size={15} />
                  {tr('Confirm Dismissal')}
                </Btn>
              </div>
            </div>
          )}

          {/* Chronological Notes History */}
          <div className="mt-4 border-t border-[var(--bd-EDF2F1)] pt-3">
            <div className="text-[11px] font-bold uppercase tracking-[0.5px] text-[var(--fg-7C909B)]">
              {tr('Investigation log')}
            </div>
            {!r.notes || r.notes.length === 0 ? (
              <p className="mt-1 text-[12.5px] italic text-[var(--fg-7C909B)]">{tr('No investigation notes recorded yet.')}</p>
            ) : (
              <ol className="mt-2 grid gap-2">
                {[...r.notes].reverse().map((n, i) => (
                  <li key={i} className="rounded-[8px] border border-[var(--bd-EDF2F1)] bg-[var(--bg-F7FAF9)] p-2.5 text-[12.5px]">
                    <div className="flex items-center justify-between text-[11px] text-[var(--fg-7C909B)]">
                      <span>
                        <b className="text-[var(--fg-173B57)]">{n.by}</b>
                      </span>
                      <span>{fmtTime(n.at)}</span>
                    </div>
                    <p className="mt-1 text-[13px] text-[var(--fg-3D5563)]">{tr(n.text)}</p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}
    </li>
  )
}

export default function FraudReports({ path }: { path: string }) {
  const user = useStaff()
  const s = useStore((st) => st)
  const isAdmin = user?.role === 'ADMIN'
  const [q, setQ] = useState('')
  const [county, setCounty] = useState('')
  const [f, setF] = useState<FraudReport['status'] | ''>('')

  const scopedReports = useMemo(() => (user ? scope(s, user).reports : []), [s, user])

  const matchesStatus = (r: FraudReport, status: FraudReport['status'] | '') => {
    if (!status) return true
    if (isAdmin && status === 'UNDER_REVIEW') return r.status === 'UNDER_REVIEW' || r.status === 'ESCALATED'
    return r.status === status
  }

  const reports = useMemo(() => {
    const term = q.trim().toLowerCase()
    const effectiveCounty = isAdmin ? county : ''
    return scopedReports.filter((r) => {
      if (!matchesStatus(r, f)) return false
      if (effectiveCounty && r.county !== effectiveCounty && !r.involvedCounties?.includes(effectiveCounty)) return false
      if (!term) return true
      return `${r.subjectName} ${r.reference ?? ''} ${r.county} ${(r.involvedCounties || []).join(' ')} ${r.description}`.toLowerCase().includes(term)
    })
  }, [scopedReports, q, county, f, isAdmin])

  if (!user) return null

  const newCount = scopedReports.filter((r) => matchesStatus(r, 'NEW')).length
  const reviewCount = scopedReports.filter((r) => matchesStatus(r, 'UNDER_REVIEW')).length
  const escalatedCount = scopedReports.filter((r) => matchesStatus(r, 'ESCALATED')).length
  const actionedCount = scopedReports.filter((r) => matchesStatus(r, 'ACTIONED')).length
  const dismissedCount = scopedReports.filter((r) => matchesStatus(r, 'DISMISSED')).length
  const openTotal = scopedReports.filter((r) => r.status !== 'ACTIONED' && r.status !== 'DISMISSED').length

  const summaryCards: {
    key: FraudReport['status'] | ''
    label: string
    value: number
    sub: string
    icon: React.ReactNode
    tone: string
  }[] = isAdmin
    ? [
        {
          key: '',
          label: tr('All'),
          value: scopedReports.length,
          sub: tr('{n} active cases', { n: openTotal }),
          icon: <Flag size={16} />,
          tone: 'bg-[var(--bg-EAF1F2)] text-[var(--fg-173B57)]',
        },
        {
          key: 'NEW',
          label: tr('New'),
          value: newCount,
          sub: tr('Awaiting review'),
          icon: <ShieldAlert size={16} />,
          tone: 'bg-[var(--bg-FDECE6)] text-[var(--fg-A3340B)]',
        },
        {
          key: 'UNDER_REVIEW',
          label: tr('Under review'),
          value: reviewCount,
          sub: tr('Active investigation'),
          icon: <Clock3 size={16} />,
          tone: 'bg-[var(--bg-FDF3E1)] text-[var(--fg-93600F)]',
        },
        {
          key: 'ACTIONED',
          label: tr('Actioned'),
          value: actionedCount,
          sub: `${dismissedCount} ${tr('dismissed')}`,
          icon: <CheckCircle2 size={16} />,
          tone: 'bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]',
        },
      ]
    : [
        {
          key: '',
          label: tr('All'),
          value: scopedReports.length,
          sub: tr('{n} active cases', { n: openTotal }),
          icon: <Flag size={16} />,
          tone: 'bg-[var(--bg-EAF1F2)] text-[var(--fg-173B57)]',
        },
        {
          key: 'NEW',
          label: tr('New'),
          value: newCount,
          sub: tr('Awaiting review'),
          icon: <ShieldAlert size={16} />,
          tone: 'bg-[var(--bg-FDECE6)] text-[var(--fg-A3340B)]',
        },
        {
          key: 'UNDER_REVIEW',
          label: tr('Under review'),
          value: reviewCount,
          sub: tr('Active field work'),
          icon: <Clock3 size={16} />,
          tone: 'bg-[var(--bg-FDF3E1)] text-[var(--fg-93600F)]',
        },
        {
          key: 'ESCALATED',
          label: tr('Escalated'),
          value: escalatedCount,
          sub: tr('Sent to administrator'),
          icon: <Send size={16} />,
          tone: 'bg-[var(--bg-EAF1F2)] text-[var(--fg-173B57)]',
        },
        {
          key: 'ACTIONED',
          label: tr('Actioned'),
          value: actionedCount,
          sub: `${dismissedCount} ${tr('dismissed')}`,
          icon: <CheckCircle2 size={16} />,
          tone: 'bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]',
        },
      ]

  const hasFilters = Boolean(q.trim() || county || f)

  return (
    <StaffShell path={path} title={tr('Fraud reports')}>
      {/* Summary KPIs */}
      <div className={`mb-5 grid gap-3.5 ${isAdmin ? 'sm:grid-cols-2 xl:grid-cols-4' : 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5'}`}>
        {summaryCards.map((card) => {
          const selected = f === card.key
          return (
            <button
              key={card.key || 'ALL'}
              type="button"
              onClick={() => setF(card.key)}
              className={`group rounded-[14px] border bg-[var(--surface)] p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgba(11,37,69,0.35)] ${
                selected
                  ? 'border-[var(--bd-159F98)] ring-2 ring-[var(--bd-159F98)]'
                  : 'border-[var(--bd-E1E8E6)] hover:border-[var(--bd-CBD8DC)]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-semibold text-[var(--fg-5D7380)]">{card.label}</span>
                <span className={`grid h-8 w-8 place-items-center rounded-[8px] ${card.tone}`}>{card.icon}</span>
              </div>
              <div className="mt-2 font-[Lexend] text-[28px] font-extrabold tracking-[-1px] tabular-nums">{card.value}</div>
              <div className="text-[12px] text-[var(--fg-7C909B)]">{card.sub}</div>
            </button>
          )
        })}
      </div>

      <Card
        title={tr('{n} fraud reports', { n: reports.length })}
        action={
          hasFilters ? (
            <button
              type="button"
              onClick={() => {
                setQ('')
                setCounty('')
                setF('')
              }}
              className="inline-flex items-center gap-1 rounded-[7px] px-2 py-1 text-[12px] font-semibold text-[var(--fg-159F98)] hover:bg-[var(--bg-EAF1F2)]"
            >
              <X size={13} />
              {tr('Clear')}
            </button>
          ) : undefined
        }
      >
        <div
          className={`grid gap-2.5 border-b border-[var(--bd-EDF2F1)] p-3.5 ${
            isAdmin ? 'md:grid-cols-[1fr_175px_155px]' : 'md:grid-cols-[1fr_155px]'
          }`}
        >
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--fg-98AAB3)]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={tr('Search subject, reference or description...')}
              className={inputCls + ' py-2 pl-9 text-[13px]'}
            />
          </div>

          {isAdmin && (
            <select
              value={county}
              onChange={(e) => setCounty(e.target.value)}
              className={inputCls + ' py-2 text-[13px]'}
              aria-label={tr('County')}
            >
              <option value="">{tr('All counties')}</option>
              {COUNTIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={f}
            onChange={(e) => setF(e.target.value as FraudReport['status'] | '')}
            className={inputCls + ' py-2 text-[13px]'}
            aria-label={tr('Status')}
          >
            <option value="">{tr('All statuses')}</option>
            <option value="NEW">{tr('New')}</option>
            <option value="UNDER_REVIEW">{tr('Under review')}</option>
            {!isAdmin && <option value="ESCALATED">{tr('Escalated')}</option>}
            <option value="ACTIONED">{tr('Actioned')}</option>
            <option value="DISMISSED">{tr('Dismissed')}</option>
          </select>
        </div>

        {reports.length === 0 ? (
          <Empty>{tr('No reports here.')}</Empty>
        ) : (
          <ul>
            {reports.map((r) => (
              <ReportItem key={r.id} r={r} />
            ))}
          </ul>
        )}
      </Card>
    </StaffShell>
  )
}
