import { Fragment, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  MapPin,
  MapPinOff,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  X,
} from 'lucide-react'
import { StaffShell, useStaff } from './StaffShell'
import { scope } from './scope'
import { subjectOf, useStore, type Alert, type ScanResult } from '../store'
import { href } from '../router'
import { COUNTIES } from '../lib/geo'
import {
  Avatar,
  Btn,
  Card,
  CatTag,
  Empty,
  FacilityThumb,
  RESULT_LABEL,
  RiskBadge,
  StatusChip,
  ago,
  fmtTime,
  inputCls,
  resultChip,
} from '../ui'
import { t as tr } from '../i18n'

type OutcomeGroup = 'ALL' | 'VALID' | 'FLAGGED' | 'WARNING' | 'INVALID'
type ChannelFilter = 'ALL' | 'QR' | 'MANUAL'

const PAGE_SIZE = 20

function outcomeGroupOf(r: ScanResult): 'VALID' | 'WARNING' | 'INVALID' {
  if (r === 'VALID') return 'VALID'
  if (r === 'INVALID_SIGNATURE' || r === 'NOT_FOUND') return 'INVALID'
  return 'WARNING'
}

function alertTypeMeta(type: Alert['type']): { label: string; icon: React.ReactNode } {
  if (type === 'LOCATION_MISMATCH') {
    return { label: 'Location mismatch', icon: <MapPinOff size={11} className="shrink-0" /> }
  }
  if (type === 'IMPOSSIBLE_TRAVEL') {
    return { label: 'Impossible travel', icon: <ShieldAlert size={11} className="shrink-0" /> }
  }
  return { label: 'High frequency', icon: <Activity size={11} className="shrink-0" /> }
}

function csvCell(v: string | number | null | undefined): string {
  const s = v == null ? '' : String(v)
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export default function Scans({ path }: { path: string }) {
  const user = useStaff()
  const s = useStore((st) => st)

  const [q, setQ] = useState('')
  const [group, setGroup] = useState<OutcomeGroup>('ALL')
  const [channel, setChannel] = useState<ChannelFilter>('ALL')
  const [county, setCounty] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [page, setPage] = useState(1)

  const scopedData = useMemo(() => (user ? scope(s, user) : null), [s, user])
  const scopedScans = useMemo(() => (scopedData ? scopedData.scans.slice().reverse() : []), [scopedData])
  const credMap = useMemo(() => new Map(s.credentials.map((c) => [c.id, c])), [s.credentials])

  const scanAlertsMap = useMemo(() => {
    const rawMap = new Map<string, Alert[]>()
    if (!scopedData) return rawMap
    for (const a of scopedData.alerts) {
      for (const sid of a.scanIds) {
        const list = rawMap.get(sid)
        if (list) list.push(a)
        else rawMap.set(sid, [a])
      }
    }
    const deduped = new Map<string, Alert[]>()
    for (const [sid, list] of rawMap.entries()) {
      const sorted = list.slice().sort((a, b) => {
        const aOpen = a.status === 'RESOLVED' ? 1 : 0
        const bOpen = b.status === 'RESOLVED' ? 1 : 0
        if (aOpen !== bOpen) return aOpen - bOpen
        return b.risk - a.risk
      })
      const seenTypes = new Set<Alert['type']>()
      const unique: Alert[] = []
      for (const item of sorted) {
        if (!seenTypes.has(item.type)) {
          seenTypes.add(item.type)
          unique.push(item)
        }
      }
      deduped.set(sid, unique)
    }
    return deduped
  }, [scopedData])

  const enriched = useMemo(() => {
    return scopedScans.map((scan) => {
      const cred = scan.credentialId ? credMap.get(scan.credentialId) : undefined
      const sub = cred ? subjectOf(s, cred) : null
      const subject = sub ? (sub.kind === 'P' ? sub.p : sub.f) : undefined
      const subjectKind = sub?.kind ?? null
      const subjectCode = sub ? (sub.kind === 'P' ? sub.p?.regNo : sub.f?.code) : undefined
      const linkedAlerts = scanAlertsMap.get(scan.id) ?? []
      const isFlagged = linkedAlerts.length > 0
      const hasActiveFlag = linkedAlerts.some((a) => a.status !== 'RESOLVED')
      const maxRisk = linkedAlerts.reduce((m, a) => Math.max(m, a.risk), 0)
      const hasLocationMismatch = linkedAlerts.some((a) => a.type === 'LOCATION_MISMATCH')
      const registeredCounty =
        sub?.kind === 'P' && sub.p?.counties?.length
          ? sub.p.counties.join(', ')
          : subject?.county ?? ''
      return {
        scan,
        cred,
        subjectKind,
        subject,
        subjectCode,
        linkedAlerts,
        isFlagged,
        hasActiveFlag,
        maxRisk,
        hasLocationMismatch,
        registeredCounty,
      }
    })
  }, [scopedScans, credMap, s, scanAlertsMap])

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    const effectiveCounty = user?.role === 'INSPECTOR' ? '' : county
    return enriched.filter(({ scan, subject, subjectCode, linkedAlerts, isFlagged }) => {
      if (group === 'FLAGGED') {
        if (!isFlagged) return false
      } else if (group !== 'ALL' && outcomeGroupOf(scan.result) !== group) {
        return false
      }
      if (channel !== 'ALL' && scan.channel !== channel) return false
      if (effectiveCounty && scan.county !== effectiveCounty) return false
      if (!term) return true
      const alertTerms = linkedAlerts.map((a) => `${alertTypeMeta(a.type).label} ${a.detail}`).join(' ')
      const hay = [
        subject?.name ?? '',
        subjectCode ?? '',
        subject?.category ?? '',
        subject?.county ?? '',
        scan.county ?? '',
        RESULT_LABEL[scan.result],
        scan.result,
        scan.deviceHash,
        scan.id,
        alertTerms,
      ]
        .join(' ')
        .toLowerCase()
      return hay.includes(term)
    })
  }, [enriched, q, group, channel, county, user?.role])

  useEffect(() => {
    setPage(1)
  }, [q, group, channel, county])

  if (!user) return <StaffShell path={path} title={tr('Verification log')}><span /></StaffShell>

  const totalCount = scopedScans.length
  const qrCount = scopedScans.filter((x) => x.channel === 'QR').length
  const manualCount = totalCount - qrCount
  const validCount = scopedScans.filter((x) => outcomeGroupOf(x.result) === 'VALID').length
  const flaggedCount = enriched.filter((x) => x.isFlagged).length
  const flaggedValidCount = enriched.filter((x) => x.scan.result === 'VALID' && x.isFlagged).length
  const cleanValidCount = validCount - flaggedValidCount
  const warningCount = scopedScans.filter((x) => outcomeGroupOf(x.result) === 'WARNING').length
  const invalidCount = scopedScans.filter((x) => outcomeGroupOf(x.result) === 'INVALID').length
  const passPct = totalCount > 0 ? Math.round((validCount / totalCount) * 100) : 0

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const startIdx = (safePage - 1) * PAGE_SIZE
  const visibleRows = filtered.slice(startIdx, startIdx + PAGE_SIZE)
  const hasFilters = Boolean(q.trim() || group !== 'ALL' || channel !== 'ALL' || county)

  function exportCsv() {
    const rows = [
      [
        'Time',
        'Result',
        'Anomaly Flags',
        'Subject',
        'Category',
        'Channel',
        'County',
        'Latitude',
        'Longitude',
        'Latency (ms)',
        'Device Hash',
      ]
        .map(csvCell)
        .join(','),
      ...filtered.map(({ scan, subject, linkedAlerts }) =>
        [
          scan.at,
          RESULT_LABEL[scan.result],
          linkedAlerts.map((a) => alertTypeMeta(a.type).label).join('; '),
          subject?.name ?? (scan.result === 'NOT_FOUND' ? 'Unknown credential' : 'Forged / unreadable'),
          subject?.category ?? '',
          scan.channel === 'QR' ? 'QR scan' : 'Search',
          scan.county ?? '',
          scan.lat != null ? scan.lat.toFixed(3) : '',
          scan.lng != null ? scan.lng.toFixed(3) : '',
          scan.responseMs ?? '',
          scan.deviceHash,
        ]
          .map(csvCell)
          .join(',')
      ),
    ]
    const blob = new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `afyahakiki-verification-log-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  const kpiCards: {
    key: OutcomeGroup
    label: string
    value: number
    sub: string
    icon: React.ReactNode
    tone: string
    borderAccent?: string
  }[] = [
    {
      key: 'ALL',
      label: tr('Total attempts'),
      value: totalCount,
      sub: `${qrCount} QR · ${manualCount} ${tr('Search')}`,
      icon: <Activity size={17} />,
      tone: 'bg-[var(--bg-EAF1F2)] text-[var(--fg-173B57)]',
    },
    {
      key: 'VALID',
      label: tr('Verified'),
      value: validCount,
      sub:
        flaggedValidCount > 0
          ? `${cleanValidCount} ${tr('clean')} · ${flaggedValidCount} ${tr('flagged')}`
          : tr('{n}% verified', { n: passPct }),
      icon: <ShieldCheck size={17} />,
      tone: 'bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]',
    },
    {
      key: 'FLAGGED',
      label: tr('Flagged'),
      value: flaggedCount,
      sub: tr('Location, travel or frequency'),
      icon: <ShieldAlert size={17} />,
      tone: 'bg-[var(--bg-FDF3E1)] text-[var(--fg-93600F)]',
      borderAccent: flaggedCount > 0 ? 'border-[var(--bd-F3DDB3)] hover:border-[var(--fg-93600F)]' : undefined,
    },
    {
      key: 'WARNING',
      label: tr('Warning'),
      value: warningCount,
      sub: tr('Suspended, revoked or expired'),
      icon: <AlertTriangle size={17} />,
      tone: 'bg-[var(--bg-FDF3E1)] text-[var(--fg-93600F)]',
    },
    {
      key: 'INVALID',
      label: tr('Not verified'),
      value: invalidCount,
      sub: tr('Forged, altered or unknown'),
      icon: <ShieldX size={17} />,
      tone: 'bg-[var(--bg-FDECE6)] text-[var(--fg-C2410C)]',
      borderAccent: invalidCount > 0 ? 'border-[var(--bd-F6CDBF)] hover:border-[var(--fg-C2410C)]' : undefined,
    },
  ]

  return (
    <StaffShell
      path={path}
      title={tr('Verification log')}
      actions={
        <Btn kind="secondary" className="px-3 py-1.5 text-xs" onClick={exportCsv}>
          <Download size={14} />
          {tr('Export CSV')}
        </Btn>
      }
    >
      {/* Interactive Outcome KPIs */}
      <div className="mb-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {kpiCards.map((c) => {
          const selected = group === c.key
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => setGroup(c.key)}
              className={`group rounded-[14px] border bg-[var(--surface)] p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgba(11,37,69,0.35)] ${
                selected
                  ? 'border-[var(--bd-159F98)] ring-2 ring-[var(--bd-159F98)]'
                  : c.borderAccent ?? 'border-[var(--bd-E1E8E6)] hover:border-[var(--bd-CBD8DC)]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-semibold text-[var(--fg-5D7380)]">{c.label}</span>
                <span className={`grid h-8 w-8 place-items-center rounded-[8px] ${c.tone}`}>{c.icon}</span>
              </div>
              <div className="mt-2 font-[Lexend] text-[28px] font-extrabold tracking-[-1px] tabular-nums">{c.value}</div>
              <div className="text-[12px] text-[var(--fg-7C909B)]">{c.sub}</div>
            </button>
          )
        })}
      </div>

      {/* Main Table Card with integrated single-row filter bar */}
      <Card
        title={tr('{n} verification attempts', { n: filtered.length })}
        action={
          <div className="flex items-center gap-3">
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setQ('')
                  setGroup('ALL')
                  setChannel('ALL')
                  setCounty('')
                }}
                className="inline-flex items-center gap-1 rounded-[7px] px-2 py-1 text-[12px] font-semibold text-[var(--fg-159F98)] hover:bg-[var(--bg-EAF1F2)]"
              >
                <X size={13} />
                {tr('Clear')}
              </button>
            )}
            {filtered.length > 0 && (
              <span className="text-[12px] font-medium text-[var(--fg-7C909B)] tabular-nums">
                {startIdx + 1}–{Math.min(startIdx + PAGE_SIZE, filtered.length)} / {filtered.length}
              </span>
            )}
          </div>
        }
      >
        <div
          className={`grid gap-2.5 border-b border-[var(--bd-EDF2F1)] p-3.5 ${
            user.role === 'ADMIN' ? 'md:grid-cols-[1fr_auto_185px]' : 'md:grid-cols-[1fr_auto]'
          }`}
        >
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--fg-98AAB3)]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={tr('Search subject, code, county or alert...')}
              className={inputCls + ' py-2 pl-9 text-[13px]'}
            />
          </div>

          <div className="inline-flex items-center gap-1 self-start rounded-[10px] bg-[var(--bg-EAF1F2)] p-1 text-[12px] font-semibold">
            {(
              [
                ['ALL', 'All'],
                ['QR', 'QR scan'],
                ['MANUAL', 'Search'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setChannel(id)}
                className={`whitespace-nowrap rounded-[7px] px-2.5 py-1 transition-colors ${
                  channel === id
                    ? 'bg-[var(--surface)] text-[var(--fg-173B57)] shadow-xs'
                    : 'text-[var(--fg-5D7380)] hover:text-[var(--fg-173B57)]'
                }`}
              >
                {tr(label)}
              </button>
            ))}
          </div>

          {user.role === 'ADMIN' && (
            <select
              value={county}
              onChange={(e) => setCounty(e.target.value)}
              className={inputCls + ' py-2 text-[13px]'}
              aria-label={tr('County')}
            >
              <option value="">{tr('All 47 counties')}</option>
              {COUNTIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
        </div>
        {filtered.length === 0 ? (
          <Empty>{tr('No verification attempts match the selected filters.')}</Empty>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[840px] text-left text-[13px]">
                <thead className="border-b border-[var(--bd-EDF2F1)] bg-[var(--bg-F7FAF9)] text-[11px] font-bold uppercase tracking-[0.6px] text-[var(--fg-5D7380)]">
                  <tr>
                    <th className="px-5 py-3">{tr('Time')}</th>
                    <th className="px-3 py-3">{tr('Outcome')}</th>
                    <th className="px-3 py-3">{tr('Subject')}</th>
                    <th className="px-3 py-3">{tr('Channel')}</th>
                    <th className="px-3 py-3">{tr('Location')}</th>
                    <th className="px-3 py-3">{tr('Latency & Device')}</th>
                    <th className="w-10 px-4 py-3" aria-label={tr('Details')} />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--bd-EDF2F1)]">
                  {visibleRows.map(
                    ({
                      scan,
                      cred,
                      subjectKind,
                      subject,
                      subjectCode,
                      linkedAlerts,
                      hasActiveFlag,
                      maxRisk,
                      hasLocationMismatch,
                      registeredCounty,
                    }) => {
                      const expanded = expandedId === scan.id
                      const profileUrl =
                        subject && subjectKind
                          ? subjectKind === 'P'
                            ? `/staff/practitioners/${subject.id}`
                            : `/staff/facilities/${subject.id}`
                          : null
                      const rowHighlight = hasActiveFlag
                        ? maxRisk >= 70
                          ? 'border-l-[3px] border-l-[#C2410C]'
                          : 'border-l-[3px] border-l-[#E3A13B]'
                        : ''
                      return (
                        <Fragment key={scan.id}>
                          <tr
                            onClick={() => setExpandedId(expanded ? null : scan.id)}
                            className={`cursor-pointer transition-colors hover:bg-[var(--bg-F7FAF9)] ${expanded ? 'bg-[var(--bg-F7FAF9)]' : ''} ${rowHighlight}`}
                          >
                            <td className="whitespace-nowrap px-5 py-3 align-top">
                              <div className="font-semibold text-[var(--fg-173B57)]">{fmtTime(scan.at)}</div>
                              <div className="mt-0.5 text-[11.5px] text-[var(--fg-7C909B)]">{ago(scan.at)}</div>
                            </td>
                            <td className="px-3 py-3 align-top">
                              <StatusChip s={resultChip(scan.result)} />
                              {scan.result !== 'VALID' && (
                                <div className="mt-1 text-[11px] font-semibold text-[var(--fg-7C909B)]">
                                  {RESULT_LABEL[scan.result]}
                                </div>
                              )}
                              {linkedAlerts.length > 0 && (
                                <div className="mt-1.5 flex flex-wrap gap-1">
                                  {linkedAlerts.map((a) => {
                                    const meta = alertTypeMeta(a.type)
                                    const pillCls =
                                      a.status === 'RESOLVED'
                                        ? 'bg-[var(--bg-EAF1F2)] text-[var(--fg-5D7380)] ring-1 ring-inset ring-[var(--bd-CBD8DC)]'
                                        : a.risk >= 70
                                          ? 'bg-[var(--bg-FDECE6)] text-[var(--fg-A3340B)] ring-1 ring-inset ring-[var(--bd-F6CDBF)]'
                                          : 'bg-[var(--bg-FDF3E1)] text-[var(--fg-93600F)] ring-1 ring-inset ring-[var(--bd-F3DDB3)]'
                                    return (
                                      <a
                                        key={a.id}
                                        href={href(`/staff/alerts/${a.id}`)}
                                        onClick={(e) => e.stopPropagation()}
                                        title={a.detail}
                                        className={`inline-flex items-center gap-1 rounded-full px-2 py-[2px] text-[10.5px] font-bold transition-opacity hover:opacity-85 ${pillCls}`}
                                      >
                                        {meta.icon}
                                        <span>{tr(meta.label)}</span>
                                        {a.status === 'RESOLVED' && (
                                          <span className="opacity-75">({tr('resolved')})</span>
                                        )}
                                      </a>
                                    )
                                  })}
                                </div>
                              )}
                            </td>
                            <td className="max-w-[270px] px-3 py-3 align-top">
                              {subject ? (
                                <div className="flex items-start gap-2.5">
                                  {subjectKind === 'P' ? (
                                    <Avatar src={subject.photo} name={subject.name} size={32} />
                                  ) : (
                                    <FacilityThumb src={subject.photo} name={subject.name} size={32} rounded="rounded-[8px]" />
                                  )}
                                  <div className="min-w-0 flex-1">
                                    {profileUrl ? (
                                      <a
                                        href={href(profileUrl)}
                                        onClick={(e) => e.stopPropagation()}
                                        className="block truncate font-semibold text-[var(--fg-173B57)] hover:text-[var(--fg-159F98)] hover:underline"
                                      >
                                        {subject.name}
                                      </a>
                                    ) : (
                                      <div className="truncate font-semibold text-[var(--fg-173B57)]">{subject.name}</div>
                                    )}
                                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                                      <CatTag t={subject.category} />
                                      {subjectCode && (
                                        <span className="font-mono text-[11px] text-[var(--fg-7C909B)]">{subjectCode}</span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-center gap-2 text-[var(--fg-A3340B)]">
                                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[8px] bg-[var(--bg-FDECE6)]">
                                    <ShieldX size={14} />
                                  </span>
                                  <span className="font-medium">
                                    {scan.result === 'NOT_FOUND' ? tr('Unknown credential') : tr('Forged / unreadable')}
                                  </span>
                                </div>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 align-top">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-[7px] px-2 py-1 text-[11.5px] font-semibold ${
                                  scan.channel === 'QR'
                                    ? 'bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]'
                                    : 'bg-[var(--bg-EAF1F2)] text-[var(--fg-3D5563)]'
                                }`}
                              >
                                {scan.channel === 'QR' ? <QrCode size={12} /> : <Search size={12} />}
                                {scan.channel === 'QR' ? tr('QR scan') : tr('Search')}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 align-top">
                              <div className="font-medium text-[var(--fg-173B57)]">{scan.county ?? '—'}</div>
                              <div className="mt-0.5 inline-flex items-center gap-1 font-mono text-[11.5px] text-[var(--fg-7C909B)]">
                                <MapPin size={11} className="shrink-0" />
                                {scan.lat != null ? `${scan.lat.toFixed(3)}, ${scan.lng!.toFixed(3)}` : tr('Not shared')}
                              </div>
                              {hasLocationMismatch && registeredCounty && (
                                <div className="mt-0.5 text-[11px] font-semibold text-[var(--fg-93600F)]">
                                  {tr('Registered: {county}', { county: registeredCounty })}
                                </div>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 align-top">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {typeof scan.responseMs === 'number' && Number.isFinite(scan.responseMs) && (
                                  <span className="rounded-[6px] bg-[var(--bg-E3F5F2)] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[var(--fg-0E6F69)] tabular-nums">
                                    {Math.round(scan.responseMs)} ms
                                  </span>
                                )}
                                <span className="rounded-[6px] bg-[var(--bg-EAF1F2)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--fg-5D7380)]">
                                  {scan.deviceHash.slice(0, 8)}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right align-top">
                              <button
                                type="button"
                                aria-expanded={expanded}
                                aria-label={tr('Toggle row details')}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setExpandedId(expanded ? null : scan.id)
                                }}
                                className="inline-grid h-7 w-7 place-items-center rounded-[7px] text-[var(--fg-7C909B)] hover:bg-[var(--bg-EAF1F2)] hover:text-[var(--fg-173B57)]"
                              >
                                <ChevronDown size={15} className={`transition-transform ${expanded ? 'rotate-180' : ''}`} />
                              </button>
                            </td>
                          </tr>
                          {expanded && (
                            <tr className="bg-[var(--bg-F7FAF9)]">
                              <td colSpan={7} className="px-5 pb-4 pt-1">
                                <div className="space-y-3 rounded-[11px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-4 text-[12px]">
                                  <div className="grid gap-3 sm:grid-cols-3">
                                    <div>
                                      <div className="text-[10.5px] font-bold uppercase tracking-[0.5px] text-[var(--fg-7C909B)]">
                                        {tr('Scan ID & Timestamp')}
                                      </div>
                                      <div className="mt-1 font-mono text-[var(--fg-173B57)]">{scan.id}</div>
                                      <div className="mt-0.5 font-mono text-[11px] text-[var(--fg-7C909B)]">{scan.at}</div>
                                    </div>
                                    <div>
                                      <div className="text-[10.5px] font-bold uppercase tracking-[0.5px] text-[var(--fg-7C909B)]">
                                        {tr('Credential & Status')}
                                      </div>
                                      <div className="mt-1 font-mono text-[var(--fg-173B57)]">
                                        {cred?.id ?? scan.credentialId ?? '—'}
                                      </div>
                                      <div className="mt-0.5 text-[var(--fg-5D7380)]">
                                        {scan.reason ? tr(scan.reason) : RESULT_LABEL[scan.result]}
                                      </div>
                                    </div>
                                    <div>
                                      <div className="text-[10.5px] font-bold uppercase tracking-[0.5px] text-[var(--fg-7C909B)]">
                                        {tr('Privacy Location & Device')}
                                      </div>
                                      <div className="mt-1 text-[var(--fg-173B57)]">
                                        {scan.lat != null
                                          ? `${scan.lat.toFixed(3)}, ${scan.lng!.toFixed(3)} (~110 m)`
                                          : tr('Location consent not granted')}
                                      </div>
                                      <div className="mt-0.5 font-mono text-[11px] text-[var(--fg-7C909B)]">
                                        {tr('Session hash')}: {scan.deviceHash.slice(0, 16)}
                                      </div>
                                    </div>
                                  </div>

                                  {linkedAlerts.length > 0 ? (
                                    <div className="border-t border-[var(--bd-EDF2F1)] pt-3">
                                      <div className="mb-2 text-[10.5px] font-bold uppercase tracking-[0.5px] text-[var(--fg-A3340B)]">
                                        {tr('Triggered anomaly warnings')} ({linkedAlerts.length})
                                      </div>
                                      <div className="grid gap-2">
                                        {linkedAlerts.map((a) => {
                                          const meta = alertTypeMeta(a.type)
                                          return (
                                            <div
                                              key={a.id}
                                              className="flex flex-wrap items-center justify-between gap-3 rounded-[9px] border border-[var(--bd-F3DDB3)] bg-[var(--bg-FDF3E1)]/50 px-3 py-2"
                                            >
                                              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                                <RiskBadge r={a.risk} />
                                                <div className="min-w-0 flex-1">
                                                  <div className="flex flex-wrap items-center gap-2">
                                                    <span className="inline-flex items-center gap-1 font-bold text-[var(--fg-173B57)]">
                                                      {meta.icon}
                                                      {tr(meta.label)}
                                                    </span>
                                                    <span className="rounded-full bg-[var(--surface)] px-2 py-[1px] text-[10.5px] font-bold uppercase text-[var(--fg-5D7380)]">
                                                      {tr(a.status.toLowerCase())}
                                                    </span>
                                                  </div>
                                                  <div className="mt-0.5 text-[11.5px] text-[var(--fg-3D5563)]">
                                                    {tr(a.detail)}
                                                  </div>
                                                </div>
                                              </div>
                                              <a
                                                href={href(`/staff/alerts/${a.id}`)}
                                                className="inline-flex shrink-0 items-center gap-1 rounded-[7px] bg-[var(--bg-173B57)] px-2.5 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[var(--bg-0F2C43)]"
                                              >
                                                {tr('Investigate')}
                                                <ExternalLink size={11} />
                                              </a>
                                            </div>
                                          )
                                        })}
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="border-t border-[var(--bd-EDF2F1)] pt-2.5 text-[11.5px] text-[var(--fg-7C909B)]">
                                      {tr('No anomaly alerts triggered — within registered parameters.')}
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      )
                    }
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--bd-EDF2F1)] px-5 py-3 text-[12.5px] text-[var(--fg-5D7380)]">
                <span>
                  {tr('Page {p} of {n}', { p: safePage, n: totalPages })}
                </span>
                <div className="flex items-center gap-2">
                  <Btn
                    kind="secondary"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-2.5 py-1 text-xs"
                  >
                    <ChevronLeft size={14} />
                    {tr('Previous')}
                  </Btn>
                  <Btn
                    kind="secondary"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-2.5 py-1 text-xs"
                  >
                    {tr('Next')}
                    <ChevronRight size={14} />
                  </Btn>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </StaffShell>
  )
}
