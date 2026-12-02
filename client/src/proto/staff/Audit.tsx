import { useEffect, useMemo, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  FileCheck2,
  Globe,
  KeyRound,
  Lock,
  Search,
  Server,
  Settings,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react'
import { StaffShell } from './StaffShell'
import { useStore, type AuditEntry, type User } from '../store'
import { Btn, Card, Empty, ago, fmtTime, inputCls } from '../ui'
import { t as tr } from '../i18n'

type AuditCategory = 'ALL' | 'SECURITY' | 'CREDENTIAL' | 'ENFORCEMENT' | 'REGISTRY' | 'SYSTEM'

const PAGE_SIZE = 25

function classifyAudit(a: AuditEntry): Exclude<AuditCategory, 'ALL'> {
  const txt = `${a.entity} ${a.action}`.toLowerCase()
  if (/login|logout|lock|unlock|password|key|rotate|session|auth/.test(txt)) return 'SECURITY'
  if (/credential|renew|revoke|suspend|reinstate|sign|qr/.test(txt)) return 'CREDENTIAL'
  if (/alert|fraud|escalat|resolv|dismiss|finding|inspect/.test(txt)) return 'ENFORCEMENT'
  if (/practitioner|facility|register|update|user/.test(txt)) return 'REGISTRY'
  return 'SYSTEM'
}

const CAT_META: Record<
  Exclude<AuditCategory, 'ALL'>,
  { label: string; cls: string; icon: React.ReactNode }
> = {
  SECURITY: {
    label: 'Security',
    cls: 'bg-[var(--bg-FDECE6)] text-[var(--fg-A3340B)]',
    icon: <KeyRound size={11} />,
  },
  CREDENTIAL: {
    label: 'Credential',
    cls: 'bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]',
    icon: <FileCheck2 size={11} />,
  },
  ENFORCEMENT: {
    label: 'Enforcement',
    cls: 'bg-[var(--bg-FDF3E1)] text-[var(--fg-93600F)]',
    icon: <ShieldAlert size={11} />,
  },
  REGISTRY: {
    label: 'Registry',
    cls: 'bg-[var(--bg-EAF1F2)] text-[var(--fg-173B57)]',
    icon: <ShieldCheck size={11} />,
  },
  SYSTEM: {
    label: 'System',
    cls: 'bg-[var(--bg-EAF1F2)] text-[var(--fg-5D7380)]',
    icon: <Settings size={11} />,
  },
}

function initialsOf(name: string): string {
  return name
    .replace(/^Dr\.\s*/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || 'SY'
}

function isLoopback(ip: string): boolean {
  return ip === '::1' || ip === '127.0.0.1' || ip === '::ffff:127.0.0.1'
}

function csvCell(v: string | number | null | undefined): string {
  const s = v == null ? '' : String(v)
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export default function Audit({ path }: { path: string }) {
  const audit = useStore((s) => s.audit)
  const users = useStore((s) => s.users)

  const [q, setQ] = useState('')
  const [cat, setCat] = useState<AuditCategory>('ALL')
  const [actorFilter, setActorFilter] = useState('')
  const [page, setPage] = useState(1)

  const userByName = useMemo(() => {
    const m = new Map<string, User>()
    for (const u of users) m.set(u.name.toLowerCase(), u)
    return m
  }, [users])

  const uniqueActors = useMemo(
    () => [...new Set(audit.map((a) => a.actor).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [audit]
  )

  const enriched = useMemo(
    () =>
      audit.map((entry) => ({
        entry,
        category: classifyAudit(entry),
        matchedUser: userByName.get(entry.actor.toLowerCase()) ?? null,
      })),
    [audit, userByName]
  )

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    return enriched.filter(({ entry, category }) => {
      if (cat !== 'ALL' && category !== cat) return false
      if (actorFilter && entry.actor !== actorFilter) return false
      if (!term) return true
      return `${entry.actor} ${entry.action} ${entry.entity} ${entry.ip} ${category}`
        .toLowerCase()
        .includes(term)
    })
  }, [enriched, q, cat, actorFilter])

  useEffect(() => {
    setPage(1)
  }, [q, cat, actorFilter])

  const now = Date.now()
  const recent24h = enriched.filter(({ entry }) => now - +new Date(entry.at) <= 86400000).length
  const securityCount = enriched.filter(({ category }) => category === 'SECURITY').length
  const enforcementCount = enriched.filter(
    ({ category }) => category === 'ENFORCEMENT' || category === 'CREDENTIAL'
  ).length

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const startIdx = (safePage - 1) * PAGE_SIZE
  const visibleRows = filtered.slice(startIdx, startIdx + PAGE_SIZE)
  const hasFilters = Boolean(q.trim() || cat !== 'ALL' || actorFilter)

  function exportCsv() {
    const rows = [
      ['Timestamp', 'Actor', 'Category', 'Action', 'Entity', 'Source IP'].map(csvCell).join(','),
      ...filtered.map(({ entry, category }) =>
        [entry.at, entry.actor, category, entry.action, entry.entity, entry.ip].map(csvCell).join(',')
      ),
    ]
    const blob = new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `afyahakiki-audit-trail-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <StaffShell
      path={path}
      title={tr('Audit trail')}
      actions={
        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full bg-[var(--bg-E3F5F2)] px-2.5 py-1 text-[11.5px] font-semibold text-[var(--fg-0E6F69)] sm:inline-flex">
            <Lock size={12} />
            {tr('Append-only')}
          </span>
          <Btn kind="secondary" className="px-3 py-1.5 text-xs" onClick={exportCsv}>
            <Download size={14} />
            {tr('Export CSV')}
          </Btn>
        </div>
      }
    >
      {/* Summary KPIs */}
      <div className="mb-5 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => setCat('ALL')}
          className={`rounded-[14px] border bg-[var(--surface)] p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgba(11,37,69,0.35)] ${
            cat === 'ALL'
              ? 'border-[var(--bd-159F98)] ring-2 ring-[var(--bd-159F98)]'
              : 'border-[var(--bd-E1E8E6)] hover:border-[var(--bd-CBD8DC)]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[var(--fg-5D7380)]">{tr('Total entries')}</span>
            <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[var(--bg-EAF1F2)] text-[var(--fg-173B57)]">
              <Lock size={16} />
            </span>
          </div>
          <div className="mt-2 font-[Lexend] text-[28px] font-extrabold tracking-[-1px] tabular-nums">{audit.length}</div>
          <div className="text-[12px] text-[var(--fg-7C909B)]">{tr('Immutable model log')}</div>
        </button>

        <div className="rounded-[14px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[var(--fg-5D7380)]">{tr('Last 24 hours')}</span>
            <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]">
              <Clock3 size={16} />
            </span>
          </div>
          <div className="mt-2 font-[Lexend] text-[28px] font-extrabold tracking-[-1px] tabular-nums">{recent24h}</div>
          <div className="text-[12px] text-[var(--fg-7C909B)]">{tr('Recent recorded events')}</div>
        </div>

        <button
          type="button"
          onClick={() => setCat('SECURITY')}
          className={`rounded-[14px] border bg-[var(--surface)] p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgba(11,37,69,0.35)] ${
            cat === 'SECURITY'
              ? 'border-[var(--bd-159F98)] ring-2 ring-[var(--bd-159F98)]'
              : 'border-[var(--bd-E1E8E6)] hover:border-[var(--bd-CBD8DC)]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[var(--fg-5D7380)]">{tr('Security & auth')}</span>
            <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[var(--bg-FDECE6)] text-[var(--fg-A3340B)]">
              <KeyRound size={16} />
            </span>
          </div>
          <div className="mt-2 font-[Lexend] text-[28px] font-extrabold tracking-[-1px] tabular-nums">{securityCount}</div>
          <div className="text-[12px] text-[var(--fg-7C909B)]">{tr('Sign-ins, lockouts & key rotations')}</div>
        </button>

        <button
          type="button"
          onClick={() => setCat('ENFORCEMENT')}
          className={`rounded-[14px] border bg-[var(--surface)] p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgba(11,37,69,0.35)] ${
            cat === 'ENFORCEMENT'
              ? 'border-[var(--bd-159F98)] ring-2 ring-[var(--bd-159F98)]'
              : 'border-[var(--bd-E1E8E6)] hover:border-[var(--bd-CBD8DC)]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[var(--fg-5D7380)]">{tr('Registry & enforcement')}</span>
            <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[var(--bg-FDF3E1)] text-[var(--fg-93600F)]">
              <ShieldAlert size={16} />
            </span>
          </div>
          <div className="mt-2 font-[Lexend] text-[28px] font-extrabold tracking-[-1px] tabular-nums">{enforcementCount}</div>
          <div className="text-[12px] text-[var(--fg-7C909B)]">{tr('Credentials, alerts & reports')}</div>
        </button>
      </div>

      {/* Audit Table with integrated single-row filter bar */}
      <Card
        title={
          <span className="flex items-center gap-2">
            <Lock size={15} className="text-[var(--fg-159F98)]" />
            {tr('Append-only log · {n} entries', { n: filtered.length })}
          </span>
        }
        action={
          <div className="flex items-center gap-3">
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setQ('')
                  setCat('ALL')
                  setActorFilter('')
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
        <div className="grid gap-2.5 border-b border-[var(--bd-EDF2F1)] p-3.5 md:grid-cols-[1fr_170px_190px]">
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--fg-98AAB3)]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={tr('Search actor, action, entity or IP...')}
              className={inputCls + ' py-2 pl-9 text-[13px]'}
            />
          </div>

          <select
            value={cat}
            onChange={(e) => setCat(e.target.value as AuditCategory)}
            className={inputCls + ' py-2 text-[13px]'}
            aria-label={tr('Category')}
          >
            <option value="ALL">{tr('All categories')}</option>
            <option value="SECURITY">{tr('Security')}</option>
            <option value="CREDENTIAL">{tr('Credentials')}</option>
            <option value="ENFORCEMENT">{tr('Enforcement')}</option>
            <option value="REGISTRY">{tr('Registry')}</option>
            <option value="SYSTEM">{tr('System')}</option>
          </select>

          <select
            value={actorFilter}
            onChange={(e) => setActorFilter(e.target.value)}
            className={inputCls + ' py-2 text-[13px]'}
            aria-label={tr('Actor')}
          >
            <option value="">{tr('All actors')}</option>
            {uniqueActors.map((actor) => (
              <option key={actor} value={actor}>
                {actor}
              </option>
            ))}
          </select>
        </div>
        {filtered.length === 0 ? (
          <Empty>{tr('No audit entries match the selected filters.')}</Empty>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-[13px]">
                <thead className="border-b border-[var(--bd-EDF2F1)] bg-[var(--bg-F7FAF9)] text-[11px] font-bold uppercase tracking-[0.6px] text-[var(--fg-5D7380)]">
                  <tr>
                    <th className="px-5 py-3">{tr('When')}</th>
                    <th className="px-3 py-3">{tr('Actor')}</th>
                    <th className="px-3 py-3">{tr('Category & Action')}</th>
                    <th className="px-3 py-3">{tr('Entity')}</th>
                    <th className="px-5 py-3">{tr('Source IP')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--bd-EDF2F1)]">
                  {visibleRows.map(({ entry, category, matchedUser }) => {
                    const meta = CAT_META[category]
                    const roleText = matchedUser
                      ? matchedUser.role === 'ADMIN'
                        ? tr('Administrator')
                        : `${tr('Inspector')} · ${matchedUser.county ?? ''}`
                      : tr('System / External')
                    const highImpact = /revok|suspend|lock|rotat|disabled/i.test(entry.action)
                    const loop = isLoopback(entry.ip)
                    return (
                      <tr key={entry.id} className="align-top transition-colors hover:bg-[var(--bg-F7FAF9)]">
                        <td className="whitespace-nowrap px-5 py-3">
                          <div className="font-semibold text-[var(--fg-173B57)]">{fmtTime(entry.at)}</div>
                          <div className="mt-0.5 text-[11.5px] text-[var(--fg-7C909B)]">{ago(entry.at)}</div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3">
                          <div className="flex items-center gap-2.5">
                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--bg-DDE7EA)] font-[Lexend] text-[11px] font-bold text-[var(--fg-173B57)]">
                              {initialsOf(entry.actor)}
                            </span>
                            <div>
                              <div className="font-semibold text-[var(--fg-173B57)]">{entry.actor}</div>
                              <div className="text-[11px] text-[var(--fg-7C909B)]">{roleText}</div>
                            </div>
                          </div>
                        </td>
                        <td className="max-w-[440px] px-3 py-3">
                          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-[2px] text-[10.5px] font-bold uppercase tracking-[0.4px] ${meta.cls}`}>
                            {meta.icon}
                            {tr(meta.label)}
                          </span>
                          <div className={`mt-1.5 leading-snug ${highImpact ? 'font-semibold text-[var(--fg-A3340B)]' : 'text-[var(--fg-3D5563)]'}`}>
                            {tr(entry.action)}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3">
                          <span className="inline-flex items-center rounded-[7px] border border-[var(--bd-E1E8E6)] bg-[var(--bg-F7FAF9)] px-2 py-1 text-[11.5px] font-semibold text-[var(--fg-3D5563)]">
                            {tr(entry.entity)}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3">
                          <span className="inline-flex items-center gap-1.5 rounded-[7px] bg-[var(--bg-EAF1F2)] px-2 py-1 font-mono text-[11.5px] text-[var(--fg-5D7380)]">
                            {loop ? <Server size={12} /> : <Globe size={12} />}
                            {loop ? 'localhost' : entry.ip}
                          </span>
                          {loop && (
                            <div className="mt-0.5 font-mono text-[10.5px] text-[var(--fg-98AAB3)]">{entry.ip}</div>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--bd-EDF2F1)] px-5 py-3 text-[12.5px] text-[var(--fg-5D7380)]">
                <span>{tr('Page {p} of {n}', { p: safePage, n: totalPages })}</span>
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
