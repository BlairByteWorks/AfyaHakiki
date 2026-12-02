import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  Building2,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  FlaskConical,
  Loader2,
  Pill,
  Plus,
  Search,
  ShieldCheck,
  Stethoscope,
  X,
} from 'lucide-react'
import { StaffShell, useStaff } from './StaffShell'
import {
  FACILITY_CATEGORIES,
  addFacility,
  credentialOf,
  allocateRegistration,
  statusResult,
  useStore,
  type FacilityCategory,
} from '../store'
import { COUNTIES, county as countyInfo, countyBounds, isWithinCountyBounds, round3 } from '../lib/geo'
import { go } from '../router'
import { Btn, Card, Empty, FacilityThumb, Field, MapView, StatusChip, fmtDate, inputCls, resultChip } from '../ui'
import { t as tr } from '../i18n'

const DEFAULT_LEVEL_BY_CATEGORY: Record<FacilityCategory, number> = {
  Hospital: 4,
  'Health Centre': 3,
  'Nursing Home': 3,
  Dispensary: 2,
  'Medical Clinic': 2,
  'Dental Clinic': 2,
  Pharmacy: 0,
  Laboratory: 0,
  'Radiology Centre': 0,
}

const ALLOWED_LEVELS_BY_CATEGORY: Record<FacilityCategory, readonly number[]> = {
  Hospital: [4, 5, 6],
  'Health Centre': [3],
  'Nursing Home': [3],
  Dispensary: [2],
  'Medical Clinic': [2],
  'Dental Clinic': [2],
  Pharmacy: [0],
  Laboratory: [0],
  'Radiology Centre': [0],
}

function AddFacilityDialog({ onClose }: { onClose: () => void }) {
  const user = useStaff()!
  const initialCategory: FacilityCategory = 'Hospital'
  const initialCounty = 'Nairobi'
  const initialCenter = countyInfo(initialCounty)

  const [name, setName] = useState('')
  const [category, setCategory] = useState<FacilityCategory>(initialCategory)
  const [county, setCounty] = useState(initialCounty)
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [numberAttempt, setNumberAttempt] = useState(0)
  const [level, setLevel] = useState<number>(DEFAULT_LEVEL_BY_CATEGORY[initialCategory])
  const [ownership, setOwnership] = useState<'Public' | 'Private' | 'Faith-based'>('Public')
  const [lat, setLat] = useState(() => String(initialCenter.lat))
  const [lng, setLng] = useState(() => String(initialCenter.lng))
  const [photo, setPhoto] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    setCode('')
    allocateRegistration('F', county).then((number) => { if (active) { setCode(number); setErr('') } })
      .catch((error) => { if (active) setErr(error.message) })
    return () => { active = false }
  }, [county, numberAttempt])

  function onCategoryChange(nextCat: FacilityCategory) {
    setCategory(nextCat)
    setLevel(DEFAULT_LEVEL_BY_CATEGORY[nextCat])
  }

  function onCountyChange(nextCounty: string) {
    const center = countyInfo(nextCounty)
    setCounty(nextCounty)
    setCode('')
    setLat(String(center.lat))
    setLng(String(center.lng))
  }

  const bounds = countyBounds(county)
  const parsedLat = Number(lat)
  const parsedLng = Number(lng)
  const hasCoords = lat.trim() !== '' && lng.trim() !== '' && !Number.isNaN(parsedLat) && !Number.isNaN(parsedLng)
  const validCoords = hasCoords && isWithinCountyBounds(county, parsedLat, parsedLng)
  const outOfRange = hasCoords && !validCoords
  const isComplete = name.trim().length >= 3 && Boolean(code) && Boolean(county) && validCoords

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!isComplete) return
    setBusy(true)
    const id = await addFacility(
      {
        name: name.trim(),
        code,
        category,
        level,
        ownership,
        county,
        photo: photo.trim() || undefined,
        lat: round3(parsedLat),
        lng: round3(parsedLng),
        status: 'ACTIVE',
        licenceExpiry: new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10),
      },
      user.name
    )
    setBusy(false)
    if (id) go(`/staff/facilities/${id}`)
  }

  const levelOptions = ALLOWED_LEVELS_BY_CATEGORY[category]

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/50 p-4" onClick={onClose}>
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="my-6 grid w-full max-w-[560px] gap-3.5 rounded-[18px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--bd-EDF2F1)] pb-3">
          <div>
            <h2 className="font-[Lexend] text-[19px] font-extrabold">{tr('Register & Verify Facility')}</h2>
            <p className="text-[12px] text-[var(--fg-7C909B)]">
              {tr('Registers health premises and issues a signed ECDSA P-256 QR credential.')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Close')}
            className="rounded-full p-1.5 text-[var(--fg-7C909B)] hover:bg-[var(--bg-F2F6F7)]"
          >
            <X size={18} />
          </button>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label={tr('Facility name *')}>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputCls}
              placeholder={tr('e.g. Westlands Community Hospital')}
            />
          </Field>

          <Field label={tr('Category *')}>
            <select
              required
              value={category}
              onChange={(e) => onCategoryChange(e.target.value as FacilityCategory)}
              className={inputCls}
            >
              {FACILITY_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {tr(c)}
                </option>
              ))}
            </select>
          </Field>

          <Field label={tr('County *')}>
            <select required value={county} onChange={(e) => onCountyChange(e.target.value)} className={inputCls}>
              {COUNTIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>

          <Field label={tr('Facility code *')} hint={tr('Unique code for {county}', { county })}>
            <input required readOnly value={code} className={inputCls + ' bg-[var(--bg-F7FAF9)] font-mono text-[13px] font-bold'} />
          </Field>

          <Field label={tr('KEPH Level *')}>
            <select
              required
              value={level}
              onChange={(e) => setLevel(Number(e.target.value))}
              className={inputCls}
            >
              {levelOptions.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl === 0 ? tr('Not tiered (Stand-alone unit)') : tr('Level {n}', { n: lvl })}
                </option>
              ))}
            </select>
          </Field>

          <Field label={tr('Ownership *')}>
            <select
              required
              value={ownership}
              onChange={(e) => setOwnership(e.target.value as 'Public' | 'Private' | 'Faith-based')}
              className={inputCls}
            >
              <option value="Public">{tr('Public')}</option>
              <option value="Private">{tr('Private')}</option>
              <option value="Faith-based">{tr('Faith-based')}</option>
            </select>
          </Field>

          <Field
            label={tr('Latitude *')}
            hint={tr('{county} range: {min} to {max}', { county, min: bounds.latMin, max: bounds.latMax })}
          >
            <input
              required
              type="number"
              step="0.001"
              min={bounds.latMin}
              max={bounds.latMax}
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              className={inputCls + ' font-mono text-[13px]'}
            />
          </Field>

          <Field
            label={tr('Longitude *')}
            hint={tr('{county} range: {min} to {max}', { county, min: bounds.lngMin, max: bounds.lngMax })}
          >
            <input
              required
              type="number"
              step="0.001"
              min={bounds.lngMin}
              max={bounds.lngMax}
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              className={inputCls + ' font-mono text-[13px]'}
            />
          </Field>
        </div>

        <Field label={tr('Facility photograph URL (optional)')}>
          <div className="flex items-center gap-3">
            <FacilityThumb src={photo.trim()} name={name || tr('Facility')} size={40} rounded="rounded-[10px]" />
            <input
              type="url"
              value={photo}
              onChange={(e) => setPhoto(e.target.value)}
              className={inputCls}
              placeholder="https://images.unsplash.com/photo-..."
            />
          </div>
        </Field>

        {outOfRange && (
          <p role="alert" className="rounded-[10px] bg-[var(--bg-FDECE6)] px-3 py-2 text-[12.5px] font-semibold text-[var(--fg-A3340B)]">
            {tr('Coordinates must stay within {county} County (lat {latMin} to {latMax}, lng {lngMin} to {lngMax}).', {
              county,
              latMin: bounds.latMin,
              latMax: bounds.latMax,
              lngMin: bounds.lngMin,
              lngMax: bounds.lngMax,
            })}
          </p>
        )}

        <p className="text-xs text-[var(--fg-7C909B)]">{tr('Pre-filled with {county} headquarters; adjust within the county range to match the actual premises.', { county })}</p>
        {err && <p role="alert" className="text-red-600">{tr(err)} <button type="button" onClick={() => setNumberAttempt((n) => n + 1)} className="underline">{tr('Retry')}</button></p>}
        <Btn type="submit" disabled={busy || !isComplete} full className="mt-1 py-3">
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
          {tr('Register facility & issue signed credential')}
        </Btn>
      </form>
    </div>
  )
}

function facilityCategoryColor(category: FacilityCategory): string {
  if (category === 'Hospital' || category === 'Nursing Home') return '#0B2545'
  if (category === 'Pharmacy' || category === 'Laboratory' || category === 'Radiology Centre') return '#1D84DB'
  return '#E3A13B'
}

function facilityCategoryIcon(category: FacilityCategory): React.ReactNode {
  if (category === 'Pharmacy') return <Pill size={14} />
  if (category === 'Laboratory') return <FlaskConical size={14} />
  if (category === 'Radiology Centre') return <Activity size={14} />
  if (category === 'Medical Clinic' || category === 'Dental Clinic') return <Stethoscope size={14} />
  return <Building2 size={14} />
}

function kephTierLabel(category: FacilityCategory): string {
  const levels = ALLOWED_LEVELS_BY_CATEGORY[category]
  if (levels.length === 1 && levels[0] === 0) return 'Stand-alone unit'
  if (levels.length > 1) return `KEPH Level ${levels[0]}–${levels[levels.length - 1]}`
  return `KEPH Level ${levels[0]}`
}

type FacilityStatusFilter = '' | 'ACTIVE' | 'ATTENTION' | 'SUSPENDED' | 'EXPIRED' | 'REVOKED'

export default function Facilities({ path }: { path: string }) {
  const user = useStaff()
  const isAdmin = user?.role === 'ADMIN'
  const s = useStore((st) => st)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [cty, setCty] = useState('')
  const [st, setSt] = useState<FacilityStatusFilter>('')
  const [adding, setAdding] = useState(false)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  const scopedFacilities = useMemo(
    () =>
      s.facilities
        .map((f) => {
          const c = credentialOf(s, f.id)
          const live = c ? statusResult(c) : ('VALID' as const)
          return { f, c, live }
        })
        .filter(({ f }) => isAdmin || !user?.county || f.county === user.county),
    [s, isAdmin, user?.county]
  )

  const categoryCounts = useMemo(() => {
    const counts = Object.fromEntries(FACILITY_CATEGORIES.map((c) => [c, 0])) as Record<FacilityCategory, number>
    for (const item of scopedFacilities) counts[item.f.category] = (counts[item.f.category] ?? 0) + 1
    return counts
  }, [scopedFacilities])

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return scopedFacilities.filter(({ f, live }) => {
      if (term && !`${f.name} ${f.code} ${f.ownership}`.toLowerCase().includes(term)) return false
      if (cat && f.category !== cat) return false
      if (isAdmin && cty && f.county !== cty) return false
      if (st === 'ACTIVE' && live !== 'VALID') return false
      if (st === 'ATTENTION' && live === 'VALID') return false
      if ((st === 'SUSPENDED' || st === 'EXPIRED' || st === 'REVOKED') && live !== st) return false
      return true
    })
  }, [scopedFacilities, q, cat, cty, st, isAdmin])

  const groups = useMemo(() => {
    const byCat = new Map<FacilityCategory, typeof rows>()
    for (const item of rows) {
      const list = byCat.get(item.f.category)
      if (list) list.push(item)
      else byCat.set(item.f.category, [item])
    }
    return FACILITY_CATEGORIES.filter((c) => (byCat.get(c)?.length ?? 0) > 0).map((c) => ({
      category: c,
      items: byCat.get(c)!.slice().sort((a, b) => a.f.name.localeCompare(b.f.name)),
    }))
  }, [rows])

  const points = useMemo(
    () =>
      rows.map(({ f }) => ({
        lat: f.lat,
        lng: f.lng,
        color: facilityCategoryColor(f.category),
        radius: 6.5,
        label: `${f.name} (${tr(f.category)})`,
      })),
    [rows]
  )

  const totalCount = scopedFacilities.length
  const activeCount = scopedFacilities.filter((x) => x.live === 'VALID').length
  const attentionCount = totalCount - activeCount
  const activePct = totalCount > 0 ? Math.round((activeCount / totalCount) * 100) : 0
  const publicCount = scopedFacilities.filter((x) => x.f.ownership === 'Public').length
  const privateCount = scopedFacilities.filter((x) => x.f.ownership === 'Private').length
  const fbCount = scopedFacilities.filter((x) => x.f.ownership === 'Faith-based').length
  const representedCats = FACILITY_CATEGORIES.filter((c) => categoryCounts[c] > 0).length
  const visiblePillCats = FACILITY_CATEGORIES.filter((c) => categoryCounts[c] > 0)
  const hasFilters = Boolean(q.trim() || cat || cty || st)
  const allCollapsed = groups.length > 0 && groups.every((g) => collapsed[g.category])

  function toggleCategory(category: FacilityCategory) {
    setCollapsed((prev) => ({ ...prev, [category]: !prev[category] }))
  }

  function toggleCollapseAll() {
    if (allCollapsed) setCollapsed({})
    else setCollapsed(Object.fromEntries(groups.map((g) => [g.category, true])))
  }

  return (
    <StaffShell
      path={path}
      title={tr('Facility registry')}
      actions={
        isAdmin ? (
          <Btn onClick={() => setAdding(true)}>
            <Plus size={16} />
            {tr('Register facility')}
          </Btn>
        ) : undefined
      }
    >
      {/* Summary KPIs */}
      <div className="mb-5 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => {
            setCat('')
            setSt('')
          }}
          className={`rounded-[14px] border bg-[var(--surface)] p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgba(11,37,69,0.35)] ${
            !cat && !st
              ? 'border-[var(--bd-159F98)] ring-2 ring-[var(--bd-159F98)]'
              : 'border-[var(--bd-E1E8E6)] hover:border-[var(--bd-CBD8DC)]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[var(--fg-5D7380)]">{tr('Total facilities')}</span>
            <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[var(--bg-EAF1F2)] text-[var(--fg-173B57)]">
              <Building2 size={16} />
            </span>
          </div>
          <div className="mt-2 font-[Lexend] text-[28px] font-extrabold tracking-[-1px] tabular-nums">{totalCount}</div>
          <div className="text-[12px] text-[var(--fg-7C909B)]">
            {tr('{n} KMHFL categories', { n: representedCats })}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSt(st === 'ACTIVE' ? '' : 'ACTIVE')}
          className={`rounded-[14px] border bg-[var(--surface)] p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgba(11,37,69,0.35)] ${
            st === 'ACTIVE'
              ? 'border-[var(--bd-159F98)] ring-2 ring-[var(--bd-159F98)]'
              : 'border-[var(--bd-E1E8E6)] hover:border-[var(--bd-CBD8DC)]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[var(--fg-5D7380)]">{tr('Active licences')}</span>
            <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]">
              <ShieldCheck size={16} />
            </span>
          </div>
          <div className="mt-2 font-[Lexend] text-[28px] font-extrabold tracking-[-1px] tabular-nums">{activeCount}</div>
          <div className="text-[12px] text-[var(--fg-7C909B)]">{tr('{n}% active', { n: activePct })}</div>
        </button>

        <button
          type="button"
          onClick={() => setSt(st === 'ATTENTION' ? '' : 'ATTENTION')}
          className={`rounded-[14px] border bg-[var(--surface)] p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgba(11,37,69,0.35)] ${
            st === 'ATTENTION'
              ? 'border-[var(--bd-159F98)] ring-2 ring-[var(--bd-159F98)]'
              : attentionCount > 0
                ? 'border-[var(--bd-F3DDB3)] hover:border-[var(--fg-93600F)]'
                : 'border-[var(--bd-E1E8E6)] hover:border-[var(--bd-CBD8DC)]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[var(--fg-5D7380)]">{tr('Attention needed')}</span>
            <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[var(--bg-FDF3E1)] text-[var(--fg-93600F)]">
              <AlertTriangle size={16} />
            </span>
          </div>
          <div className="mt-2 font-[Lexend] text-[28px] font-extrabold tracking-[-1px] tabular-nums">{attentionCount}</div>
          <div className="text-[12px] text-[var(--fg-7C909B)]">{tr('Suspended, expired or revoked')}</div>
        </button>

        <div className="rounded-[14px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[var(--fg-5D7380)]">{tr('Ownership mix')}</span>
            <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]">
              <Stethoscope size={16} />
            </span>
          </div>
          <div className="mt-2 font-[Lexend] text-[28px] font-extrabold tracking-[-1px] tabular-nums">{publicCount}</div>
          <div className="text-[12px] text-[var(--fg-7C909B)]">
            {tr('Public')} · {privateCount} {tr('Private')} · {fbCount} {tr('Faith-based')}
          </div>
        </div>
      </div>

      {/* Unified Search, Filters & Category Strip */}
      <div className="mb-5 overflow-hidden rounded-[14px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)]">
        <div
          className={`grid gap-2.5 p-3.5 ${
            isAdmin ? 'md:grid-cols-[1fr_175px_165px_auto]' : 'md:grid-cols-[1fr_165px_auto]'
          }`}
        >
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--fg-98AAB3)]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={tr('Search name, facility code or ownership...')}
              className={inputCls + ' py-2 pl-9 text-[13px]'}
            />
          </div>

          {isAdmin && (
            <select
              value={cty}
              onChange={(e) => setCty(e.target.value)}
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
            value={st}
            onChange={(e) => setSt(e.target.value as FacilityStatusFilter)}
            className={inputCls + ' py-2 text-[13px]'}
            aria-label={tr('Status')}
          >
            <option value="">{tr('All statuses')}</option>
            <option value="ACTIVE">{tr('Active')}</option>
            <option value="SUSPENDED">{tr('Suspended')}</option>
            <option value="EXPIRED">{tr('Expired')}</option>
            <option value="REVOKED">{tr('Revoked')}</option>
            <option value="ATTENTION">{tr('Attention needed')}</option>
          </select>

          <div className="flex items-center gap-2 whitespace-nowrap">
            {groups.length > 1 && (
              <button
                type="button"
                onClick={toggleCollapseAll}
                className="inline-flex h-full items-center gap-1.5 rounded-[10px] border border-[var(--bd-CBD8DC)] bg-[var(--surface)] px-3 py-2 text-[12px] font-semibold text-[var(--fg-173B57)] hover:bg-[var(--bg-F2F6F7)]"
              >
                {allCollapsed ? <ChevronsUpDown size={13} /> : <ChevronsDownUp size={13} />}
                {allCollapsed ? tr('Expand all') : tr('Collapse all')}
              </button>
            )}
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setQ('')
                  setCat('')
                  setCty('')
                  setSt('')
                }}
                className="inline-flex items-center gap-1 rounded-[8px] px-2.5 py-2 text-[12px] font-semibold text-[var(--fg-159F98)] hover:bg-[var(--bg-EAF1F2)]"
              >
                <X size={13} />
                {tr('Clear')}
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--bd-EDF2F1)] bg-[var(--bg-F7FAF9)] px-3.5 py-2.5">
          <button
            type="button"
            onClick={() => setCat('')}
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
              cat === ''
                ? 'bg-[var(--bg-173B57)] text-white'
                : 'bg-[var(--surface)] text-[var(--fg-3D5563)] ring-1 ring-[var(--bd-E1E8E6)] hover:bg-[var(--bg-EAF1F2)]'
            }`}
          >
            <span>{tr('All categories')}</span>
            <span className="tabular-nums opacity-70">{totalCount}</span>
          </button>
          {visiblePillCats.map((c) => {
            const active = cat === c
            return (
              <button
                key={c}
                type="button"
                onClick={() => setCat(active ? '' : c)}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
                  active
                    ? 'bg-[var(--bg-173B57)] text-white'
                    : 'bg-[var(--surface)] text-[var(--fg-3D5563)] ring-1 ring-[var(--bd-E1E8E6)] hover:bg-[var(--bg-EAF1F2)]'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: active ? '#9CD4FF' : facilityCategoryColor(c) }}
                />
                <span>{tr(c)}</span>
                <span className="tabular-nums opacity-70">{categoryCounts[c]}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Category-Grouped Directory + Sticky Locations Map */}
      <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <div className="space-y-4">
          {groups.length === 0 ? (
            <Card>
              <Empty>{tr('No facilities match these filters.')}</Empty>
            </Card>
          ) : (
            groups.map(({ category, items }) => {
              const isCollapsed = Boolean(collapsed[category])
              const groupAttention = items.filter((x) => x.live !== 'VALID').length
              const dotColor = facilityCategoryColor(category)
              return (
                <Card key={category} className="overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleCategory(category)}
                    aria-expanded={!isCollapsed}
                    className="flex w-full items-center justify-between gap-3 border-b border-[var(--bd-EDF2F1)] bg-[var(--bg-F7FAF9)] px-5 py-3.5 text-left transition-colors hover:bg-[var(--bg-EAF1F2)]/60"
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className="grid h-7 w-7 place-items-center rounded-[7px] text-white"
                        style={{ backgroundColor: dotColor }}
                      >
                        {facilityCategoryIcon(category)}
                      </span>
                      <span className="font-[Lexend] text-[15px] font-bold text-[var(--fg-173B57)]">
                        {tr(category)}
                      </span>
                      <span className="rounded-[5px] border border-[var(--bd-CBD8DC)] bg-[var(--surface)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--fg-5D7380)]">
                        {tr(kephTierLabel(category))}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {groupAttention > 0 && (
                        <span className="rounded-full bg-[var(--bg-FDF3E1)] px-2.5 py-[2px] text-[11px] font-bold text-[var(--fg-93600F)]">
                          {groupAttention} {tr('attention')}
                        </span>
                      )}
                      <span className="rounded-full bg-[var(--bg-173B57)] px-2.5 py-[2px] text-[11.5px] font-bold text-white tabular-nums">
                        {items.length}
                      </span>
                      <ChevronDown
                        size={16}
                        className={`text-[var(--fg-7C909B)] transition-transform ${isCollapsed ? '-rotate-90' : ''}`}
                      />
                    </div>
                  </button>

                  {!isCollapsed && (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[580px] text-left text-[13.5px]">
                        <thead className="border-b border-[var(--bd-EDF2F1)] text-[11px] font-bold uppercase tracking-[0.5px] text-[var(--fg-7C909B)]">
                          <tr>
                            <th className="px-5 py-2.5">{tr('Facility')}</th>
                            <th className="px-3 py-2.5">{tr('County')}</th>
                            <th className="px-3 py-2.5">{tr('Status')}</th>
                            <th className="px-3 py-2.5">{tr('Expiry')}</th>
                            <th className="w-10 px-4 py-2.5" />
                          </tr>
                        </thead>
                        <tbody>
                          {items.map(({ f, c }) => {
                            const r = c ? resultChip(statusResult(c)) : 'VERIFIED'
                            return (
                              <tr
                                key={f.id}
                                onClick={() => go(`/staff/facilities/${f.id}`)}
                                className="cursor-pointer border-t border-[var(--bd-EDF2F1)] transition-colors hover:bg-[var(--bg-F7FAF9)]"
                              >
                                <td className="px-5 py-3">
                                  <div className="flex items-center gap-3">
                                    <FacilityThumb src={f.photo} name={f.name} size={36} rounded="rounded-[9px]" />
                                    <div>
                                      <span className="block font-semibold text-[var(--fg-173B57)]">{f.name}</span>
                                      <span className="block font-mono text-[11.5px] text-[var(--fg-7C909B)]">
                                        {f.code}
                                        {f.level ? ` · ${tr('Level {n}', { n: f.level })}` : ''} · {tr(f.ownership)}
                                      </span>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-3 py-3 text-[var(--fg-3D5563)]">{f.county}</td>
                                <td className="px-3 py-3">
                                  <StatusChip s={r === 'VERIFIED' ? 'ACTIVE' : (r as 'SUSPENDED')} />
                                </td>
                                <td className="whitespace-nowrap px-3 py-3">
                                  {r === 'REVOKED' ? '—' : fmtDate(f.licenceExpiry)}
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <ChevronRight size={18} className="inline text-[var(--fg-98AAB3)]" />
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Card>
              )
            })
          )}
        </div>

        <Card
          className="xl:sticky xl:top-24 xl:self-start"
          title={tr('Registered locations')}
          action={
            <span className="flex flex-wrap gap-2.5 text-[11px] text-[var(--fg-5D7380)]">
              <span className="inline-flex items-center gap-1">
                <i className="h-2 w-2 rounded-full bg-[#0B2545]" />
                {tr('Inpatient')}
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2 w-2 rounded-full bg-[#E3A13B]" />
                {tr('Primary / Clinic')}
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2 w-2 rounded-full bg-[#1D84DB]" />
                {tr('Pharmacy / Lab')}
              </span>
            </span>
          }
        >
          <div className="p-4">
            <MapView
              points={points}
              className="h-[460px]"
              fitTo={isAdmin && !cty && !cat && !q && !st ? 'kenya' : points.length ? 'points' : 'kenya'}
            />
            <p className="mt-2 text-[11.5px] text-[var(--fg-7C909B)]">
              {tr('These GPS points are the reference for location-mismatch detection (R = {r} km).', {
                r: s.thresholds.radiusKm,
              })}
            </p>
          </div>
        </Card>
      </div>

      {adding && <AddFacilityDialog onClose={() => setAdding(false)} />}
    </StaffShell>
  )
}
