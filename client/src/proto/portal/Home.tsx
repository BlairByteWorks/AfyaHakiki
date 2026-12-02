import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { AlertTriangle, ArrowRight, Building2, CheckCircle2, ChevronRight, Fingerprint, Flag, MapPin, MapPinned, QrCode, Search, ShieldAlert, ShieldCheck, UserRound, X } from 'lucide-react'
import { PortalShell } from './PortalShell'
import { verifyManual, type Located } from '../store'
import useRegistrySearch from '../useRegistrySearch'
import { resetLocation, resolveLocationForCheck, useLocationConsent } from './location'
import { LocationConsentModal } from './LocationConsentModal'
import { go, href } from '../router'
import { Avatar, FacilityThumb, StatusChip } from '../ui'
import { t as tr } from '../i18n'
import { useTheme } from '../theme'

type SearchKind = 'P' | 'F'

const SLIDE_DURATION_MS = 7000

const SMOOTH_SLOT_TRANSITION =
  'left 950ms cubic-bezier(0.22, 1, 0.36, 1), top 950ms cubic-bezier(0.22, 1, 0.36, 1), width 950ms cubic-bezier(0.22, 1, 0.36, 1), height 950ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 950ms cubic-bezier(0.22, 1, 0.36, 1), transform 950ms cubic-bezier(0.22, 1, 0.36, 1), opacity 750ms ease'

const HERO_SLIDES = [
  { src: '/hero/hero-4.jpg', pos: 'object-[72%_center]', label: 'QR Certificate Verification' },
  { src: '/hero/hero-2.jpg', pos: 'object-[100%_30%]', label: 'Licensed Practitioners' },
  { src: '/hero/national-hospital.jpg', pos: 'object-center', label: 'Accredited Hospitals' },
  { src: '/hero/hero-5.jpg', pos: 'object-[76%_center]', label: 'Diagnostic Laboratories' },
  { src: '/hero/hero-3.jpg', pos: 'object-[72%_center]', label: 'Trusted Patient Care' },
] as const

export default function Home() {
  const dark = useTheme() === 'dark'
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<SearchKind>('P')
  const [busy, setBusy] = useState('')
  const [pendingId, setPendingId] = useState('')
  const [slideIndex, setSlideIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  const remainingRef = useRef(SLIDE_DURATION_MS)
  const startedAtRef = useRef(0)
  const manualSelectRef = useRef(false)
  const consent = useLocationConsent()
  const term = query.trim().toLowerCase()
  const ready = term.length >= 3

  const selectSlide = (idx: number) => {
    if (idx === slideIndex) return
    manualSelectRef.current = true
    remainingRef.current = SLIDE_DURATION_MS
    setSlideIndex(idx)
  }

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReducedMotion(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (reducedMotion || paused) return
    manualSelectRef.current = false
    let fired = false
    startedAtRef.current = Date.now()
    const delay = remainingRef.current > 0 ? remainingRef.current : SLIDE_DURATION_MS
    const timer = window.setTimeout(() => {
      fired = true
      remainingRef.current = SLIDE_DURATION_MS
      setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length)
    }, delay)
    return () => {
      window.clearTimeout(timer)
      if (!fired && !manualSelectRef.current) {
        remainingRef.current = Math.max(50, delay - (Date.now() - startedAtRef.current))
      }
    }
  }, [slideIndex, paused, reducedMotion])

  const search = useRegistrySearch(query, kind)
  const matches = search.items.slice(0, 4).map((r) => ({ id: r.credentialId, name: r.name, detail: `${tr(r.category)} · ${r.county}`, photo: r.photoUrl || '' }))
  async function runVerify(credentialId: string, loc: Located) {
    setBusy(credentialId)
    const scanId = await verifyManual(credentialId, loc)
    setBusy('')
    if (scanId) go(`/result/${scanId}`)
  }

  async function openMatch(credentialId: string) {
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

  return (
    <PortalShell wide overlay overlayTone={dark ? 'dark' : 'light'}>
      {/* Split Airy Hero with Staggered 3-Frame Clinical Gallery */}
      <section
        className={`relative overflow-hidden ${dark
          ? 'bg-gradient-to-br from-[#08121A] via-[#0B1D2E] to-[#0E273F] text-white'
          : 'bg-gradient-to-br from-[#F7FAF9] via-[#F2F8FC] to-[#E6F1FA] text-[#0B2545]'
          }`}
      >
        {/* Subtle ambient radial accents */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -right-24 top-10 h-[440px] w-[440px] rounded-full blur-3xl ${dark ? 'bg-[#1D84DB]/15' : 'bg-[#56B2F8]/20'
            }`}
        />

        <div className="relative w-full px-6 pb-14 pt-28 sm:px-10 md:pb-20 md:pt-32 lg:px-14 xl:px-16">
          <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,5.5fr)_minmax(0,6.5fr)] lg:gap-6 xl:gap-8">
            {/* Left Column: Headline, Primary Scan CTA & Live Search */}
            <div className="order-2 min-w-0 lg:order-1">
              <h1 className="font-[Lexend] text-[36px] font-extrabold leading-[1.06] tracking-[-0.035em] sm:text-[48px] lg:text-[clamp(40px,3.85vw,58px)]">
                <span className="block lg:whitespace-nowrap">
                  {tr('Know Your ')}
                  <a
                    href={href('/search?tab=P')}
                    className={dark ? 'text-[#5EB6FA] transition-colors hover:text-white' : 'text-[#1D84DB] transition-colors hover:text-[#0B2545]'}
                  >
                    {tr('Practitioner')}
                  </a>
                  {tr('.')}
                </span>
                <span className="block lg:whitespace-nowrap">
                  {tr('Verify Your ')}
                  <a
                    href={href('/search?tab=F')}
                    className={dark ? 'text-[#9CD4FF] transition-colors hover:text-white' : 'text-[#2B95EC] transition-colors hover:text-[#0B2545]'}
                  >
                    {tr('Facility')}
                  </a>
                  {tr('!')}
                </span>
              </h1>

              <p className={`mt-4 max-w-[580px] text-[16.5px] leading-relaxed md:text-[18px] ${dark ? 'text-white/80' : 'text-[#3D5563]'}`}>
                {tr('Verify the licence of a medical practitioner or health facility before you trust them. Scan a signed QR certificate first for cryptographic proof, or search the national registry.')}
              </p>

              {/* First & Boldest Choice: Scan a QR Certificate */}
              <div className="mt-7 max-w-[580px]">
                <a
                  href={href('/scan')}
                  className={`group flex w-full items-center justify-between gap-4 rounded-[18px] px-5 py-4 transition-all hover:-translate-y-0.5 sm:px-6 sm:py-4.5 ${dark
                    ? 'bg-[#56B2F8] text-[#0B2545] shadow-[0_18px_40px_-12px_rgba(86,178,248,0.45)] ring-2 ring-white/25 hover:bg-white'
                    : 'bg-[#0B2545] text-white shadow-[0_18px_40px_-14px_rgba(11,37,69,0.42)] hover:bg-[#133863]'
                    }`}
                >
                  <span className="flex items-center gap-4">
                    <span
                      className={`grid h-12 w-12 shrink-0 place-items-center rounded-[13px] sm:h-13 sm:w-13 ${dark ? 'bg-[#0B2545] text-[#56B2F8]' : 'bg-[#56B2F8] text-[#0B2545]'
                        }`}
                    >
                      <QrCode size={25} />
                    </span>
                    <span>
                      <span className="block font-[Lexend] text-[18px] font-extrabold tracking-[-0.3px] sm:text-[20px]">
                        {tr('Scan a QR Certificate')}
                      </span>
                      <span className={`block text-[13px] font-semibold ${dark ? 'text-[#0B2545]/80' : 'text-white/75'}`}>
                        {tr('Recommended · Instant ECDSA digital signature & live licence check')}
                      </span>
                    </span>
                  </span>
                  <ArrowRight size={22} className="shrink-0 transition-transform group-hover:translate-x-1" />
                </a>
              </div>

              {/* Secondary Choice: Quick Registry Search */}
              <div className="mt-4 max-w-[580px] rounded-[20px] border border-[var(--bd-CBD8DC)]/75 bg-[var(--surface)] p-3 text-[var(--fg-173B57)] shadow-[0_18px_42px_-18px_rgba(11,37,69,0.16)]">
                <div className="flex gap-1 rounded-[12px] bg-[var(--bg-EAF1F2)] p-1">
                  <button
                    type="button"
                    onClick={() => setKind('P')}
                    className={`flex flex-1 items-center justify-center gap-2 rounded-[9px] px-3 py-2 text-[13px] font-bold transition-colors ${kind === 'P' ? 'bg-[var(--surface)] text-[var(--fg-173B57)] shadow-sm' : 'text-[var(--fg-5D7380)]'
                      }`}
                  >
                    <UserRound size={15} />
                    {tr('Practitioner')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setKind('F')}
                    className={`flex flex-1 items-center justify-center gap-2 rounded-[9px] px-3 py-2 text-[13px] font-bold transition-colors ${kind === 'F' ? 'bg-[var(--surface)] text-[var(--fg-173B57)] shadow-sm' : 'text-[var(--fg-5D7380)]'
                      }`}
                  >
                    <Building2 size={15} />
                    {tr('Facility')}
                  </button>
                </div>

                <div className="relative mt-2">
                  <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--fg-7C909B)] sm:left-4" />
                  <input
                    id="home-search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && query.trim().length > 0) {
                        e.preventDefault()
                        go(`/search?tab=${kind}&q=${encodeURIComponent(query.trim())}`)
                      } else if (e.key === 'Escape') {
                        setQuery('')
                      }
                    }}
                    placeholder={
                      kind === 'P'
                        ? tr('Enter practitioner name or registration number')
                        : tr('Enter the facility name or code')
                    }
                    className="w-full rounded-[12px] border border-[var(--bd-CBD8DC)] bg-[var(--surface)] py-3.5 pl-10 pr-10 text-[13px] font-medium text-[var(--fg-173B57)] outline-none transition placeholder:text-[var(--fg-7C909B)] focus:border-[var(--bd-159F98)] focus:ring-4 focus:ring-[var(--bd-159F98)]/15 sm:pl-12 sm:pr-11 sm:text-[14px]"
                  />
                  {query.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label={tr('Clear search')}
                      className="absolute right-3 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-[var(--fg-7C909B)] transition-colors hover:bg-[var(--bg-EAF1F2)] hover:text-[var(--fg-173B57)]"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>

                {ready && (
                  <div className="mt-2 overflow-hidden rounded-[12px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)]">
                    {search.loading ? (
                      <p className="p-4 text-sm">{tr('Searching live registry…')}</p>
                    ) : search.error ? (
                      <div role="alert" className="p-4 text-sm text-red-600">
                        {tr(search.error)}{' '}
                        <button onClick={search.retry} className="underline">
                          {tr('Retry')}
                        </button>
                      </div>
                    ) : matches.length > 0 ? (
                      matches.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          disabled={Boolean(busy)}
                          onClick={() => openMatch(item.id)}
                          className="flex w-full items-center gap-3 border-b border-[var(--bd-EDF2F1)] px-3.5 py-3 text-left last:border-0 hover:bg-[var(--bg-F2F6F7)] disabled:opacity-60"
                        >
                          {kind === 'P' ? (
                            <Avatar src={item.photo} name={item.name} size={34} />
                          ) : (
                            <FacilityThumb src={item.photo} name={item.name} size={34} rounded="rounded-full" />
                          )}
                          <span className="min-w-0 flex-1">
                            <b className="block truncate text-[13.5px] text-[var(--fg-173B57)]">{item.name}</b>
                            <span className="block truncate text-[12px] text-[var(--fg-5D7380)]">{item.detail}</span>
                          </span>
                          <ChevronRight size={17} className="text-[var(--fg-159F98)]" />
                        </button>
                      ))
                    ) : (
                      <p className="px-4 py-3 text-[13px] text-[var(--fg-5D7380)]">
                        {tr('No matching registry record. Try a different spelling or open the full search registry.')}
                      </p>
                    )}
                    {consent.mode === 'granted' && (
                      <div className="flex items-center justify-between gap-2 border-t border-[var(--bd-EDF2F1)] bg-[var(--bg-F7FAF9)] px-3.5 py-2 text-[11.5px] text-[var(--fg-5D7380)]">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin size={12} className="text-[var(--fg-0E6F69)]" />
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
                      </div>
                    )}
                    <a
                      href={href(`/search?tab=${kind}&q=${encodeURIComponent(query)}`)}
                      className="flex items-center justify-between border-t border-[var(--bd-EDF2F1)] bg-[var(--bg-F7FAF9)] px-3.5 py-2.5 text-[12.5px] font-bold text-[var(--fg-0E6F69)] hover:bg-[var(--bg-E3F5F2)]"
                    >
                      {tr('Open full search registry')} <ArrowRight size={15} />
                    </a>
                  </div>
                )}
                {!ready && query.length > 0 && (
                  <p className="px-2 pt-2 text-[11.5px] text-[var(--fg-5D7380)]">
                    {tr('Keep typing — results appear after 3 characters.')}
                  </p>
                )}
              </div>

              <div className={`mt-5 flex flex-wrap items-center gap-4 text-[12.5px] font-medium ${dark ? 'text-white/75' : 'text-[#556D84]'}`}>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 size={15} className={dark ? 'text-[#5EB6FA]' : 'text-[#1D84DB]'} />
                  {tr('Free public service')}
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 size={15} className={dark ? 'text-[#5EB6FA]' : 'text-[#1D84DB]'} />
                  {tr('No account required')}
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 size={15} className={dark ? 'text-[#5EB6FA]' : 'text-[#1D84DB]'} />
                  {tr('Privacy-preserving')}
                </span>
              </div>
            </div>

            {/* Right Column: Larger Sculpted 3-Frame Clinical Bento Showcase */}
            <div className="order-1 min-w-0 lg:order-2">
              <div
                onMouseEnter={() => setPaused(true)}
                onMouseLeave={() => setPaused(false)}
                onFocus={() => setPaused(true)}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false)
                }}
                className="relative mx-auto max-w-[740px] lg:max-w-none"
              >
                <div className="relative h-[360px] w-full overflow-hidden [--hero-gap:16px] sm:h-[480px] sm:[--hero-gap:20px] lg:h-[540px] xl:h-[570px]">
                  {HERO_SLIDES.map((slide, idx) => {
                    const offset = (idx - slideIndex + HERO_SLIDES.length) % HERO_SLIDES.length
                    const isPreview = offset === 1 || offset === 2
                    let slotStyle: CSSProperties
                    if (offset === 0) {
                      slotStyle = {
                        left: '0%',
                        top: '0%',
                        width: 'calc(60% - var(--hero-gap) / 2)',
                        height: '100%',
                        borderRadius: '110px 24px 110px 24px',
                        opacity: 1,
                        transform: 'translate3d(0, 0, 0) scale(1)',
                        zIndex: 30,
                        pointerEvents: 'none',
                      }
                    } else if (offset === 1) {
                      slotStyle = {
                        left: 'calc(60% + var(--hero-gap) / 2)',
                        top: '0%',
                        width: 'calc(40% - var(--hero-gap) / 2)',
                        height: 'calc(50% - var(--hero-gap) / 2)',
                        borderRadius: '96px 96px 68px 20px',
                        opacity: 1,
                        transform: 'translate3d(0, 0, 0) scale(1)',
                        zIndex: 25,
                        pointerEvents: 'auto',
                      }
                    } else if (offset === 2) {
                      slotStyle = {
                        left: 'calc(60% + var(--hero-gap) / 2)',
                        top: 'calc(50% + var(--hero-gap) / 2)',
                        width: 'calc(40% - var(--hero-gap) / 2)',
                        height: 'calc(50% - var(--hero-gap) / 2)',
                        borderRadius: '68px 20px 96px 96px',
                        opacity: 1,
                        transform: 'translate3d(0, 0, 0) scale(1)',
                        zIndex: 20,
                        pointerEvents: 'auto',
                      }
                    } else if (offset === 3) {
                      slotStyle = {
                        left: 'calc(60% + var(--hero-gap) / 2)',
                        top: 'calc(50% + var(--hero-gap) / 2)',
                        width: 'calc(40% - var(--hero-gap) / 2)',
                        height: 'calc(50% - var(--hero-gap) / 2)',
                        borderRadius: '68px 20px 96px 96px',
                        opacity: 0,
                        transform: 'translate3d(0, 28%, 0) scale(0.92)',
                        zIndex: 5,
                        pointerEvents: 'none',
                      }
                    } else {
                      slotStyle = {
                        left: '0%',
                        top: '0%',
                        width: 'calc(60% - var(--hero-gap) / 2)',
                        height: '100%',
                        borderRadius: '110px 24px 110px 24px',
                        opacity: 0,
                        transform: 'translate3d(-14%, 0, 0) scale(0.94)',
                        zIndex: 10,
                        pointerEvents: 'none',
                      }
                    }
                    const captionPos =
                      offset === 2
                        ? 'bottom-4 inset-x-6 text-center'
                        : 'bottom-3 left-4 right-10 text-left'
                    return (
                      <button
                        key={slide.src}
                        type="button"
                        onClick={isPreview ? () => selectSlide(idx) : undefined}
                        tabIndex={isPreview ? 0 : -1}
                        aria-hidden={!isPreview}
                        aria-label={tr(slide.label)}
                        style={{
                          ...slotStyle,
                          transition: reducedMotion || offset === 3 ? 'none' : SMOOTH_SLOT_TRANSITION,
                        }}
                        className={`group absolute overflow-hidden bg-[#0B2545] text-left ring-1 ring-[#1D84DB]/15 ${offset === 0
                          ? 'shadow-[0_24px_56px_-18px_rgba(11,37,69,0.3)]'
                          : 'shadow-[0_16px_38px_-16px_rgba(11,37,69,0.28)]'
                          }`}
                      >
                        <img
                          src={slide.src}
                          alt={tr(slide.label)}
                          className={`h-full w-full object-cover transition-transform duration-500 ${isPreview ? 'group-hover:scale-105' : ''
                            } ${slide.pos}`}
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0B2545]/85 via-[#0B2545]/30 to-transparent"
                        />
                        <span
                          className={`absolute ${captionPos} block truncate text-[12px] font-bold text-white/95 transition-opacity duration-500 ${isPreview ? 'opacity-100' : 'opacity-0'
                            }`}
                        >
                          {tr(slide.label)}
                        </span>
                      </button>
                    )
                  })}

                  {/* Pinned HUD anchored to Main Left Spotlight */}
                  <div className="pointer-events-none absolute left-0 top-0 z-40 h-full w-[calc(60%-var(--hero-gap)/2)]">
                    <div className="pointer-events-auto absolute bottom-5 left-5 right-8 flex flex-col gap-2.5 sm:bottom-6 sm:left-6 sm:right-12">
                      <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/25 bg-[#0B2545]/65 px-3 py-1 text-[11.5px] font-bold text-white backdrop-blur-md">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#5EB6FA]" />
                        {tr(HERO_SLIDES[slideIndex].label)}
                      </span>
                      <div
                        role="tablist"
                        aria-label={tr('Hero background slides')}
                        className="flex items-center gap-1.5"
                      >
                        {HERO_SLIDES.map((slide, idx) => {
                          const active = idx === slideIndex
                          return (
                            <button
                              key={slide.src}
                              type="button"
                              role="tab"
                              aria-selected={active}
                              aria-label={tr('Slide {num}', { num: idx + 1 })}
                              onClick={() => selectSlide(idx)}
                              className={`relative h-1.5 overflow-hidden rounded-full transition-all duration-300 ${active
                                ? 'w-10 bg-white/30 ring-1 ring-white/25'
                                : 'w-2 bg-white/40 hover:w-3.5 hover:bg-white/75'
                                }`}
                            >
                              {active && (
                                <span
                                  key={slideIndex}
                                  className={`absolute inset-y-0 left-0 rounded-full bg-[#5EB6FA] ${reducedMotion ? 'w-full' : ''}`}
                                  style={
                                    reducedMotion
                                      ? undefined
                                      : {
                                        animation: `afh-slide-progress ${SLIDE_DURATION_MS}ms linear forwards`,
                                        animationPlayState: paused ? 'paused' : 'running',
                                      }
                                  }
                                />
                              )}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Statutory Health Councils Trust Strip */}
      <section className="border-b border-[var(--bd-E1E8E6)] bg-[var(--surface)] px-6 py-3.5 sm:px-10 lg:px-14 xl:px-16">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <span className="text-[11px] font-bold uppercase tracking-[1.3px] text-[var(--fg-5D7380)]">
              {tr('Aligned with Kenya’s statutory health councils')}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                ['KMPDC', 'Kenya Medical Practitioners and Dentists Council'],
                ['PPB', 'Pharmacy and Poisons Board'],
                ['NCK', 'Nursing Council of Kenya'],
                ['COC', 'Clinical Officers Council of Kenya'],
              ].map(([code, fullName]) => (
                <span
                  key={code}
                  title={tr(fullName)}
                  className="inline-flex items-center rounded-full border border-[var(--bd-E1E8E6)] bg-[var(--bg-F7FAF9)] px-2.5 py-0.5 text-[11.5px] font-bold tracking-[0.4px] text-[var(--fg-173B57)]"
                >
                  {code}
                </span>
              ))}
            </div>
          </div>
          <a
            href={href('/councils')}
            className="inline-flex items-center gap-1 text-[12.5px] font-bold text-[var(--fg-0E6F69)] hover:underline"
          >
            {tr('View council directory')} <ArrowRight size={14} />
          </a>
        </div>
      </section>

      {/* Built for public safety — Open Editorial Alternating Showcase */}
      <section className={`relative overflow-hidden px-6 py-16 sm:px-10 md:py-22 lg:px-14 xl:px-16 ${dark ? 'bg-[#0B1928]' : 'bg-[#EEF5FB]'}`}>
        <div className="w-full">
          <div className="mx-auto max-w-[960px] text-center">
            <span className="text-[12px] font-bold uppercase tracking-[1.5px] text-[var(--fg-159F98)]">
              {tr('Built for public safety')}
            </span>
            <h2 className="mt-1.5 font-[Lexend] text-[30px] font-extrabold tracking-[-.8px] text-[var(--fg-173B57)] sm:text-[36px] lg:whitespace-nowrap">
              {tr('One check. Three independent answers.')}
            </h2>
            <p className="mx-auto mt-2.5 max-w-[660px] text-[15px] leading-relaxed text-[var(--fg-5D7380)]">
              {tr('Every check combines offline-verifiable cryptography, live statutory standing, and consent-based location signals.')}
            </p>
          </div>

          <div className="mx-auto mt-14 max-w-[1240px] space-y-16 md:space-y-24">
            {[
              {
                num: '1',
                kicker: 'Cryptographic Authenticity',
                icon: <Fingerprint size={17} />,
                title: 'Is the certificate genuine?',
                body: 'The embedded regulator signature fails if a name, registration number, or expiry date was altered.',
                points: [
                  'ECDSA P-256 / SHA-256 digital signature embedded in every QR code',
                  'Detects even a single altered character on printed or digital copies',
                ],
                image: '/sections/section-1-signature.jpg',
                imagePos: 'object-center',
                badge: 'ECDSA P-256',
                shape: 'rounded-tl-[88px] rounded-tr-[22px] rounded-br-[88px] rounded-bl-[22px]',
                badgePos: 'bottom-4 left-6',
                reverse: false,
              },
              {
                num: '2',
                kicker: 'Live Statutory Standing',
                icon: <ShieldCheck size={17} />,
                title: 'Is the licence active today?',
                body: 'A live registry check reports active, suspended, revoked, or expired status on the very next scan.',
                points: [
                  'Suspensions, revocations, and expiries take effect on the very next scan',
                  'Verified practitioner portrait and county standing across all 47 counties',
                ],
                image: '/sections/section-2-registry.jpg',
                imagePos: 'object-center',
                badge: 'Live Registry',
                shape: 'rounded-tr-[88px] rounded-tl-[22px] rounded-bl-[88px] rounded-br-[22px]',
                badgePos: 'bottom-4 right-6',
                reverse: true,
              },
              {
                num: '3',
                kicker: 'Geospatial Integrity',
                icon: <MapPinned size={17} />,
                title: 'Is it being used where it should?',
                body: 'Optional location signals flag impossible travel and certificates presented far from their registered premises.',
                points: [
                  'Flags impossible travel across counties and scans far from registered premises',
                  'Coordinates are rounded to ~110 m with no account or personal tracking',
                ],
                image: '/sections/section-3-geospatial.jpg',
                imagePos: 'object-center',
                badge: 'GPS Anchor',
                shape: 'rounded-tl-[96px] rounded-tr-[88px] rounded-br-[22px] rounded-bl-[88px]',
                badgePos: 'bottom-4 left-16 sm:left-20',
                reverse: false,
              },
            ].map((item) => (
              <div key={item.num} className="grid items-center gap-8 lg:grid-cols-12 lg:gap-8 xl:gap-10">
                <div className={`lg:col-span-6 ${item.reverse ? 'lg:order-2 lg:pl-6 xl:pl-8' : ''}`}>
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#1D84DB] font-[Lexend] text-[18px] font-extrabold text-white shadow-sm">
                      {item.num}
                    </span>
                    <span className="inline-flex items-center gap-2 text-[12.5px] font-bold uppercase tracking-[1.1px] text-[var(--fg-0E6F69)]">
                      {item.icon}
                      {tr(item.kicker)}
                    </span>
                  </div>
                  <h3 className="mt-4 font-[Lexend] text-[28px] font-extrabold leading-tight tracking-[-0.6px] text-[var(--fg-173B57)] sm:text-[34px]">
                    {tr(item.title)}
                  </h3>
                  <p className="mt-3.5 max-w-[580px] text-[16px] leading-relaxed text-[var(--fg-5D7380)] sm:text-[17px]">
                    {tr(item.body)}
                  </p>
                  <ul className="mt-5 space-y-2.5">
                    {item.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2.5 text-[15px] font-medium text-[var(--fg-3D5563)]">
                        <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[var(--fg-159F98)]" />
                        <span>{tr(pt)}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={`lg:col-span-6 ${item.reverse ? 'lg:order-1' : ''}`}>
                  <div className={`relative mx-auto lg:ml-0 lg:mr-auto ${item.reverse ? 'max-w-[580px]' : 'max-w-[600px]'}`}>
                    {/* Dim concentric rounded rings behind showcase */}
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute ${item.reverse ? 'left-[45%] top-[52%]' : 'left-[55%] top-[48%]'} z-0 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[20px] sm:h-[520px] sm:w-[520px] sm:border-[24px] ${dark ? 'border-[#5EB6FA]/[0.035]' : 'border-[#1D84DB]/[0.045]'
                        }`}
                    />
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute ${item.reverse ? 'left-[45%] top-[52%]' : 'left-[55%] top-[48%]'} z-0 h-[310px] w-[310px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[20px] sm:h-[400px] sm:w-[400px] sm:border-[24px] ${dark ? 'border-[#5EB6FA]/[0.055]' : 'border-[#1D84DB]/[0.07]'
                        }`}
                    />
                    {/* Matching offset contour outline */}
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute -inset-3 z-10 ${item.shape} border ${dark ? 'border-[#5EB6FA]/20' : 'border-[#1D84DB]/20'
                        }`}
                    />
                    <div
                      className={`relative z-10 overflow-hidden ${item.shape} bg-[#0B2545] shadow-[0_22px_50px_-20px_rgba(11,37,69,0.28)] ring-1 ring-black/5`}
                    >
                      <img
                        src={item.image}
                        alt={tr(item.title)}
                        loading="lazy"
                        className={`aspect-[16/10] w-full object-cover ${item.imagePos}`}
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0B2545]/75 via-[#0B2545]/25 to-transparent"
                      />
                      <div
                        className={`absolute ${item.badgePos} inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#0B2545]/75 px-3 py-1 text-[11.5px] font-bold text-white backdrop-blur-md`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-[#5EB6FA]" />
                        {tr(item.badge)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* What your verification result means & Patient Safety CTA */}
      <section
        className={`relative overflow-hidden border-t border-[var(--bd-E1E8E6)] px-6 py-16 sm:px-10 md:py-22 lg:px-14 xl:px-16 ${dark ? 'bg-[#081526]' : 'bg-[#F4F8FC]'
          }`}
      >
        <div className="w-full">
          {/* Part A: Centered Header & Editable Image Showcase Rows */}
          <div className="mx-auto max-w-[960px] text-center">
            <span className="inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[1.4px] text-[var(--fg-159F98)]">
              <ShieldCheck size={14} />
              {tr('What your verification result means')}
            </span>
            <h2 className="mt-1.5 font-[Lexend] text-[30px] font-extrabold tracking-[-.8px] text-[var(--fg-173B57)] sm:text-[36px] lg:whitespace-nowrap">
              {tr('Clear, instant guidance on every check.')}
            </h2>
            <p className="mx-auto mt-2.5 max-w-[660px] text-[15px] leading-relaxed text-[var(--fg-5D7380)]">
              {tr('Every QR scan or registry lookup returns one of three colour-coded safety outcomes.')}
            </p>
          </div>

          <div className="mx-auto mt-14 max-w-[1240px] space-y-16 md:space-y-22">
            {[
              {
                num: '01',
                title: 'Genuine & Active',
                body: 'Authentic digital signature and active licence — verified against the live statutory register. You can confirm both the photograph and registered facility before care begins.',
                points: [
                  'Cryptographic ECDSA P-256 signature passed without tampering',
                  'Practitioner or facility holds an active licence for the current year',
                ],
                chips: <StatusChip s="VERIFIED" />,
                numCls: dark
                  ? 'bg-[#5EB6FA]/15 text-[#9CD4FF] ring-1 ring-[#5EB6FA]/30'
                  : 'bg-[#E6F2FD] text-[#1D84DB] ring-1 ring-[#1D84DB]/25',
                pointIcon: <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[var(--fg-159F98)]" />,
                cue: (
                  <div
                    className={`mt-6 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-bold ${dark
                      ? 'border-[#5EB6FA]/30 bg-[#5EB6FA]/12 text-[#9CD4FF]'
                      : 'border-[#1D84DB]/25 bg-[#E6F2FD] text-[#0F4C85]'
                      }`}
                  >
                    <ShieldCheck size={15} />
                    <span>{tr('Safe to proceed with care')}</span>
                  </div>
                ),
                image: '/results/result-verified.svg',
                shape: 'rounded-tl-[88px] rounded-tr-[22px] rounded-br-[88px] rounded-bl-[22px]',
                contourCls: dark ? 'border-[#5EB6FA]/25' : 'border-[#129972]/25',
                ringOuterCls: dark ? 'border-[#129972]/[0.04]' : 'border-[#129972]/[0.045]',
                ringInnerCls: dark ? 'border-[#129972]/[0.06]' : 'border-[#129972]/[0.07]',
                reverse: false,
              },
              {
                num: '02',
                title: 'Temporarily Inactive',
                body: 'Licence has lapsed or is currently suspended — practice is restricted until renewed. Even if a printed certificate is authentic, live standing overrides it immediately.',
                points: [
                  'Certificate signature may be genuine, but the licence is inactive today',
                  'Ask for a renewed credential or confirm status with the health regulator',
                ],
                chips: (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusChip s="SUSPENDED" />
                    <StatusChip s="EXPIRED" />
                  </div>
                ),
                numCls: dark
                  ? 'bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/30'
                  : 'bg-amber-50 text-amber-700 ring-1 ring-amber-500/25',
                pointIcon: (
                  <AlertTriangle
                    size={18}
                    className={`mt-0.5 shrink-0 ${dark ? 'text-amber-300' : 'text-amber-600'}`}
                  />
                ),
                cue: (
                  <div
                    className={`mt-6 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-bold ${dark
                      ? 'border-amber-400/30 bg-amber-400/12 text-amber-300'
                      : 'border-amber-500/30 bg-amber-50 text-amber-800'
                      }`}
                  >
                    <AlertTriangle size={15} />
                    <span>{tr('Request a current licence before proceeding')}</span>
                  </div>
                ),
                image: '/results/result-inactive.svg',
                shape: 'rounded-tr-[88px] rounded-tl-[22px] rounded-bl-[88px] rounded-br-[22px]',
                contourCls: dark ? 'border-amber-400/30' : 'border-amber-500/25',
                ringOuterCls: dark ? 'border-[#F59E0B]/[0.035]' : 'border-[#D97706]/[0.045]',
                ringInnerCls: dark ? 'border-[#F59E0B]/[0.055]' : 'border-[#D97706]/[0.07]',
                reverse: true,
              },
              {
                num: '03',
                title: 'Invalid or Revoked',
                body: 'Altered, unrecognised, or permanently revoked credential — do not trust this certificate. Report suspicious certificates directly so county inspectors can intervene quickly.',
                points: [
                  'Tampered names, dates, or forged codes fail signature checks instantly',
                  'Anonymous reports include scan evidence for rapid inspectorate follow-up',
                ],
                chips: (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusChip s="REVOKED" />
                    <StatusChip s="NOT_VERIFIED" />
                  </div>
                ),
                numCls: dark
                  ? 'bg-rose-400/15 text-rose-300 ring-1 ring-rose-400/30'
                  : 'bg-rose-50 text-rose-600 ring-1 ring-rose-500/25',
                pointIcon: (
                  <ShieldAlert
                    size={18}
                    className={`mt-0.5 shrink-0 ${dark ? 'text-rose-300' : 'text-rose-600'}`}
                  />
                ),
                image: '/results/result-revoked.svg',
                shape: 'rounded-tl-[96px] rounded-tr-[88px] rounded-br-[22px] rounded-bl-[88px]',
                contourCls: dark ? 'border-rose-400/30' : 'border-rose-500/25',
                ringOuterCls: dark ? 'border-[#F43F5E]/[0.035]' : 'border-[#DC2626]/[0.04]',
                ringInnerCls: dark ? 'border-[#F43F5E]/[0.055]' : 'border-[#DC2626]/[0.065]',
                reverse: false,
              },
            ].map((item) => (
              <div key={item.num} className="grid items-center gap-8 lg:grid-cols-12 lg:gap-8 xl:gap-10">
                <div className={`lg:col-span-6 ${item.reverse ? 'lg:order-2 lg:pl-6 xl:pl-8' : ''}`}>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`grid h-8 w-8 place-items-center rounded-full font-[Lexend] text-[12px] font-extrabold ${item.numCls}`}
                    >
                      {item.num}
                    </span>
                    {item.chips}
                  </div>
                  <h3 className="mt-4 font-[Lexend] text-[26px] font-extrabold leading-tight tracking-[-0.6px] text-[var(--fg-173B57)] sm:text-[32px]">
                    {tr(item.title)}
                  </h3>
                  <p className="mt-3 max-w-[560px] text-[15.5px] leading-relaxed text-[var(--fg-5D7380)] sm:text-[16.5px]">
                    {tr(item.body)}
                  </p>
                  <ul className="mt-5 space-y-2.5">
                    {item.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2.5 text-[14.5px] font-medium text-[var(--fg-3D5563)]">
                        {item.pointIcon}
                        <span>{tr(pt)}</span>
                      </li>
                    ))}
                  </ul>
                  {item.cue}
                </div>

                <div className={`lg:col-span-6 ${item.reverse ? 'lg:order-1' : ''}`}>
                  <div className={`relative mx-auto lg:ml-0 lg:mr-auto ${item.reverse ? 'max-w-[580px]' : 'max-w-[600px]'}`}>
                    {/* Dim concentric rounded rings behind showcase */}
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute ${item.reverse ? 'left-[45%] top-[52%]' : 'left-[55%] top-[48%]'} z-0 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[20px] sm:h-[520px] sm:w-[520px] sm:border-[24px] ${item.ringOuterCls}`}
                    />
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute ${item.reverse ? 'left-[45%] top-[52%]' : 'left-[55%] top-[48%]'} z-0 h-[310px] w-[310px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[20px] sm:h-[400px] sm:w-[400px] sm:border-[24px] ${item.ringInnerCls}`}
                    />
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute -inset-3 z-10 ${item.shape} border ${item.contourCls}`}
                    />
                    <div
                      className={`relative z-10 overflow-hidden ${item.shape} bg-[#0B2545] shadow-[0_22px_50px_-20px_rgba(11,37,69,0.28)] ring-1 ring-black/5`}
                    >
                      <img
                        src={item.image}
                        alt={tr(item.title)}
                        loading="lazy"
                        className="aspect-[16/10] w-full object-cover object-center"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Part B: Sculpted Split Command Panel — Patient Safety & Public Vigilance */}
          <div className="relative mx-auto mt-16 max-w-[1240px]">
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-2.5 hidden rounded-tl-[56px] rounded-tr-[24px] rounded-br-[56px] rounded-bl-[24px] border sm:block ${dark ? 'border-[#5EB6FA]/18' : 'border-[#1D84DB]/18'
                }`}
            />
            <div className="relative w-full overflow-hidden rounded-tl-[48px] rounded-tr-[20px] rounded-br-[48px] rounded-bl-[20px] border border-white/12 bg-gradient-to-br from-[#091D36] via-[#0D2A4E] to-[#133D70] p-7 text-white shadow-[0_26px_64px_-22px_rgba(9,29,54,0.55)] md:p-10 lg:p-12">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-[#56B2F8]/18 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 left-12 h-64 w-64 rounded-full bg-[#1D84DB]/18 blur-3xl"
              />

              <div className="relative grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
                <div className="lg:col-span-7">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-300/20 bg-rose-500/20 px-3 py-1 text-[11.5px] font-bold text-rose-200">
                    <ShieldAlert size={14} />
                    {tr('Patient Safety & Public Vigilance')}
                  </span>
                  <h2 className="mt-4 font-[Lexend] text-[28px] font-extrabold leading-[1.12] tracking-[-0.7px] sm:text-[34px]">
                    {tr('Suspect an illegal facility or a fake practitioner?')}
                  </h2>
                  <p className="mt-3 max-w-[600px] text-[14.5px] leading-relaxed text-white/85">
                    {tr('Submit a secure, anonymous report. It is routed directly to the responsible County Health Inspectorate and the central regulator for action.')}
                  </p>

                  <div className="mt-6 grid gap-3 sm:grid-cols-3">
                    {[
                      { code: '01 · 100% Anonymous', note: 'No account or phone number needed' },
                      { code: '02 · Optional GPS Pin', note: 'Mark the clinic premises on the map' },
                      { code: '03 · 47 Counties', note: 'Routed straight to county inspectors' },
                    ].map((step) => (
                      <div
                        key={step.code}
                        className="rounded-[14px] border border-white/12 bg-white/[0.06] px-3.5 py-3 backdrop-blur-sm"
                      >
                        <div className="text-[11.5px] font-bold text-[#9CD4FF]">{tr(step.code)}</div>
                        <div className="mt-1 text-[12px] leading-snug text-white/80">{tr(step.note)}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <div className="rounded-tl-[32px] rounded-tr-[14px] rounded-br-[32px] rounded-bl-[14px] border border-white/15 bg-white/[0.08] p-6 shadow-[0_20px_44px_-20px_rgba(0,0,0,0.4)] backdrop-blur-md">
                    <div className="flex items-center gap-2 text-[12px] font-semibold text-white/90">
                      <span className="h-2 w-2 rounded-full bg-[#5EB6FA]" />
                      {tr('Confidential Public Reporting Channel')}
                    </div>

                    <a
                      href={href('/report')}
                      className="group mt-4 flex w-full items-center justify-between gap-3 rounded-[14px] bg-white px-4 py-3.5 text-[#0B2545] shadow-md transition-colors hover:bg-[#EAF4FD]"
                    >
                      <span className="flex items-center gap-3">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[11px] bg-rose-50 text-rose-600">
                          <Flag size={17} />
                        </span>
                        <span className="text-left">
                          <span className="block font-[Lexend] text-[15px] font-extrabold leading-tight">
                            {tr('Report a Concern')}
                          </span>
                          <span className="mt-0.5 block text-[11.5px] font-semibold text-[#556D84]">
                            {tr('Takes under 2 minutes')}
                          </span>
                        </span>
                      </span>
                      <ArrowRight
                        size={18}
                        className="shrink-0 text-[#1D84DB] transition-transform duration-200 group-hover:translate-x-1"
                      />
                    </a>

                    <a
                      href={href('/help')}
                      className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-[12px] border border-white/20 bg-white/[0.06] px-4 py-2.5 text-[13px] font-semibold text-white/90 transition-colors hover:bg-white/[0.12]"
                    >
                      <span>{tr('Read guidance before reporting')}</span>
                      <ChevronRight size={15} />
                    </a>

                    <p className="mt-3.5 flex items-center justify-center gap-1.5 text-[11.5px] text-white/70">
                      <CheckCircle2 size={13} className="text-[#5EB6FA]" />
                      <span>{tr('No account or contact details required.')}</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {pendingId && (
        <LocationConsentModal
          onCancel={() => setPendingId('')}
          onResolved={(loc) => {
            const id = pendingId
            setPendingId('')
            void runVerify(id, loc)
          }}
        />
      )}
    </PortalShell>
  )
}
