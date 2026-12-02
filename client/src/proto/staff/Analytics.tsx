import { useMemo, useState } from 'react'
import { Download, Flag, Gauge, Printer, ShieldAlert, ShieldCheck } from 'lucide-react'
import { StaffShell, useStaff } from './StaffShell'
import { scope } from './scope'
import { VerificationChartCard, type DailyPoint } from './VerificationChart'
import { useStore, type ScanResult } from '../store'
import { COUNTIES } from '../lib/geo'
import { Btn, Card, Empty, RESULT_LABEL, inputCls } from '../ui'
import { locale, t as tr } from '../i18n'

type Period = '7d' | '30d' | '90d' | 'all'

const PERIOD_DAYS: Record<Period, number | null> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
  all: null,
}

const OUTCOMES: { key: ScanResult; tone: string; bar: string }[] = [
  { key: 'VALID', tone: 'text-[var(--fg-0E6F69)]', bar: 'bg-[var(--bg-159F98)]' },
  { key: 'SUSPENDED', tone: 'text-[var(--fg-93600F)]', bar: 'bg-[var(--bg-E3A13B)]' },
  { key: 'REVOKED', tone: 'text-[var(--fg-A3340B)]', bar: 'bg-[var(--bg-C2410C)]' },
  { key: 'EXPIRED', tone: 'text-[var(--fg-93600F)]', bar: 'bg-[var(--bg-E3A13B)]' },
  { key: 'INVALID_SIGNATURE', tone: 'text-[var(--fg-A3340B)]', bar: 'bg-[var(--bg-C2410C)]' },
  { key: 'NOT_FOUND', tone: 'text-[var(--fg-5D7380)]', bar: 'bg-[var(--fg-7C909B)]' },
]

function csvCell(v: string | number | null | undefined): string {
  const s = v == null ? '' : String(v)
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function calcLatencyStats(values: Array<number | null | undefined>) {
  const valid = values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v)).sort((a, b) => a - b)
  if (valid.length === 0) return { count: 0, meanMs: null as number | null, p95Ms: null as number | null }
  const meanMs = Math.round(valid.reduce((sum, n) => sum + n, 0) / valid.length)
  const idx = Math.min(valid.length - 1, Math.max(0, Math.ceil(valid.length * 0.95) - 1))
  return { count: valid.length, meanMs, p95Ms: Math.round(valid[idx]) }
}

export default function Analytics({ path }: { path: string }) {
  const user = useStaff()
  const s = useStore((st) => st)
  const scoped = useMemo(() => (user ? scope(s, user) : null), [s, user])
  const [period, setPeriod] = useState<Period>('30d')
  const [county, setCounty] = useState('')

  const effectiveCounty = user?.role === 'INSPECTOR' ? user.county || '' : county

  const analytics = useMemo(() => {
    if (!scoped) return null
    const days = PERIOD_DAYS[period]
    const cutoff = days === null ? 0 : Date.now() - days * 86400000
    const inPeriod = (iso: string) => (cutoff === 0 ? true : +new Date(iso) >= cutoff)
    const matchCounty = (c?: string | null) => (!effectiveCounty ? true : c === effectiveCounty)
    const matchCaseCounty = (c?: string | null, involved?: string[]) =>
      !effectiveCounty ? true : c === effectiveCounty || Boolean(involved?.includes(effectiveCounty))

    const scans = scoped.scans.filter((x) => inPeriod(x.at) && matchCounty(x.county))
    const alerts = scoped.alerts.filter((a) => inPeriod(a.createdAt) && matchCaseCounty(a.county, a.involvedCounties))
    const reports = scoped.reports.filter((r) => inPeriod(r.at) && matchCaseCounty(r.county, r.involvedCounties))

    const total = scans.length
    const valid = scans.filter((x) => x.result === 'VALID').length
    const invalid = scans.filter((x) => x.result === 'INVALID_SIGNATURE' || x.result === 'NOT_FOUND').length
    const warning = total - valid - invalid
    const qrCount = scans.filter((x) => x.channel === 'QR').length
    const manualCount = scans.filter((x) => x.channel === 'MANUAL').length
    const openAlerts = alerts.filter((a) => a.status !== 'RESOLVED').length
    const escalatedAlerts = alerts.filter((a) => a.status === 'ESCALATED').length
    const latency = calcLatencyStats(scans.map((x) => x.responseMs))

    const outcomeCounts = Object.fromEntries(
      OUTCOMES.map((o) => [o.key, scans.filter((x) => x.result === o.key).length])
    ) as Record<ScanResult, number>

    const alertByType = {
      IMPOSSIBLE_TRAVEL: alerts.filter((a) => a.type === 'IMPOSSIBLE_TRAVEL').length,
      LOCATION_MISMATCH: alerts.filter((a) => a.type === 'LOCATION_MISMATCH').length,
      HIGH_FREQUENCY: alerts.filter((a) => a.type === 'HIGH_FREQUENCY').length,
    }

    const reportByStatus = {
      NEW: reports.filter((r) => r.status === 'NEW').length,
      UNDER_REVIEW: reports.filter((r) => r.status === 'UNDER_REVIEW').length,
      ESCALATED: reports.filter((r) => r.status === 'ESCALATED').length,
      ACTIONED: reports.filter((r) => r.status === 'ACTIONED').length,
      DISMISSED: reports.filter((r) => r.status === 'DISMISSED').length,
    }

    const countyNames = new Set<string>()
    for (const x of scans) countyNames.add(x.county || 'Unspecified')
    for (const a of alerts) countyNames.add(a.county || 'Unspecified')
    for (const r of reports) countyNames.add(r.county || 'Unspecified')

    const countyRows = [...countyNames]
      .map((name) => {
        const matchRow = (c?: string | null) => (c || 'Unspecified') === name
        const cScans = scans.filter((x) => matchRow(x.county))
        const cAlerts = alerts.filter((a) => matchRow(a.county))
        const cReports = reports.filter((r) => matchRow(r.county))
        const cValid = cScans.filter((x) => x.result === 'VALID').length
        const cInvalid = cScans.filter((x) => x.result === 'INVALID_SIGNATURE' || x.result === 'NOT_FOUND').length
        const cWarn = cScans.length - cValid - cInvalid
        const cLat = calcLatencyStats(cScans.map((x) => x.responseMs))
        return {
          county: name,
          verifications: cScans.length,
          valid: cValid,
          warnings: cWarn,
          notVerified: cInvalid,
          alerts: cAlerts.length,
          reports: cReports.length,
          meanMs: cLat.meanMs,
        }
      })
      .sort((a, b) => b.verifications + b.alerts - (a.verifications + a.alerts) || a.county.localeCompare(b.county))

    const endDay = new Date()
    endDay.setHours(0, 0, 0, 0)
    const endTs = endDay.getTime() + 86400000 - 1
    let startDay = new Date(endDay)
    let bucketCount = 7
    let bucketDays = 1
    if (period === '30d') {
      startDay.setDate(startDay.getDate() - 29)
      bucketCount = 10
      bucketDays = 3
    } else if (period === '90d') {
      startDay.setDate(startDay.getDate() - 83)
      bucketCount = 12
      bucketDays = 7
    } else if (period === 'all') {
      const earliestTs = scans.length > 0 ? Math.min(...scans.map((x) => +new Date(x.at))) : endDay.getTime() - 6 * 86400000
      const earliestDay = new Date(earliestTs)
      earliestDay.setHours(0, 0, 0, 0)
      const totalSpanDays = Math.max(7, Math.ceil((endDay.getTime() - earliestDay.getTime()) / 86400000) + 1)
      bucketCount = Math.min(12, totalSpanDays)
      bucketDays = Math.max(1, Math.ceil(totalSpanDays / bucketCount))
      startDay = new Date(endDay)
      startDay.setDate(startDay.getDate() - (bucketCount * bucketDays - 1))
    } else {
      startDay.setDate(startDay.getDate() - 6)
    }

    const trendSeries: DailyPoint[] = Array.from({ length: bucketCount }, (_, i) => {
      const bStart = new Date(startDay)
      bStart.setDate(bStart.getDate() + i * bucketDays)
      const bEnd = new Date(bStart)
      bEnd.setDate(bEnd.getDate() + bucketDays)
      const bEndTs = i === bucketCount - 1 ? endTs : bEnd.getTime() - 1
      const items = scans.filter((x) => {
        const ts = +new Date(x.at)
        return ts >= bStart.getTime() && ts <= bEndTs
      })
      const ok = items.filter((x) => x.result === 'VALID').length
      const inv = items.filter((x) => x.result === 'INVALID_SIGNATURE' || x.result === 'NOT_FOUND').length
      const warn = items.length - ok - inv
      const bEndInclusive = new Date(Math.min(endDay.getTime(), bEnd.getTime() - 86400000))
      const label =
        bucketDays === 1
          ? bStart.toLocaleDateString(locale(), { day: 'numeric', month: 'short' })
          : bStart.toLocaleDateString(locale(), { day: 'numeric', month: 'short' })
      const fullDate =
        bucketDays === 1
          ? bStart.toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short' })
          : `${bStart.toLocaleDateString(locale(), { day: 'numeric', month: 'short' })} – ${bEndInclusive.toLocaleDateString(locale(), { day: 'numeric', month: 'short' })}`
      return {
        key: `${bStart.toISOString().slice(0, 10)}-${i}`,
        label,
        fullDate,
        ok,
        warn,
        invalid: inv,
        total: items.length,
      }
    })

    return {
      total,
      valid,
      warning,
      invalid,
      qrCount,
      manualCount,
      alertsTotal: alerts.length,
      openAlerts,
      escalatedAlerts,
      reportsTotal: reports.length,
      latency,
      outcomeCounts,
      alertByType,
      reportByStatus,
      countyRows,
      trendSeries,
    }
  }, [scoped, period, effectiveCounty])

  if (!user || !scoped || !analytics) {
    return (
      <StaffShell path={path} title={tr('Reports & analytics')}>
        <span />
      </StaffShell>
    )
  }

  function exportCsv() {
    if (!analytics) return
    const scopeLabel = effectiveCounty || 'All 47 counties'
    const lines = [
      ['AfyaHakiki Verification & Enforcement Summary'].map(csvCell).join(','),
      ['Scope', scopeLabel].map(csvCell).join(','),
      ['Period', period === 'all' ? 'All time' : period].map(csvCell).join(','),
      ['Generated at', new Date().toISOString()].map(csvCell).join(','),
      '',
      ['Summary Metric', 'Value'].map(csvCell).join(','),
      ['Total verifications', analytics.total].map(csvCell).join(','),
      ['Valid', analytics.valid].map(csvCell).join(','),
      ['Warnings (Suspended/Revoked/Expired)', analytics.warning].map(csvCell).join(','),
      ['Not verified (Invalid/Not found)', analytics.invalid].map(csvCell).join(','),
      ['QR scans', analytics.qrCount].map(csvCell).join(','),
      ['Manual searches', analytics.manualCount].map(csvCell).join(','),
      ['Anomaly alerts', analytics.alertsTotal].map(csvCell).join(','),
      ['Fraud reports', analytics.reportsTotal].map(csvCell).join(','),
      ['Mean response time (ms)', analytics.latency.meanMs ?? 'N/A'].map(csvCell).join(','),
      ['P95 response time (ms)', analytics.latency.p95Ms ?? 'N/A'].map(csvCell).join(','),
      '',
      ['County', 'Verifications', 'Valid', 'Warnings', 'Not verified', 'Anomaly alerts', 'Fraud reports', 'Mean response (ms)'].map(csvCell).join(','),
      ...analytics.countyRows.map((r) =>
        [r.county, r.verifications, r.valid, r.warnings, r.notVerified, r.alerts, r.reports, r.meanMs ?? ''].map(csvCell).join(',')
      ),
    ]
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `afyahakiki-report-${(effectiveCounty || 'all-counties').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${period}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <StaffShell
      path={path}
      title={tr('Reports & analytics')}
      actions={
        <div className="flex items-center gap-2">
          <Btn kind="secondary" className="px-3 py-1.5 text-xs" onClick={exportCsv}>
            <Download size={14} />
            {tr('Export CSV')}
          </Btn>
          <Btn kind="secondary" className="px-3 py-1.5 text-xs" onClick={() => window.print()}>
            <Printer size={14} />
            {tr('Print report')}
          </Btn>
        </div>
      }
    >
      {/* Filters */}
      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-[14px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-4">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['7d', 'Last 7 days'],
              ['30d', 'Last 30 days'],
              ['90d', 'Last 90 days'],
              ['all', 'All time'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setPeriod(id)}
              className={`rounded-[9px] px-3 py-1.5 text-[12.5px] font-semibold transition-colors ${
                period === id
                  ? 'bg-[var(--bg-173B57)] text-white'
                  : 'bg-[var(--bg-EAF1F2)] text-[var(--fg-3D5563)] hover:text-[var(--fg-173B57)]'
              }`}
            >
              {tr(label)}
            </button>
          ))}
        </div>

        {user.role === 'ADMIN' && (
          <div className="ml-auto min-w-[200px]">
            <select
              value={county}
              onChange={(e) => setCounty(e.target.value)}
              className={inputCls + ' py-1.5 text-[13px]'}
              aria-label={tr('County')}
            >
              <option value="">{tr('All 47 counties')}</option>
              {COUNTIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[14px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[var(--fg-5D7380)]">{tr('Total verifications')}</span>
            <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]">
              <ShieldCheck size={17} />
            </span>
          </div>
          <div className="mt-2 font-[Lexend] text-[30px] font-extrabold tracking-[-1px] tabular-nums">
            {analytics.total}
          </div>
          <div className="text-[12px] text-[var(--fg-7C909B)]">
            {analytics.qrCount} QR · {analytics.manualCount} {tr('Search')}
          </div>
        </div>

        <div className="rounded-[14px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[var(--fg-5D7380)]">{tr('Verified rate')}</span>
            <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]">
              <ShieldCheck size={17} />
            </span>
          </div>
          <div className="mt-2 font-[Lexend] text-[30px] font-extrabold tracking-[-1px] tabular-nums">
            {analytics.total > 0 ? `${Math.round((analytics.valid / analytics.total) * 100)}%` : '—'}
          </div>
          <div className="text-[12px] text-[var(--fg-7C909B)]">
            {analytics.warning} {tr('Warning')} · {analytics.invalid} {tr('Not verified')}
          </div>
        </div>

        <div className="rounded-[14px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[var(--fg-5D7380)]">{tr('Anomaly alerts')}</span>
            <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[var(--bg-FDF3E1)] text-[var(--fg-93600F)]">
              <ShieldAlert size={17} />
            </span>
          </div>
          <div className="mt-2 font-[Lexend] text-[30px] font-extrabold tracking-[-1px] tabular-nums">
            {analytics.alertsTotal}
          </div>
          <div className="text-[12px] text-[var(--fg-7C909B)]">
            {analytics.openAlerts} {tr('Open')} · {analytics.escalatedAlerts} {tr('Escalated')} · {analytics.reportsTotal} {tr('Fraud reports')}
          </div>
        </div>

        <div className="rounded-[14px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[var(--fg-5D7380)]">{tr('Response time (NFR5)')}</span>
            <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[var(--bg-EAF1F2)] text-[var(--fg-173B57)]">
              <Gauge size={17} />
            </span>
          </div>
          <div className="mt-2 font-[Lexend] text-[30px] font-extrabold tracking-[-1px] tabular-nums">
            {analytics.latency.meanMs !== null ? `${analytics.latency.meanMs} ms` : '—'}
          </div>
          <div className="text-[12px] text-[var(--fg-7C909B)]">
            {analytics.latency.p95Ms !== null
              ? `P95: ${analytics.latency.p95Ms} ms (${analytics.latency.count} ${tr('measured')})`
              : tr('No measured verification timings in period')}
          </div>
        </div>
      </div>

      {/* Verification Trend */}
      <VerificationChartCard className="mt-5" title={tr('Verification activity trend')} data={analytics.trendSeries} height={210} />

      {/* Breakdown Cards */}
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card title={tr('Verification outcomes')}>
          <div className="space-y-3.5 p-5">
            {OUTCOMES.map((o) => {
              const count = analytics.outcomeCounts[o.key]
              const pct = analytics.total > 0 ? Math.round((count / analytics.total) * 100) : 0
              return (
                <div key={o.key}>
                  <div className="mb-1 flex items-center justify-between text-[13px]">
                    <span className={`font-semibold ${o.tone}`}>{RESULT_LABEL[o.key]}</span>
                    <span className="font-mono text-[12.5px] text-[var(--fg-5D7380)]">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-EAF1F2)]">
                    <div className={`h-full rounded-full ${o.bar}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </Card>

        <div className="grid gap-5">
          <Card title={tr('Anomaly alerts by rule')}>
            <div className="divide-y divide-[var(--bd-EDF2F1)]">
              {(
                [
                  ['Impossible travel', analytics.alertByType.IMPOSSIBLE_TRAVEL],
                  ['Location mismatch', analytics.alertByType.LOCATION_MISMATCH],
                  ['High frequency', analytics.alertByType.HIGH_FREQUENCY],
                ] as const
              ).map(([label, n]) => (
                <div key={label} className="flex items-center justify-between px-5 py-3 text-[13.5px]">
                  <span className="font-medium text-[var(--fg-3D5563)]">{tr(label)}</span>
                  <span className="font-[Lexend] text-[16px] font-extrabold tabular-nums">{n}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card
            title={
              <span className="inline-flex items-center gap-2">
                <Flag size={15} />
                {tr('Fraud reports by status')}
              </span>
            }
          >
            <div className="grid grid-cols-5 divide-x divide-[var(--bd-EDF2F1)] text-center">
              {(
                [
                  ['new', analytics.reportByStatus.NEW],
                  ['under review', analytics.reportByStatus.UNDER_REVIEW],
                  ['Escalated', analytics.reportByStatus.ESCALATED],
                  ['actioned', analytics.reportByStatus.ACTIONED],
                  ['dismissed', analytics.reportByStatus.DISMISSED],
                ] as const
              ).map(([label, n]) => (
                <div key={label} className="px-2 py-4">
                  <div className="font-[Lexend] text-[20px] font-extrabold tabular-nums">{n}</div>
                  <div className="mt-0.5 text-[11px] font-semibold capitalize text-[var(--fg-7C909B)]">{tr(label)}</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* County Breakdown Table */}
      <Card title={tr('County breakdown')} className="mt-5 overflow-hidden">
        {analytics.countyRows.length === 0 ? (
          <Empty>{tr('No verification activity or alerts recorded for the selected filters.')}</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-[var(--bd-EDF2F1)] bg-[var(--bg-F7FAF9)] text-[11.5px] font-bold uppercase tracking-[0.7px] text-[var(--fg-5D7380)]">
                <tr>
                  <th className="px-5 py-3">{tr('County')}</th>
                  <th className="px-4 py-3 text-right">{tr('Verifications')}</th>
                  <th className="px-4 py-3 text-right">{tr('Valid')}</th>
                  <th className="px-4 py-3 text-right">{tr('Warning')}</th>
                  <th className="px-4 py-3 text-right">{tr('Not verified')}</th>
                  <th className="px-4 py-3 text-right">{tr('Anomaly alerts')}</th>
                  <th className="px-4 py-3 text-right">{tr('Fraud reports')}</th>
                  <th className="px-5 py-3 text-right">{tr('Mean ms')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--bd-EDF2F1)]">
                {analytics.countyRows.map((r) => (
                  <tr key={r.county} className="hover:bg-[var(--bg-F7FAF9)]">
                    <td className="px-5 py-3 font-semibold text-[var(--fg-173B57)]">{r.county}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{r.verifications}</td>
                    <td className="px-4 py-3 text-right font-semibold text-[var(--fg-0E6F69)] tabular-nums">{r.valid}</td>
                    <td className="px-4 py-3 text-right text-[var(--fg-93600F)] tabular-nums">{r.warnings}</td>
                    <td className="px-4 py-3 text-right text-[var(--fg-A3340B)] tabular-nums">{r.notVerified}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">{r.alerts}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{r.reports}</td>
                    <td className="px-5 py-3 text-right font-mono text-[12px] text-[var(--fg-5D7380)] tabular-nums">
                      {r.meanMs !== null ? `${r.meanMs} ms` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-[var(--bd-E1E8E6)] bg-[var(--bg-F7FAF9)] font-bold text-[var(--fg-173B57)]">
                <tr>
                  <td className="px-5 py-3">{tr('Total')}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{analytics.total}</td>
                  <td className="px-4 py-3 text-right text-[var(--fg-0E6F69)] tabular-nums">{analytics.valid}</td>
                  <td className="px-4 py-3 text-right text-[var(--fg-93600F)] tabular-nums">{analytics.warning}</td>
                  <td className="px-4 py-3 text-right text-[var(--fg-A3340B)] tabular-nums">{analytics.invalid}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{analytics.alertsTotal}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{analytics.reportsTotal}</td>
                  <td className="px-5 py-3 text-right font-mono text-[12px] tabular-nums">
                    {analytics.latency.meanMs !== null ? `${analytics.latency.meanMs} ms` : '—'}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Card>
    </StaffShell>
  )
}
