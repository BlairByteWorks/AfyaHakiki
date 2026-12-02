import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Clock3,
  ImageUp,
  Loader2,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { StaffShell, useStaff } from './StaffShell'
import {
  PRACTITIONER_CATEGORIES,
  REG_PREFIX,
  SPECIALTIES_BY_CATEGORY,
  addPractitioner,
  credentialOf,
  allocateRegistration,
  statusResult,
  useStore,
  type PractitionerCategory,
} from '../store'
import { COUNTIES } from '../lib/geo'
import { go } from '../router'
import { Avatar, Btn, Card, CatTag, Empty, Field, StatusChip, fmtDate, inputCls, resultChip } from '../ui'
import { t as tr } from '../i18n'

const CATS: readonly PractitionerCategory[] = PRACTITIONER_CATEGORIES

function AddDialog({ onClose }: { onClose: () => void }) {
  const user = useStaff()!
  const s = useStore((st) => st)
  const facilities = s.facilities
  const initialCategory = CATS[0]
  const initialCounty = 'Nairobi'
  const initialCountyFacs = facilities.filter((fac) => fac.county === initialCounty)

  const [name, setName] = useState('')
  const [category, setCategory] = useState<PractitionerCategory>(initialCategory)
  const [regNo, setRegNo] = useState('')
  const [numberAttempt, setNumberAttempt] = useState(0)
  const [specialty, setSpecialty] = useState<string>(SPECIALTIES_BY_CATEGORY[initialCategory][0])
  const [selectedCounties, setSelectedCounties] = useState<string[]>([initialCounty])
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>(
    initialCountyFacs[0] ? [initialCountyFacs[0].id] : []
  )
  const [photo, setPhoto] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    setRegNo('')
    allocateRegistration('P', category).then((number) => { if (active) { setRegNo(number); setErr('') } })
      .catch((error) => { if (active) setErr(error.message) })
    return () => { active = false }
  }, [category, numberAttempt])

  const specialties = SPECIALTIES_BY_CATEGORY[category]
  const countyFacilities = useMemo(
    () => selectedCounties.flatMap((cty) => facilities.filter((fac) => fac.county === cty)),
    [facilities, selectedCounties]
  )

  function onCategoryChange(nextCat: PractitionerCategory) {
    setCategory(nextCat)
    setRegNo('')
    setSpecialty(SPECIALTIES_BY_CATEGORY[nextCat][0])
  }

  function syncFacilitiesForCounties(nextCounties: string[], preferredCounty?: string) {
    const allowed = nextCounties.flatMap((cty) => facilities.filter((fac) => fac.county === cty))
    setSelectedFacilities((prev) => {
      const kept = prev.filter((fid) => allowed.some((f) => f.id === fid))
      if (kept.length > 0) return kept
      const preferred = preferredCounty ? allowed.find((f) => f.county === preferredCounty) : undefined
      const first = preferred ?? allowed[0]
      return first ? [first.id] : []
    })
  }

  function updateCountyAt(index: number, nextCounty: string) {
    const next = [...selectedCounties]
    next[index] = nextCounty
    const deduped = Array.from(new Set(next))
    setSelectedCounties(deduped)
    syncFacilitiesForCounties(deduped, nextCounty)
  }

  function addAnotherCountySlot() {
    if (selectedCounties.length >= 3) return
    const candidate = COUNTIES.find((c) => !selectedCounties.includes(c.name))
    if (!candidate) return
    const nextCounties = [...selectedCounties, candidate.name]
    setSelectedCounties(nextCounties)
  }

  function removeCountySlot(index: number) {
    if (selectedCounties.length <= 1) return
    const nextCounties = selectedCounties.filter((_, i) => i !== index)
    setSelectedCounties(nextCounties)
    syncFacilitiesForCounties(nextCounties)
  }

  function updateFacilityAt(index: number, facId: string) {
    setSelectedFacilities((prev) => {
      const next = [...prev]
      next[index] = facId
      return Array.from(new Set(next))
    })
  }

  function addAnotherFacilitySlot() {
    if (selectedFacilities.length >= 3) return
    const coveredCounties = new Set(
      selectedFacilities.map((fid) => facilities.find((f) => f.id === fid)?.county).filter(Boolean)
    )
    const uncoveredCountyFac = countyFacilities.find(
      (f) => !coveredCounties.has(f.county) && !selectedFacilities.includes(f.id)
    )
    const unusedInCounty = countyFacilities.find((f) => !selectedFacilities.includes(f.id))
    const fallback = facilities.find((f) => !selectedFacilities.includes(f.id))
    const candidate = uncoveredCountyFac ?? unusedInCounty ?? fallback
    if (candidate) setSelectedFacilities([...selectedFacilities, candidate.id])
  }

  function removeFacilitySlot(index: number) {
    if (selectedFacilities.length <= 1) return
    setSelectedFacilities((prev) => prev.filter((_, i) => i !== index))
  }

  function handlePhotoUpload(file: File) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 1048576) {
      setErr('Please upload a PNG, JPEG, or WebP photograph no larger than 1 MB.'); return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhoto(reader.result)
        setErr('')
      }
    }
    reader.readAsDataURL(file)
  }

  const regExists = s.practitioners.some((p) => p.regNo.toUpperCase() === regNo.trim().toUpperCase())
  const isComplete =
    name.trim().length >= 3 &&
    Boolean(category) &&
    regNo.trim().length >= 4 &&
    !regExists &&
    Boolean(specialty) &&
    selectedCounties.length >= 1 &&
    selectedFacilities.length >= 1 &&
    photo.trim().length > 0

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!isComplete) {
      setErr(
        regExists
          ? 'That registration number has already been issued.'
          : 'All fields — including a verified practitioner photograph and at least one facility — are mandatory before issuing a signed credential.'
      )
      return
    }
    setErr('')
    setBusy(true)
    const facilityCounties = selectedFacilities
      .map((fid) => facilities.find((f) => f.id === fid)?.county)
      .filter((c): c is string => Boolean(c))
    const allCounties = Array.from(new Set([...selectedCounties, ...facilityCounties])).slice(0, 3)
    const id = await addPractitioner(
      {
        name: name.trim(),
        regNo: regNo.trim(),
        category,
        specialty,
        county: allCounties[0],
        counties: allCounties,
        facilityIds: selectedFacilities,
        photo: photo.trim(),
        status: 'ACTIVE',
        licenceExpiry: new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10),
      },
      user.name
    )
    setBusy(false)
    if (id) go(`/staff/practitioners/${id}`)
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/50 p-4" onClick={onClose}>
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="my-6 grid w-full max-w-[600px] gap-3.5 rounded-[18px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--bd-EDF2F1)] pb-3">
          <div>
            <h2 className="font-[Lexend] text-[19px] font-extrabold">{tr('Verify & Register Practitioner')}</h2>
            <p className="text-[12px] text-[var(--fg-7C909B)]">
              {tr('All fields are mandatory. Issues an ECDSA P-256 signed QR credential.')}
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
          {/* 1. Full name */}
          <Field label={tr('Full name *')}>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputCls}
              placeholder={tr('e.g. Dr. Jane Wanjiku Mutua')}
            />
          </Field>

          {/* 2. Category */}
          <Field label={tr('Category *')}>
            <select
              required
              value={category}
              onChange={(e) => onCategoryChange(e.target.value as PractitionerCategory)}
              className={inputCls}
            >
              {CATS.map((c) => (
                <option key={c} value={c}>
                  {tr(c)}
                </option>
              ))}
            </select>
          </Field>

          {/* 3. Auto-generated unique Registration Number */}
          <Field label={tr('Registration number *')} hint={tr('Unique unissued number for {cat}', { cat: category })}>
            <input
              required
              readOnly
              value={regNo}
              className={inputCls + ' bg-[var(--bg-F7FAF9)] font-mono text-[13px] font-bold'}
            />
          </Field>

          {/* 4. Specialty dropdown based on Category */}
          <Field label={tr('Specialty *')}>
            <select
              required
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className={inputCls}
            >
              {specialties.map((sp) => (
                <option key={sp} value={sp}>
                  {tr(sp)}
                </option>
              ))}
            </select>
          </Field>

          {/* 5. Photo status preview */}
          <div className="flex items-center gap-3 rounded-[12px] border border-[var(--bd-E1E8E6)] bg-[var(--bg-F7FAF9)] px-3.5 py-2 sm:col-span-2">
            {photo ? (
              <Avatar src={photo} name={name || 'Practitioner'} size={46} />
            ) : (
              <span className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full bg-[var(--bg-DDE7EA)] text-[11px] font-bold text-[var(--fg-5D7380)]">
                PHOTO
              </span>
            )}
            <div className="min-w-0 flex-1">
              <span className="block text-[12px] font-bold text-[var(--fg-173B57)]">
                {photo ? tr('Photograph attached') : tr('Photograph required *')}
              </span>
              <label className="mt-1 inline-flex cursor-pointer items-center gap-1.5 rounded-[7px] bg-[var(--bg-173B57)] px-2.5 py-1 text-[11.5px] font-semibold text-white hover:bg-[var(--bg-0F2C43)]">
                <ImageUp size={13} />
                {tr('Upload photo')}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handlePhotoUpload(e.target.files[0])}
                />
              </label>
            </div>
          </div>
        </div>

        {/* Photo URL input alternative (mandatory either via upload or URL) */}
        <Field label={tr('Verified photograph URL (or use Upload photo above) *')}>
          <input
            required
            value={photo}
            onChange={(e) => {
              setPhoto(e.target.value)
              if (err) setErr('')
            }}
            className={inputCls}
            placeholder="https://images.unsplash.com/..."
          />
        </Field>

        {/* 6. Counties of practice (1 to 3 counties) */}
        <div className="rounded-[12px] border border-[var(--bd-E1E8E6)] bg-[var(--bg-F7FAF9)] p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-bold text-[var(--fg-173B57)]">
              {tr('Counties of practice (up to 3) *')}
            </span>
            {selectedCounties.length < 3 && (
              <button
                type="button"
                onClick={addAnotherCountySlot}
                className="inline-flex items-center gap-1 text-[12px] font-bold text-[var(--fg-159F98)] hover:underline"
              >
                <Plus size={14} />
                {tr('Add another county')}
              </button>
            )}
          </div>

          <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
            {selectedCounties.map((cty, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <select
                  required
                  value={cty}
                  onChange={(e) => updateCountyAt(idx, e.target.value)}
                  className={inputCls + ' py-2 text-[13px]'}
                  aria-label={`${tr('County *')} ${idx + 1}`}
                >
                  {COUNTIES.map((c) => (
                    <option key={c.name} value={c.name} disabled={selectedCounties.includes(c.name) && c.name !== cty}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {selectedCounties.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeCountySlot(idx)}
                    className="rounded-[8px] p-2 text-[var(--fg-C2410C)] hover:bg-[var(--bg-FDECE6)]"
                    aria-label={tr('Remove county')}
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 7. Practises at (1 to 3 hospitals/facilities across all selected counties) */}
        <div className="rounded-[12px] border border-[var(--bd-E1E8E6)] bg-[var(--bg-F7FAF9)] p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-bold text-[var(--fg-173B57)]">
              {tr('Practises at (Facilities in {county} · up to 3) *', { county: selectedCounties.join(', ') })}
            </span>
            {selectedFacilities.length < 3 && countyFacilities.length > selectedFacilities.length && (
              <button
                type="button"
                onClick={addAnotherFacilitySlot}
                className="inline-flex items-center gap-1 text-[12px] font-bold text-[var(--fg-159F98)] hover:underline"
              >
                <Plus size={14} />
                {tr('Add another facility')}
              </button>
            )}
          </div>

          <div className="mt-2.5 grid gap-2">
            {selectedFacilities.map((facId, idx) => {
              const options = countyFacilities.length > 0 ? countyFacilities : facilities
              return (
                <div key={idx} className="flex items-center gap-2">
                  <select
                    required
                    value={facId}
                    onChange={(e) => updateFacilityAt(idx, e.target.value)}
                    className={inputCls + ' py-2 text-[13px]'}
                  >
                    {options.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name} ({tr(x.category)}
                        {x.level ? ` · Level ${x.level}` : ''} · {x.county})
                      </option>
                    ))}
                  </select>
                  {selectedFacilities.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeFacilitySlot(idx)}
                      className="rounded-[8px] p-2 text-[var(--fg-C2410C)] hover:bg-[var(--bg-FDECE6)]"
                      aria-label={tr('Remove facility')}
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {err && (
          <p role="alert" className="rounded-[10px] bg-[var(--bg-FDECE6)] px-3 py-2 text-[12.5px] font-semibold text-[var(--fg-A3340B)]">
            {tr(err)} <button type="button" onClick={() => setNumberAttempt((n) => n + 1)} className="underline">{tr('Retry number allocation')}</button>
          </p>
        )}

        <Btn type="submit" disabled={busy || !isComplete} full className="py-3">
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
          {tr('Verify practitioner & issue signed credential')}
        </Btn>
      </form>
    </div>
  )
}

type StatusFilter = '' | 'ACTIVE' | 'ATTENTION' | 'EXPIRING' | 'SUSPENDED' | 'EXPIRED' | 'REVOKED'

export default function Practitioners({ path }: { path: string }) {
  const user = useStaff()
  const isAdmin = user?.role === 'ADMIN'
  const s = useStore((st) => st)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [cty, setCty] = useState('')
  const [st, setSt] = useState<StatusFilter>('')
  const [adding, setAdding] = useState(false)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  const scopedPractitioners = useMemo(() => {
    const now = Date.now()
    return s.practitioners
      .map((p) => {
        const c = credentialOf(s, p.id)
        const live = c ? statusResult(c) : ('VALID' as const)
        const pCounties = p.counties && p.counties.length > 0 ? p.counties : [p.county]
        const daysLeft = Math.ceil((new Date(p.licenceExpiry).getTime() - now) / 86400000)
        return { p, c, live, pCounties, daysLeft }
      })
      .filter(({ pCounties }) => isAdmin || !user?.county || pCounties.includes(user.county))
  }, [s, isAdmin, user?.county])

  const categoryCounts = useMemo(() => {
    const counts = Object.fromEntries(CATS.map((c) => [c, 0])) as Record<PractitionerCategory, number>
    for (const item of scopedPractitioners) counts[item.p.category] = (counts[item.p.category] ?? 0) + 1
    return counts
  }, [scopedPractitioners])

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return scopedPractitioners.filter(({ p, live, pCounties, daysLeft }) => {
      if (term && !`${p.name} ${p.regNo} ${p.specialty}`.toLowerCase().includes(term)) return false
      if (cat && p.category !== cat) return false
      if (isAdmin && cty && !pCounties.includes(cty)) return false
      if (st === 'ACTIVE' && live !== 'VALID') return false
      if (st === 'ATTENTION' && live === 'VALID') return false
      if (st === 'EXPIRING' && !(live === 'VALID' && daysLeft >= 0 && daysLeft <= 90)) return false
      if ((st === 'SUSPENDED' || st === 'EXPIRED' || st === 'REVOKED') && live !== st) return false
      return true
    })
  }, [scopedPractitioners, q, cat, cty, st, isAdmin])

  const groups = useMemo(() => {
    const byCat = new Map<PractitionerCategory, typeof rows>()
    for (const item of rows) {
      const list = byCat.get(item.p.category)
      if (list) list.push(item)
      else byCat.set(item.p.category, [item])
    }
    return CATS.filter((c) => (byCat.get(c)?.length ?? 0) > 0).map((c) => ({
      category: c,
      items: byCat.get(c)!.slice().sort((a, b) => a.p.name.localeCompare(b.p.name)),
    }))
  }, [rows])

  const totalCount = scopedPractitioners.length
  const activeCount = scopedPractitioners.filter((x) => x.live === 'VALID').length
  const suspendedCount = scopedPractitioners.filter((x) => x.live === 'SUSPENDED').length
  const expiredCount = scopedPractitioners.filter((x) => x.live === 'EXPIRED').length
  const revokedCount = scopedPractitioners.filter((x) => x.live === 'REVOKED').length
  const attentionCount = suspendedCount + expiredCount + revokedCount
  const expiringSoonCount = scopedPractitioners.filter(
    (x) => x.live === 'VALID' && x.daysLeft >= 0 && x.daysLeft <= 90
  ).length
  const activePct = totalCount > 0 ? Math.round((activeCount / totalCount) * 100) : 0
  const representedCadres = CATS.filter((c) => categoryCounts[c] > 0).length
  const visiblePillCats = isAdmin ? CATS : CATS.filter((c) => categoryCounts[c] > 0)
  const hasFilters = Boolean(q.trim() || cat || cty || st)
  const allCollapsed = groups.length > 0 && groups.every((g) => collapsed[g.category])

  function toggleCategory(category: PractitionerCategory) {
    setCollapsed((prev) => ({ ...prev, [category]: !prev[category] }))
  }

  function toggleCollapseAll() {
    if (allCollapsed) setCollapsed({})
    else setCollapsed(Object.fromEntries(groups.map((g) => [g.category, true])))
  }

  return (
    <StaffShell
      path={path}
      title={tr('Practitioner registry')}
      actions={
        isAdmin ? (
          <Btn onClick={() => setAdding(true)}>
            <Plus size={16} />
            {tr('Register practitioner')}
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
            <span className="text-[12.5px] font-semibold text-[var(--fg-5D7380)]">{tr('Total practitioners')}</span>
            <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[var(--bg-EAF1F2)] text-[var(--fg-173B57)]">
              <Users size={16} />
            </span>
          </div>
          <div className="mt-2 font-[Lexend] text-[28px] font-extrabold tracking-[-1px] tabular-nums">{totalCount}</div>
          <div className="text-[12px] text-[var(--fg-7C909B)]">
            {tr('{n} cadres represented', { n: representedCadres })}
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
          <div className="text-[12px] text-[var(--fg-7C909B)]">
            {suspendedCount} {tr('suspended')} · {expiredCount} {tr('expired')} · {revokedCount} {tr('revoked')}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSt(st === 'EXPIRING' ? '' : 'EXPIRING')}
          className={`rounded-[14px] border bg-[var(--surface)] p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgba(11,37,69,0.35)] ${
            st === 'EXPIRING'
              ? 'border-[var(--bd-159F98)] ring-2 ring-[var(--bd-159F98)]'
              : 'border-[var(--bd-E1E8E6)] hover:border-[var(--bd-CBD8DC)]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[var(--fg-5D7380)]">{tr('Expiring ≤ 90d')}</span>
            <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[var(--bg-EAF1F2)] text-[var(--fg-173B57)]">
              <Clock3 size={16} />
            </span>
          </div>
          <div className="mt-2 font-[Lexend] text-[28px] font-extrabold tracking-[-1px] tabular-nums">
            {expiringSoonCount}
          </div>
          <div className="text-[12px] text-[var(--fg-7C909B)]">{tr('Upcoming renewals')}</div>
        </button>
      </div>

      {/* Unified Search, Filters & Cadre Strip */}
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
              placeholder={tr('Search name, specialty or registration number...')}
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
            onChange={(e) => setSt(e.target.value as StatusFilter)}
            className={inputCls + ' py-2 text-[13px]'}
            aria-label={tr('Status')}
          >
            <option value="">{tr('All statuses')}</option>
            <option value="ACTIVE">{tr('Active')}</option>
            <option value="SUSPENDED">{tr('Suspended')}</option>
            <option value="EXPIRED">{tr('Expired')}</option>
            <option value="REVOKED">{tr('Revoked')}</option>
            <option value="ATTENTION">{tr('Attention needed')}</option>
            <option value="EXPIRING">{tr('Expiring ≤ 90d')}</option>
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
            <span>{tr('All cadres')}</span>
            <span className="tabular-nums opacity-70">{totalCount}</span>
          </button>
          {visiblePillCats.map((c) => {
            const count = categoryCounts[c]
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
                <span>{tr(c)}</span>
                <span className="tabular-nums opacity-70">{count}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Category-Grouped Cards */}
      {groups.length === 0 ? (
        <Card>
          <Empty>{tr('No practitioners match these filters.')}</Empty>
        </Card>
      ) : (
        <div className="space-y-4">
          {groups.map(({ category, items }) => {
            const isCollapsed = Boolean(collapsed[category])
            const groupAttention = items.filter((x) => x.live !== 'VALID').length
            return (
              <Card key={category} className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleCategory(category)}
                  aria-expanded={!isCollapsed}
                  className="flex w-full items-center justify-between gap-3 border-b border-[var(--bd-EDF2F1)] bg-[var(--bg-F7FAF9)] px-5 py-3.5 text-left transition-colors hover:bg-[var(--bg-EAF1F2)]/60"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-[5px] border border-[var(--bd-173B57)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--fg-173B57)]">
                      {REG_PREFIX[category]}
                    </span>
                    <span className="font-[Lexend] text-[15px] font-bold text-[var(--fg-173B57)]">
                      {tr(category)}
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
                    <table className="w-full min-w-[700px] text-left text-[13.5px]">
                      <thead className="border-b border-[var(--bd-EDF2F1)] text-[11px] font-bold uppercase tracking-[0.5px] text-[var(--fg-7C909B)]">
                        <tr>
                          <th className="px-5 py-2.5">{tr('Practitioner')}</th>
                          <th className="px-3 py-2.5">{tr('Reg. no.')}</th>
                          <th className="px-3 py-2.5">{tr('County')}</th>
                          <th className="px-3 py-2.5">{tr('Status')}</th>
                          <th className="px-3 py-2.5">{tr('Expiry')}</th>
                          <th className="w-10 px-4 py-2.5" />
                        </tr>
                      </thead>
                      <tbody>
                        {items.map(({ p, c, pCounties, daysLeft }) => {
                          const r = c ? resultChip(statusResult(c)) : 'VERIFIED'
                          const isSoon = r === 'VERIFIED' && daysLeft >= 0 && daysLeft <= 90
                          return (
                            <tr
                              key={p.id}
                              onClick={() => go(`/staff/practitioners/${p.id}`)}
                              className="cursor-pointer border-t border-[var(--bd-EDF2F1)] transition-colors hover:bg-[var(--bg-F7FAF9)]"
                            >
                              <td className="px-5 py-3">
                                <span className="flex items-center gap-3">
                                  <Avatar src={p.photo} name={p.name} size={38} />
                                  <span>
                                    <span className="block font-semibold text-[var(--fg-173B57)]">{p.name}</span>
                                    <span className="block text-[12px] text-[var(--fg-7C909B)]">{tr(p.specialty)}</span>
                                  </span>
                                </span>
                              </td>
                              <td className="px-3 py-3 font-mono text-[12.5px] text-[var(--fg-3D5563)]">{p.regNo}</td>
                              <td className="px-3 py-3 text-[var(--fg-3D5563)]">{pCounties.join(', ')}</td>
                              <td className="px-3 py-3">
                                <StatusChip s={r === 'VERIFIED' ? 'ACTIVE' : (r as 'SUSPENDED')} />
                              </td>
                              <td className="whitespace-nowrap px-3 py-3">
                                {r === 'REVOKED' ? (
                                  '—'
                                ) : (
                                  <span className={isSoon ? 'font-semibold text-[var(--fg-93600F)]' : ''}>
                                    {fmtDate(p.licenceExpiry)}
                                  </span>
                                )}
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
          })}
        </div>
      )}

      {adding && <AddDialog onClose={() => setAdding(false)} />}
    </StaffShell>
  )
}
