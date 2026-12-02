import { useMemo, useState } from 'react'
import { CheckCircle2, ChevronRight, Clock3, ShieldAlert, ShieldCheck, UserPlus } from 'lucide-react'
import { StaffShell, useStaff } from './StaffShell'
import { scope } from './scope'
import { assignAlertToCountyInspector, countyInspectorPlan, subjectOf, useStore, type Alert, type AlertStatus } from '../store'
import { href } from '../router'
import { AlertTypeTag, Avatar, Card, Empty, MapView, RiskBadge, ago, type MapPoint } from '../ui'
import { t as tr } from '../i18n'

const STATUS_STYLE: Record<AlertStatus, string> = {
  OPEN: 'bg-[var(--bg-FDECE6)] text-[var(--fg-A3340B)]',
  INVESTIGATING: 'bg-[var(--bg-FDF3E1)] text-[var(--fg-93600F)]',
  ESCALATED: 'bg-[var(--bg-173B57)] text-white',
  RESOLVED: 'bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]',
}

export function AlertStatusPill({ s, forAdmin = false }: { s: AlertStatus; forAdmin?: boolean }) {
  // For administrators, escalated alerts show under Investigating with an explicit Inspector Report badge
  const display = forAdmin && s === 'ESCALATED' ? 'INVESTIGATING' : s
  return (
    <span className={`rounded-full px-2 py-[3px] text-[11px] font-bold uppercase tracking-[0.4px] ${STATUS_STYLE[display]}`}>
      {tr(display.toLowerCase())}
    </span>
  )
}

export default function Alerts({ path }: { path: string }) {
  const user = useStaff()
  const s = useStore((st) => st)
  const isAdmin = user?.role === 'ADMIN'
  const [filter, setFilter] = useState<'all' | 'OPEN' | 'INVESTIGATING' | 'ESCALATED' | 'RESOLVED'>('all')

  const alerts = useMemo(() => (user ? scope(s, user).alerts : []), [s, user])
  if (!user) return null

  const matchesFilter = (a: Alert, f: typeof filter) => {
    if (f === 'all') return true
    if (isAdmin && f === 'INVESTIGATING') return a.status === 'INVESTIGATING' || a.status === 'ESCALATED'
    return a.status === f
  }

  const shown = alerts.filter((a) => matchesFilter(a, filter)).sort((a, b) => b.risk - a.risk)
  const openCount = alerts.filter((a) => matchesFilter(a, 'OPEN')).length
  const investigatingCount = alerts.filter((a) => matchesFilter(a, 'INVESTIGATING')).length
  const escalatedCount = alerts.filter((a) => matchesFilter(a, 'ESCALATED')).length
  const resolvedCount = alerts.filter((a) => matchesFilter(a, 'RESOLVED')).length
  const highRiskCount = alerts.filter((a) => a.status !== 'RESOLVED' && a.risk >= 70).length

  const summaryCards: {
    key: typeof filter
    label: string
    value: number
    sub: string
    icon: React.ReactNode
    tone: string
  }[] = isAdmin
    ? [
        {
          key: 'all',
          label: tr('All'),
          value: alerts.length,
          sub: tr('{n} high risk (≥ 70)', { n: highRiskCount }),
          icon: <ShieldCheck size={17} />,
          tone: 'bg-[var(--bg-EAF1F2)] text-[var(--fg-173B57)]',
        },
        {
          key: 'OPEN',
          label: tr('Open'),
          value: openCount,
          sub: tr('Needs investigation'),
          icon: <ShieldAlert size={17} />,
          tone: 'bg-[var(--bg-FDECE6)] text-[var(--fg-A3340B)]',
        },
        {
          key: 'INVESTIGATING',
          label: tr('Investigating'),
          value: investigatingCount,
          sub: tr('Active field work'),
          icon: <Clock3 size={17} />,
          tone: 'bg-[var(--bg-FDF3E1)] text-[var(--fg-93600F)]',
        },
        {
          key: 'RESOLVED',
          label: tr('Resolved'),
          value: resolvedCount,
          sub: tr('Closed cases'),
          icon: <CheckCircle2 size={17} />,
          tone: 'bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]',
        },
      ]
    : [
        {
          key: 'all',
          label: tr('All'),
          value: alerts.length,
          sub: tr('{n} high risk (≥ 70)', { n: highRiskCount }),
          icon: <ShieldCheck size={17} />,
          tone: 'bg-[var(--bg-EAF1F2)] text-[var(--fg-173B57)]',
        },
        {
          key: 'OPEN',
          label: tr('Open'),
          value: openCount,
          sub: tr('Needs investigation'),
          icon: <ShieldAlert size={17} />,
          tone: 'bg-[var(--bg-FDECE6)] text-[var(--fg-A3340B)]',
        },
        {
          key: 'INVESTIGATING',
          label: tr('Investigating'),
          value: investigatingCount,
          sub: tr('Active field work'),
          icon: <Clock3 size={17} />,
          tone: 'bg-[var(--bg-FDF3E1)] text-[var(--fg-93600F)]',
        },
        {
          key: 'ESCALATED',
          label: tr('Escalated'),
          value: escalatedCount,
          sub: tr('Awaiting admin decision'),
          icon: <ShieldAlert size={17} />,
          tone: 'bg-[var(--bg-EAF1F2)] text-[var(--fg-173B57)]',
        },
        {
          key: 'RESOLVED',
          label: tr('Resolved'),
          value: resolvedCount,
          sub: tr('Closed cases'),
          icon: <CheckCircle2 size={17} />,
          tone: 'bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]',
        },
      ]

  const points: MapPoint[] = []
  const lines: [number, number][][] = []
  for (const a of shown) {
    const scans = s.scans.filter((x) => a.scanIds.includes(x.id) && x.lat != null).sort((x, y) => +new Date(x.at) - +new Date(y.at))
    scans.forEach((x) =>
      points.push({
        lat: x.lat!,
        lng: x.lng!,
        color: a.risk >= 80 ? '#C2410C' : '#E3A13B',
        radius: 7,
        label: `${a.type.replace('_', ' ')} · ${x.county}`,
      })
    )
    if (scans.length > 1) lines.push(scans.map((x) => [x.lat!, x.lng!]))
  }

  return (
    <StaffShell path={path} title={tr('Anomaly alerts')}>
      <div className={`mb-5 grid gap-3.5 ${isAdmin ? 'sm:grid-cols-2 xl:grid-cols-4' : 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5'}`}>
        {summaryCards.map((card) => {
          const isSelected = filter === card.key
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setFilter(card.key)}
              className={`group rounded-[14px] border bg-[var(--surface)] p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgba(11,37,69,0.35)] ${
                isSelected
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

      <div className="grid gap-5 xl:grid-cols-[1fr_1.15fr]">
        <Card className="flex flex-col" title={tr('Flagged scans and travel paths')}>
          <div className="flex-1 p-4">
            <MapView points={points} lines={lines} className="h-[520px]" fitTo={points.length ? 'points' : 'kenya'} />
          </div>
        </Card>

        <Card className="flex flex-col" title={tr('Ranked by risk score · {n}', { n: shown.length })}>
          {shown.length === 0 ? (
            <Empty>{tr('No alerts in this view.')}</Empty>
          ) : (
            <ul className="max-h-[540px] overflow-y-auto">
              {shown.map((a) => {
                const c = s.credentials.find((x) => x.id === a.credentialId)!
                const sub = subjectOf(s, c)
                const counties = a.involvedCounties && a.involvedCounties.length > 0 ? a.involvedCounties : [a.county]
                const { assignedNames, unassignedAssignable } = countyInspectorPlan(s, a, counties)
                const reportsList = a.inspectorReports && a.inspectorReports.length > 0 ? a.inspectorReports : a.inspectorReport ? [a.inspectorReport] : []
                const linkedCount = isAdmin ? alerts.filter((x) => x.credentialId === a.credentialId && x.status !== 'RESOLVED').length : 1
                const latestFinding = reportsList.some((r) => r.finding === 'ESCALATED') ? 'ESCALATED' : reportsList[0]?.finding
                return (
                  <li key={a.id} className="border-b border-[var(--bd-EDF2F1)] last:border-0">
                    <div className="flex items-center gap-3 px-5 py-3.5 hover:bg-[var(--bg-F7FAF9)]">
                      <a href={href(`/staff/alerts/${a.id}`)} className="flex min-w-0 flex-1 items-center gap-3">
                        <RiskBadge r={a.risk} />
                        {sub.kind === 'P' ? <Avatar src={sub.p.photo} name={sub.p.name} size={38} /> : null}
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-[14px] font-semibold">{sub.kind === 'P' ? sub.p.name : sub.f.name}</span>
                            <AlertStatusPill s={a.status} forAdmin={isAdmin} />
                            {latestFinding && a.status !== 'RESOLVED' && (
                              <span
                                className={`rounded-full px-2 py-[2px] text-[10.5px] font-bold ${latestFinding === 'ESCALATED'
                                    ? 'bg-[var(--bg-FDECE6)] text-[var(--fg-C2410C)]'
                                    : 'bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]'
                                  }`}
                              >
                                {reportsList.length > 1
                                  ? tr('{n} county reports', { n: reportsList.length })
                                  : latestFinding === 'ESCALATED'
                                    ? tr('Inspector report: Alarming')
                                    : tr('Inspector report: Erroneous')}
                              </span>
                            )}
                            {isAdmin && linkedCount > 1 && (
                              <span className="rounded-full bg-[var(--bg-EAF1F2)] px-2 py-[2px] text-[10.5px] font-bold text-[var(--fg-173B57)]">
                                {tr('{n} linked alerts', { n: linkedCount })}
                              </span>
                            )}
                          </span>
                          <span className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-[var(--fg-7C909B)]">
                            <AlertTypeTag t={a.type} />
                            <span>
                              {counties.join(' · ')} · {ago(a.createdAt)}
                            </span>
                            <span>
                              ·{' '}
                              {assignedNames.length > 0
                                ? `${assignedNames.length > 1 ? tr('Inspectors:') : tr('Inspector:')} ${assignedNames.join(', ')}`
                                : tr('Not yet started by county inspector')}
                            </span>
                          </span>
                          <span className="mt-1 block truncate text-[12.5px] text-[var(--fg-5D7380)]">{tr(a.detail)}</span>
                        </span>
                        <ChevronRight size={18} className="shrink-0 text-[var(--fg-98AAB3)]" />
                      </a>

                      {/* Administrator can assign county inspector(s) */}
                      {isAdmin && a.status !== 'RESOLVED' && unassignedAssignable.length > 0 && (
                        <button
                          type="button"
                          onClick={() => assignAlertToCountyInspector(a.id, user.name)}
                          className="shrink-0 inline-flex items-center gap-1 rounded-[8px] border border-[var(--bd-CBD8DC)] bg-[var(--surface)] px-2.5 py-1.5 text-[11.5px] font-semibold text-[var(--fg-173B57)] hover:bg-[var(--bg-E3F5F2)]"
                          title={unassignedAssignable.map((e) => `${e.inspector!.name} (${e.county})`).join(', ')}
                        >
                          <UserPlus size={13} />
                          {unassignedAssignable.length > 1 ? tr('Assign inspectors') : tr('Assign inspector')}
                        </button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>
    </StaffShell>
  )
}
