import { useEffect, useState } from 'react'
import { Building2, ChevronRight, Info, Loader2, MapPin, MapPinOff, QrCode, Search as SearchIcon, ShieldCheck, UserRound, X } from 'lucide-react'
import { PortalShell } from './PortalShell'
import { resetLocation, resolveLocationForCheck, useLocationConsent } from './location'
import { LocationConsentModal } from './LocationConsentModal'
import { FACILITY_CATEGORIES, PRACTITIONER_CATEGORIES, verifyManual, type Located } from '../store'
import useRegistrySearch from '../useRegistrySearch'
import { COUNTIES } from '../lib/geo'
import { go, href, useHashPath } from '../router'
import { Avatar, CatTag, FacilityThumb, Mark, inputCls } from '../ui'
import { t as tr } from '../i18n'
import { useTheme } from '../theme'

const P_CATS: readonly string[] = PRACTITIONER_CATEGORIES
const F_CATS: readonly string[] = FACILITY_CATEGORIES

export default function Search() {
  const dark = useTheme() === 'dark'
  const hashPath = useHashPath()
  const params = new URLSearchParams(hashPath.split('?')[1] ?? '')
  const urlTab = params.get('tab') === 'F' ? 'F' : 'P'
  const urlQ = params.get('q') ?? ''

  const [tab, setTab] = useState<'P' | 'F'>(urlTab)
  const [q, setQ] = useState(urlQ)
  const [cat, setCat] = useState('')
  const [cty, setCty] = useState('')
  const [busy, setBusy] = useState('')
  const [pendingId, setPendingId] = useState('')
  const [showLocModal, setShowLocModal] = useState(false)
  const consent = useLocationConsent()

  useEffect(() => {
    setTab(urlTab)
    setCat('')
  }, [urlTab])

  useEffect(() => {
    if (urlQ) setQ(urlQ)
  }, [urlQ])

  const term = q.trim().toLowerCase()
  const ok = term.length >= 3

  const search = useRegistrySearch(q, tab, cat, cty)
  const results = search.items.map((r) => ({
    id: r.credentialId,
    name: r.name,
    regNo: r.regNo,
    category: r.category,
    county: r.county,
    counties: r.counties,
    photo: r.photoUrl,
    code: r.facilityCode,
    level: r.level,
  }))

  async function runVerify(credentialId: string, loc: Located) {
    setBusy(credentialId)
    const id = await verifyManual(credentialId, loc)
    setBusy('')
    if (id) go(`/result/${id}`)
  }

  async function open(credentialId: string) {
    if (consent.mode !== 'granted') {
      setPendingId(credentialId)
      return
    }
    const loc = await resolveLocationForCheck()
    if (!loc) {
      setPendingId(credentialId)
      return
    }
    await runVerify(credentialId, loc)
  }

  const categories = tab === 'P' ? P_CATS : F_CATS
  const hasFilters = Boolean(cat || cty)

  return (
    <PortalShell wide title={tr('Search the registry')}>
      {/* Navy Hero Header Band */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#091D36] via-[#0D2B4F] to-[#133D70] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#56B2F8]/14 blur-3xl"
        />

        <div className="relative mx-auto max-w-[980px] px-5 pb-24 pt-10 sm:px-8 sm:pt-12">
          <div className="relative z-10 max-w-[600px]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11.5px] font-bold text-[#9CD4FF]">
              <ShieldCheck size={14} />
              {tr('National Digital Health Registry')}
            </span>
            <h1 className="mt-3 font-[Lexend] text-[30px] font-extrabold leading-tight tracking-[-0.8px] sm:text-[38px]">
              {tr('Search the Registry')}
            </h1>
            <p className="mt-1.5 text-[15px] leading-relaxed text-white/85">
              {tr('Look up any licensed medical practitioner or registered health facility across Kenya.')}
            </p>
          </div>
        </div>
      </section>

      {/* Light Body Wrapper with Subtle Right-Side Brand Symbol */}
      <div className="relative">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className={`absolute -bottom-12 -right-8 select-none sm:-right-4 lg:right-0 xl:right-6 ${
              dark ? 'opacity-[0.03]' : 'opacity-[0.035]'
            }`}
          >
            <Mark size={470} inverse={dark} strokeWidth={15} />
          </div>
        </div>

        {/* Centered Overlapping Search & Filter Card + Results */}
        <div className="relative z-10 mx-auto -mt-14 max-w-[980px] px-5 pb-16 sm:px-8">
          <div className="rounded-[22px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-5 shadow-[0_24px_60px_-24px_rgba(11,37,69,0.28)] sm:p-6">
            {/* Segmented Switch */}
            <div className="grid grid-cols-2 rounded-[14px] bg-[var(--bg-EAF1F2)] p-1.5 text-[14px] font-bold">
              {(['P', 'F'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTab(t)
                    setCat('')
                  }}
                  className={`flex items-center justify-center gap-2 rounded-[10px] py-2.5 transition-all ${
                    tab === t
                      ? 'bg-[var(--bg-173B57)] text-white shadow-sm'
                      : 'text-[var(--fg-5D7380)] hover:text-[var(--fg-173B57)]'
                  }`}
                >
                  {t === 'P' ? (
                    <>
                      <UserRound size={16} />
                      {tr('Practitioner')}
                    </>
                  ) : (
                    <>
                      <Building2 size={16} />
                      {tr('Facility')}
                    </>
                  )}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="relative mt-4">
              <SearchIcon size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--fg-7C909B)]" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={tab === 'P' ? tr('Name or registration number') : tr('Facility name or code')}
                className={inputCls + ' py-3.5 pl-11 pr-10 text-[15px]'}
              />
              {q && (
                <button
                  type="button"
                  onClick={() => setQ('')}
                  aria-label={tr('Clear search')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[var(--fg-7C909B)] hover:bg-[var(--bg-EAF1F2)] hover:text-[var(--fg-173B57)]"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {/* Side-by-Side Filters Row */}
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <select value={cat} onChange={(e) => setCat(e.target.value)} className={inputCls + ' py-2.5 text-[13.5px]'}>
                <option value="">{tr('All categories')}</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {tr(c)}
                  </option>
                ))}
              </select>

              <select value={cty} onChange={(e) => setCty(e.target.value)} className={inputCls + ' py-2.5 text-[13.5px]'}>
                <option value="">{tr('All counties')}</option>
                {COUNTIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--bd-EDF2F1)] pt-2.5 text-[12.5px]">
              <div className="flex flex-wrap items-center gap-2 text-[var(--fg-5D7380)]">
                {consent.mode === 'granted' ? (
                  <>
                    <MapPin size={14} className="shrink-0 text-[var(--fg-0E6F69)]" />
                    <span>
                      {consent.loc?.county
                        ? tr('Location shared ({county})', { county: consent.loc.county })
                        : tr('Location shared (~110 m)')}
                    </span>
                    <button
                      type="button"
                      onClick={resetLocation}
                      className="font-semibold text-[var(--fg-159F98)] hover:underline"
                    >
                      {tr('Turn off')}
                    </button>
                  </>
                ) : (
                  <>
                    <MapPinOff size={14} className="shrink-0 text-[var(--fg-7C909B)]" />
                    <span>{tr('Location prompt will appear when you select a record')}</span>
                    <button
                      type="button"
                      onClick={() => setShowLocModal(true)}
                      className="font-semibold text-[var(--fg-159F98)] hover:underline"
                    >
                      {tr('Share now')}
                    </button>
                  </>
                )}
              </div>
              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setCat('')
                    setCty('')
                  }}
                  className="font-semibold text-[var(--fg-159F98)] hover:underline"
                >
                  {tr('Clear filters')}
                </button>
              )}
            </div>
          </div>

          {/* Guidance Cards or Live Search Results */}
          <div className="mt-6">
            {!ok ? (
              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-tl-[26px] rounded-tr-[14px] rounded-br-[26px] rounded-bl-[14px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5">
                  <span className="grid h-10 w-10 place-items-center rounded-[11px] bg-[var(--bg-E3F5F2)] text-[var(--fg-159F98)]">
                    <ShieldCheck size={20} />
                  </span>
                  <h2 className="mt-3.5 font-[Lexend] text-[15.5px] font-bold text-[var(--fg-173B57)]">
                    {tr('Real-time licence status')}
                  </h2>
                  <p className="mt-1 text-[13px] leading-relaxed text-[var(--fg-5D7380)]">
                    {tr('Verify whether a practitioner or facility holds an active, suspended, expired, or revoked licence.')}
                  </p>
                </div>

                <div className="rounded-tl-[26px] rounded-tr-[14px] rounded-br-[26px] rounded-bl-[14px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5">
                  <span className="grid h-10 w-10 place-items-center rounded-[11px] bg-[var(--bg-E3F5F2)] text-[var(--fg-159F98)]">
                    {tab === 'P' ? <UserRound size={20} /> : <Building2 size={20} />}
                  </span>
                  <h2 className="mt-3.5 font-[Lexend] text-[15.5px] font-bold text-[var(--fg-173B57)]">
                    {tr('Identity & premises check')}
                  </h2>
                  <p className="mt-1 text-[13px] leading-relaxed text-[var(--fg-5D7380)]">
                    {tr("Confirm the practitioner's verified portrait, specialty, and authorised facilities across all 47 counties.")}
                  </p>
                </div>

                <div
                  className={`flex flex-col rounded-tl-[26px] rounded-tr-[14px] rounded-br-[26px] rounded-bl-[14px] border p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 ${
                    dark
                      ? 'border-[#5EB6FA]/25 bg-[#102742]'
                      : 'border-[#1D84DB]/20 bg-[#EDF6FE]'
                  }`}
                >
                  <span className="grid h-10 w-10 place-items-center rounded-[11px] bg-[var(--surface)] text-[var(--fg-159F98)] shadow-xs">
                    <QrCode size={20} />
                  </span>
                  <h2 className="mt-3.5 font-[Lexend] text-[15.5px] font-bold text-[var(--fg-173B57)]">
                    {tr('Have a printed certificate?')}
                  </h2>
                  <p className="mt-1 text-[13px] leading-relaxed text-[var(--fg-5D7380)]">
                    {tr("Scan the certificate's QR code to verify its regulator ECDSA digital signature.")}
                  </p>
                  <a
                    href={href('/scan')}
                    className="mt-3 inline-flex items-center gap-1 text-[13px] font-bold text-[var(--fg-159F98)] hover:underline"
                  >
                    {tr('Scan a QR Certificate')} →
                  </a>
                </div>
              </div>
            ) : search.loading ? (
              <div className="flex items-center justify-center gap-2.5 rounded-[18px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] px-5 py-10 text-[14px] font-medium text-[var(--fg-5D7380)] shadow-sm">
                <Loader2 size={18} className="animate-spin text-[var(--fg-159F98)]" />
                {tr('Searching live registry…')}
              </div>
            ) : search.error ? (
              <div role="alert" className="rounded-[18px] border border-[var(--bd-F6CDBF)] bg-[var(--bg-FDECE6)] px-5 py-4 text-[14px] text-[var(--fg-A3340B)] shadow-sm">
                {tr(search.error)}{' '}
                <button type="button" onClick={search.retry} className="font-bold underline">
                  {tr('Retry')}
                </button>
              </div>
            ) : results.length === 0 ? (
              <div className="rounded-[18px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] px-5 py-8 text-center text-[14px] text-[var(--fg-5D7380)] shadow-sm">
                {tr(
                  tab === 'P'
                    ? 'No registered practitioner matches “{q}”. If someone is presenting themselves under this name,'
                    : 'No registered facility matches “{q}”. If someone is presenting themselves under this name,',
                  { q }
                )}{' '}
                <a href="#/report" className="font-semibold text-[var(--fg-C2410C)] underline">
                  {tr('report a concern')}
                </a>
                .
              </div>
            ) : (
              <>
                <div className="mb-3 flex items-center justify-between text-[12.5px] font-medium text-[var(--fg-7C909B)]">
                  <span>{tr('{n} matching records (showing up to 10)', { n: results.length })}</span>
                </div>
                <ul className="grid gap-3 md:grid-cols-2">
                  {tab === 'P'
                    ? results.map((p) => (
                        <li key={p.id}>
                          <button
                            type="button"
                            onClick={() => open(p.id)}
                            disabled={busy === p.id}
                            className="flex w-full items-center gap-3.5 rounded-[16px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-[var(--bd-159F98)] hover:shadow-md disabled:opacity-60"
                          >
                            <Avatar src={p.photo} name={p.name} size={54} />
                            <span className="min-w-0 flex-1">
                              <CatTag t={p.category} />
                              <span className="mt-1 block truncate font-[Lexend] text-[15.5px] font-bold text-[var(--fg-173B57)]">
                                {p.name}
                              </span>
                              <span className="block truncate text-[12.5px] text-[var(--fg-5D7380)]">
                                <span className="font-mono">{p.regNo}</span> ·{' '}
                                {(p.counties && p.counties.length > 0 ? p.counties : [p.county]).join(', ')}
                              </span>
                            </span>
                            {busy === p.id ? (
                              <Loader2 size={18} className="shrink-0 animate-spin text-[var(--fg-159F98)]" />
                            ) : (
                              <ChevronRight size={18} className="shrink-0 text-[var(--fg-98AAB3)]" />
                            )}
                          </button>
                        </li>
                      ))
                    : results.map((f) => (
                        <li key={f.id}>
                          <button
                            type="button"
                            onClick={() => open(f.id)}
                            disabled={busy === f.id}
                            className="flex w-full items-center gap-3.5 rounded-[16px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-[var(--bd-159F98)] hover:shadow-md disabled:opacity-60"
                          >
                            <FacilityThumb src={f.photo} name={f.name} size={54} rounded="rounded-[13px]" />
                            <span className="min-w-0 flex-1">
                              <CatTag t={f.category} />
                              <span className="mt-1 block truncate font-[Lexend] text-[15.5px] font-bold text-[var(--fg-173B57)]">
                                {f.name}
                              </span>
                              <span className="block truncate text-[12.5px] text-[var(--fg-5D7380)]">
                                <span className="font-mono">{f.code}</span>
                                {f.level ? ` · ${tr('Level {n}', { n: f.level })}` : ''} · {f.county}
                              </span>
                            </span>
                            {busy === f.id ? (
                              <Loader2 size={18} className="shrink-0 animate-spin text-[var(--fg-159F98)]" />
                            ) : (
                              <ChevronRight size={18} className="shrink-0 text-[var(--fg-98AAB3)]" />
                            )}
                          </button>
                        </li>
                      ))}
                </ul>
                <p className="mt-5 flex items-start gap-2.5 rounded-[14px] border border-[var(--bd-E1E8E6)] bg-[var(--bg-F2F6F7)] p-3.5 text-[12.5px] leading-relaxed text-[var(--fg-5D7380)]">
                  <Info size={16} className="mt-0.5 shrink-0 text-[var(--fg-159F98)]" />
                  <span>
                    {tr('Search results show live registry status, without checking a certificate signature. Scan the QR code on the certificate for cryptographic proof.')}
                  </span>
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {(pendingId || showLocModal) && (
        <LocationConsentModal
          onCancel={() => {
            setPendingId('')
            setShowLocModal(false)
          }}
          onResolved={(loc) => {
            const id = pendingId
            setPendingId('')
            setShowLocModal(false)
            if (id) void runVerify(id, loc)
          }}
        />
      )}
    </PortalShell>
  )
}
