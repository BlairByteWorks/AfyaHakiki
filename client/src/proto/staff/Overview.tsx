import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, Clock3, Flag, ShieldAlert, ShieldCheck, ShieldX } from 'lucide-react'
import { StaffShell, useStaff } from './StaffShell'
import { scope } from './scope'
import { VerificationChartCard, type DailyPoint } from './VerificationChart'
import { credentialOf, statusResult, subjectOf, useApiStatus, useStore } from '../store'
import { href } from '../router'
import { AlertTypeTag, Avatar, Card, CatTag, FacilityThumb, MapView, RiskBadge, ago, fmtDate, type MapPoint } from '../ui'
import { locale, t as tr } from '../i18n'

function Kpi({
  label,
  value,
  sub,
  icon,
  tone,
  to,
  accent,
}: {
  label: string
  value: number | string
  sub: string
  icon: React.ReactNode
  tone: string
  to: string
  accent?: string
}) {
  return (
    <a
      href={href(to)}
      className={`group relative block overflow-hidden rounded-[14px] border bg-[var(--surface)] p-4 transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgba(11,37,69,0.35)] ${
        accent ?? 'border-[var(--bd-E1E8E6)] hover:border-[var(--bd-CBD8DC)]'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-[12.5px] font-semibold text-[var(--fg-5D7380)]">{label}</span>
        <span className={`grid h-8 w-8 place-items-center rounded-[8px] ${tone}`}>{icon}</span>
      </div>
      <div className="mt-2 font-[Lexend] text-[30px] font-extrabold tracking-[-1px] tabular-nums">{value}</div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] text-[var(--fg-7C909B)]">{sub}</span>
        <ArrowUpRight
          size={14}
          className="shrink-0 text-[var(--fg-98AAB3)] opacity-0 transition-opacity group-hover:opacity-100"
        />
      </div>
    </a>
  )
}

function greetingKey(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning, {name}'
  if (h < 17) return 'Good afternoon, {name}'
  return 'Good evening, {name}'
}

export default function Overview({ path }: { path: string }) {
  const user = useStaff()
  const s = useStore((st) => st)
  const api = useApiStatus()
  const data = useMemo(() => (user ? scope(s, user) : null), [s, user])
  const [expiringView, setExpiringView] = useState<'attention' | 'upcoming'>('attention')
  const [, setTick] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => setTick((n) => n + 1), 30000)
    return () => window.clearInterval(timer)
  }, [])

  const allLicences = useMemo(() => {
    if (!user) return []
    const now = Date.now()
    const inScopeP =
      user.role === 'ADMIN'
        ? s.practitioners
        : s.practitioners.filter((p) => p.county === user.county || p.counties?.includes(user.county ?? ''))
    const inScopeF = user.role === 'ADMIN' ? s.facilities : s.facilities.filter((f) => f.county === user.county)

    const items = [
      ...inScopeP.map((p) => {
        const cred = credentialOf(s, p.id)
        const live = cred ? statusResult(cred) : p.status
        return {
          kind: 'P' as const,
          id: p.id,
          name: p.name,
          category: p.category,
          county: p.county,
          photo: p.photo,
          licenceExpiry: p.licenceExpiry,
          live,
          daysLeft: Math.ceil((new Date(p.licenceExpiry).getTime() - now) / 86400000),
        }
      }),
      ...inScopeF.map((f) => {
        const cred = credentialOf(s, f.id)
        const live = cred ? statusResult(cred) : f.status
        return {
          kind: 'F' as const,
          id: f.id,
          name: f.name,
          category: f.category,
          county: f.county,
          photo: f.photo,
          licenceExpiry: f.licenceExpiry,
          live,
          daysLeft: Math.ceil((new Date(f.licenceExpiry).getTime() - now) / 86400000),
        }
      }),
    ]

    return items
      .filter((x) => x.live !== 'REVOKED' && !Number.isNaN(x.daysLeft))
      .sort((a, b) => a.daysLeft - b.daysLeft)
  }, [s, user])

  if (!user || !data) return <StaffShell path={path} title={tr('Overview')}><span /></StaffShell>
  const weekStart = new Date()
  weekStart.setHours(0, 0, 0, 0)
  weekStart.setDate(weekStart.getDate() - 6)
  const week = data.scans.filter((x) => +new Date(x.at) >= weekStart.getTime())
  const valid = week.filter((x) => x.result === 'VALID').length
  const invalid = week.filter((x) => x.result === 'INVALID_SIGNATURE' || x.result === 'NOT_FOUND').length
  const warn = week.length - valid - invalid
  const open = data.alerts.filter((a) => a.status !== 'RESOLVED')
  const days: DailyPoint[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart); d.setDate(weekStart.getDate() + i)
    const items = week.filter((x) => new Date(x.at).toDateString() === d.toDateString())
    const ok = items.filter((x) => x.result === 'VALID').length
    const bad = items.filter((x) => x.result === 'INVALID_SIGNATURE' || x.result === 'NOT_FOUND').length
    const w = items.length - ok - bad
    return {
      key: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString(locale(), { weekday: 'short' }),
      fullDate: d.toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short' }),
      ok,
      warn: w,
      invalid: bad,
      total: items.length,
    }
  })

  const scanFlagMap = new Map<string, Set<string>>()
  for (const a of data.alerts) {
    const label =
      a.type === 'LOCATION_MISMATCH'
        ? tr('Location mismatch')
        : a.type === 'IMPOSSIBLE_TRAVEL'
          ? tr('Impossible travel')
          : tr('High frequency')
    for (const sid of a.scanIds) {
      let set = scanFlagMap.get(sid)
      if (!set) {
        set = new Set<string>()
        scanFlagMap.set(sid, set)
      }
      set.add(label)
    }
  }

  const locatedWeek = week.filter((x) => x.lat != null && x.lng != null)
  const locatedCount = locatedWeek.length
  const unlocatedCount = week.length - locatedCount
  const coordBuckets = new Map<
    string,
    { lat: number; lng: number; county: string; ok: number; flagged: number; flagTypes: Set<string>; warn: number; invalid: number }
  >()
  for (const x of locatedWeek) {
    const key = `${x.lat!.toFixed(3)},${x.lng!.toFixed(3)}`
    let bucket = coordBuckets.get(key)
    if (!bucket) {
      bucket = { lat: x.lat!, lng: x.lng!, county: x.county ?? '', ok: 0, flagged: 0, flagTypes: new Set(), warn: 0, invalid: 0 }
      coordBuckets.set(key, bucket)
    }
    if (!bucket.county && x.county) bucket.county = x.county
    if (x.result === 'VALID') {
      bucket.ok += 1
      const flags = scanFlagMap.get(x.id)
      if (flags && flags.size > 0) {
        bucket.flagged += 1
        for (const f of flags) bucket.flagTypes.add(f)
      }
    } else if (x.result === 'INVALID_SIGNATURE' || x.result === 'NOT_FOUND') {
      bucket.invalid += 1
    } else {
      bucket.warn += 1
    }
  }
  const stagedPoints: { priority: number; point: MapPoint }[] = []
  for (const b of coordBuckets.values()) {
    const okText =
      b.ok > 0
        ? b.flagged > 0
          ? `${b.ok} ${tr('Verified')} (${b.flagged} ${tr('flagged')}: ${[...b.flagTypes].join(', ')})`
          : `${b.ok} ${tr('Verified')}`
        : ''
    const parts = [
      b.county || tr('Scan location'),
      okText,
      b.warn > 0 ? `${b.warn} ${tr('Warning')}` : '',
      b.invalid > 0 ? `${b.invalid} ${tr('Not verified')}` : '',
    ].filter(Boolean)
    const label = parts.join(' · ')
    const hasAmber = b.warn > 0 || b.flagged > 0
    const classCount = (b.ok > 0 ? 1 : 0) + (hasAmber ? 1 : 0) + (b.invalid > 0 ? 1 : 0)
    if (classCount > 1) {
      if (b.ok > 0) {
        stagedPoints.push({
          priority: 1,
          point: { lat: b.lat, lng: b.lng, color: '#1D84DB', radius: hasAmber && b.invalid > 0 ? 10 : 8.5, label },
        })
      }
      if (hasAmber) {
        stagedPoints.push({
          priority: 2,
          point: { lat: b.lat, lng: b.lng, color: '#E3A13B', radius: b.invalid > 0 ? 7.5 : 5.5, label },
        })
      }
      if (b.invalid > 0) {
        stagedPoints.push({
          priority: 3,
          point: { lat: b.lat, lng: b.lng, color: '#C2410C', radius: 5, label },
        })
      }
    } else if (b.ok > 0) {
      stagedPoints.push({ priority: 1, point: { lat: b.lat, lng: b.lng, color: '#1D84DB', radius: 5.5, label } })
    } else if (b.warn > 0) {
      stagedPoints.push({ priority: 2, point: { lat: b.lat, lng: b.lng, color: '#E3A13B', radius: 6, label } })
    } else if (b.invalid > 0) {
      stagedPoints.push({ priority: 3, point: { lat: b.lat, lng: b.lng, color: '#C2410C', radius: 6.5, label } })
    }
  }
  const points: MapPoint[] = stagedPoints.sort((a, b) => a.priority - b.priority).map((s) => s.point)

  const expiredList = allLicences.filter((x) => x.daysLeft < 0)
  const soon90List = allLicences.filter((x) => x.daysLeft >= 0 && x.daysLeft <= 90)
  const attentionList = [...expiredList, ...soon90List]
  const visibleLicences = (expiringView === 'attention' ? attentionList : allLicences).slice(0, 6)
  const escalatedCount = data.alerts.filter((a) => a.status === 'ESCALATED').length

  return (
    <StaffShell path={path} title={tr('Overview')}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-[Lexend] text-[24px] font-extrabold leading-tight tracking-[-0.6px] text-[var(--fg-173B57)] sm:text-[26px]">
          {tr(greetingKey(), { name: user.name.split(' ')[0] })}
        </h2>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--bd-E1E8E6)] bg-[var(--surface)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--fg-5D7380)]">
          <span className={`h-1.5 w-1.5 rounded-full ${api.connected ? 'bg-[#129972]' : 'bg-[var(--fg-98AAB3)]'}`} />
          {api.updatedAt ? tr('Updated {t}', { t: ago(new Date(api.updatedAt).toISOString()) }) : tr('Live data')}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <Kpi to="/staff/scans" label={tr('Verifications (7 days)')} value={week.length} sub={tr('{n}% verified', { n: Math.round((valid / Math.max(1, week.length)) * 100) })} icon={<ShieldCheck size={17} />} tone="bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]" />
        <Kpi to="/staff/scans" accent={invalid > 0 ? 'border-[var(--bd-F6CDBF)] hover:border-[var(--fg-C2410C)]' : undefined} label={tr('Not verified')} value={invalid} sub={tr('forged, altered or unknown')} icon={<ShieldX size={17} />} tone="bg-[var(--bg-FDECE6)] text-[var(--fg-C2410C)]" />
        <Kpi to="/staff/alerts" accent={open.length > 0 ? 'border-[var(--bd-F3DDB3)] hover:border-[var(--fg-93600F)]' : undefined} label={tr('Open alerts')} value={open.length} sub={tr('{n} escalated', { n: escalatedCount })} icon={<ShieldAlert size={17} />} tone="bg-[var(--bg-FDF3E1)] text-[var(--fg-93600F)]" />
        <Kpi to="/staff/practitioners" label={tr('Licences expiring')} value={attentionList.length} sub={tr('{soon} in 90d · {exp} expired', { soon: soon90List.length, exp: expiredList.length })} icon={<Clock3 size={17} />} tone="bg-[var(--bg-FDF3E1)] text-[var(--fg-93600F)]" />
        <Kpi to="/staff/fraud-reports" label={tr('New fraud reports')} value={data.reports.filter((r) => r.status === 'NEW').length} sub={tr('{n} in total', { n: data.reports.length })} icon={<Flag size={17} />} tone="bg-[var(--bg-EAF1F2)] text-[var(--fg-173B57)]" />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Card className="flex flex-col" title={tr('Scan activity, last 7 days')} action={<span className="flex gap-3 text-[11.5px] text-[var(--fg-5D7380)]"><span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-[var(--bg-159F98)]" />{tr('Verified')}</span><span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-[var(--bg-E3A13B)]" />{tr('Warning')}</span><span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-[var(--bg-C2410C)]" />{tr('Not verified')}</span></span>}>
          <div className="flex flex-1 flex-col justify-between p-4"><MapView points={points} className="h-[340px]" fitTo={user.role === 'ADMIN' ? 'kenya' : 'points'} /><p className="mt-2 text-[11.5px] text-[var(--fg-7C909B)]">{tr('{mapped} of {total} scans mapped ({unmapped} without location consent). Rounded to ~110 m.', { mapped: locatedCount, total: week.length, unmapped: unlocatedCount })}</p></div>
        </Card>
        <VerificationChartCard title={tr('Verifications per day')} data={days} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Card title={tr('Latest alerts')} action={<a href={href('/staff/alerts')} className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[var(--fg-159F98)]">{tr('All alerts')}<ArrowUpRight size={14} /></a>}>
          <ul>
            {open.slice(0, 6).map((a) => {
              const c = s.credentials.find((x) => x.id === a.credentialId)!
              const sub = subjectOf(s, c)
              return (
                <li key={a.id}><a href={href(`/staff/alerts/${a.id}`)} className="flex items-center gap-3 border-b border-[var(--bd-EDF2F1)] px-5 py-3 last:border-0 hover:bg-[var(--bg-F7FAF9)]">
                  <RiskBadge r={a.risk} />
                  <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-semibold">{sub.kind === 'P' ? sub.p.name : sub.f.name}</span><span className="mt-0.5 flex items-center gap-2"><AlertTypeTag t={a.type} /><span className="text-[11.5px] text-[var(--fg-7C909B)]">{a.county} · {ago(a.createdAt)}</span></span></span>
                </a></li>
              )
            })}
            {open.length === 0 && <li className="px-5 py-6 text-center text-[13px] text-[var(--fg-7C909B)]">{tr('No open alerts.')}</li>}
          </ul>
        </Card>

        <Card
          title={tr('Licences expiring')}
          action={
            <div className="inline-flex rounded-[8px] bg-[var(--bg-EAF1F2)] p-0.5 text-[11.5px] font-semibold">
              <button
                type="button"
                onClick={() => setExpiringView('attention')}
                className={`rounded-[6px] px-2.5 py-1 transition-colors ${expiringView === 'attention' ? 'bg-[var(--surface)] text-[var(--fg-173B57)] shadow-xs' : 'text-[var(--fg-5D7380)]'}`}
              >
                {tr('Expired & ≤ 90d')}
              </button>
              <button
                type="button"
                onClick={() => setExpiringView('upcoming')}
                className={`rounded-[6px] px-2.5 py-1 transition-colors ${expiringView === 'upcoming' ? 'bg-[var(--surface)] text-[var(--fg-173B57)] shadow-xs' : 'text-[var(--fg-5D7380)]'}`}
              >
                {tr('Soonest')}
              </button>
            </div>
          }
        >
          <ul>
            {visibleLicences.map((row) => {
              const target = row.kind === 'P' ? `/staff/practitioners/${row.id}` : `/staff/facilities/${row.id}`
              const badge =
                row.daysLeft < 0
                  ? { label: tr('Expired {n}d ago', { n: Math.abs(row.daysLeft) }), cls: 'bg-[var(--bg-FDECE6)] text-[var(--fg-A3340B)]' }
                  : row.daysLeft <= 90
                    ? { label: row.daysLeft === 0 ? tr('Today') : tr('In {n}d', { n: row.daysLeft }), cls: 'bg-[var(--bg-FDF3E1)] text-[var(--fg-93600F)]' }
                    : { label: tr('{n} mo', { n: Math.max(1, Math.round(row.daysLeft / 30.4375)) }), cls: 'bg-[var(--bg-EAF1F2)] text-[var(--fg-5D7380)]' }
              return (
                <li key={`${row.kind}-${row.id}`}>
                  <a
                    href={href(target)}
                    className="flex items-center gap-3 border-b border-[var(--bd-EDF2F1)] px-5 py-3 last:border-0 hover:bg-[var(--bg-F7FAF9)]"
                  >
                    {row.kind === 'P' ? (
                      <Avatar src={row.photo} name={row.name} size={36} />
                    ) : (
                      <FacilityThumb src={row.photo} name={row.name} size={36} rounded="rounded-[9px]" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-semibold text-[var(--fg-173B57)]">{row.name}</span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-2">
                        <CatTag t={row.category} />
                        <span className="text-[11.5px] text-[var(--fg-7C909B)]">{row.county}</span>
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${badge.cls}`}>{badge.label}</span>
                      <span className="mt-0.5 block text-[11px] text-[var(--fg-7C909B)]">{fmtDate(row.licenceExpiry)}</span>
                    </span>
                  </a>
                </li>
              )
            })}
            {visibleLicences.length === 0 && (
              <li className="px-5 py-6 text-center text-[13px] text-[var(--fg-7C909B)]">
                {tr('No licences expired or expiring within 90 days.')}{' '}
                <button
                  type="button"
                  onClick={() => setExpiringView('upcoming')}
                  className="font-semibold text-[var(--fg-159F98)] hover:underline"
                >
                  {tr('View soonest renewals')}
                </button>
              </li>
            )}
          </ul>
        </Card>
      </div>
    </StaffShell>
  )
}
