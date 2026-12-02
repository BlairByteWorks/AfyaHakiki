import { useEffect, useRef, useState, type ReactNode } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import QRCode from 'qrcode'
import { AlertTriangle, BadgeCheck, Ban, Building2, ChevronDown, ChevronUp, Clock3, Moon, ShieldAlert, ShieldCheck, Sun, XCircle } from 'lucide-react'
import { locale, setLang, t as tr, useLang, type Lang } from './i18n'
import { toggleTheme, useTheme } from './theme'
import type { LicenceStatus, ScanResult } from './store'
import { COUNTIES } from './lib/geo'

export const C = { ink: '#0B2545', teal: '#1D84DB', mint: '#9CD4FF', paper: '#F5F8FA', line: '#E1E8EE', muted: '#556D84', red: '#C2410C', amber: '#B7791F' }

/* ---------- brand ---------- */
export const LOCKUP_PATH = '/afyahakiki-navy-lightblue-lockup.svg'
export const LOCKUP_DARK_PATH = '/afyahakiki-navy-lightblue-lockup-dark.svg'
export const WORDMARK_PATH = '/afyahakiki-navy-lightblue-wordmark.svg'
export const WORDMARK_DARK_PATH = '/afyahakiki-navy-lightblue-wordmark-dark.svg'
export const SYMBOL_PATH = '/afyahakiki-navy-lightblue-symbol-white.svg'

function starPts(cx: number, cy: number, outerR: number, innerR: number) {
  return [
    [cx, cy - outerR],
    [cx + innerR, cy - innerR],
    [cx + outerR, cy],
    [cx + innerR, cy + innerR],
    [cx, cy + outerR],
    [cx - innerR, cy + innerR],
    [cx - outerR, cy],
    [cx - innerR, cy - innerR],
  ].map((p) => p.join(',')).join(' ')
}

export function Mark({ size = 28, inverse = false, strokeWidth = 12 }: { size?: number; inverse?: boolean; strokeWidth?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 104 104" aria-hidden="true">
      <g fill="none" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <path d="m25 36 22 35M74 33 47 71c-7 20-18 24-30 20" stroke={inverse ? '#5EB6FA' : '#1D84DB'} />
      </g>
      <polygon points={starPts(84, 24, 13.5, 3.9)} fill={inverse ? '#9CD4FF' : '#3BA0F2'} />
    </svg>
  )
}

export function Wordmark({ height = 28, inverse = false }: { height?: number; inverse?: boolean }) {
  const [imgFailed, setImgFailed] = useState(false)
  const width = Math.round((height * 532) / 140)
  if (!imgFailed) {
    return (
      <img
        src={inverse ? WORDMARK_DARK_PATH : WORDMARK_PATH}
        alt="afyahakiki"
        width={width}
        height={height}
        onError={() => setImgFailed(true)}
        style={{ width, height }}
        className="block select-none"
      />
    )
  }
  const afya = inverse ? '#FFFFFF' : '#0B2545'
  const hakiki = inverse ? '#5EB6FA' : '#1D84DB'
  const star = inverse ? '#9CD4FF' : '#3BA0F2'
  const a = 'M43 68c0-11-7-19-19-19S5 57 5 68s7 19 19 19 19-8 19-19M43 50v37'
  const k = 'M5 22v65M37 49 7 69l32 18'
  const afyaLetters = [
    [0, a], [58, 'M12 87V38c0-16 7-21 21-17M2 50h29'],
    [158, a],
  ] as const
  const hakikiLetters = [
    [220, 'M5 22v65M5 68c0-25 38-25 38 0v19'],
    [278, a], [336, k], [391, 'M5 50v37'],
    [418, k], [473, 'M5 50v37'],
  ] as const
  return (
    <svg width={width} height={height} viewBox="20 28 518 122" role="img" aria-label="afyahakiki">
      <g transform="translate(34 27)" fill="none" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round">
        {afyaLetters.map(([x, d]) => <path key={x} transform={`translate(${x} 0)`} d={d} stroke={afya} />)}
        <path d="m102 50 22 37c-7 18-17 25-29 22" stroke={afya} />
        <path d="m124 87 26-43" stroke={afya} />
        {hakikiLetters.map(([x, d]) => <path key={x} transform={`translate(${x} 0)`} d={d} stroke={hakiki} />)}
      </g>
      <circle cx="430" cy="55" r="5.5" fill={hakiki} />
      <polygon points={starPts(512, 51, 14, 4.1)} fill={star} />
    </svg>
  )
}

/**
 * Brand component:
 * - When a subtitle (`sub`, e.g. "National Health Licensing Registry" on the certificate) is passed,
 *   places the symbol on the left and stacks the wordmark SVG directly above the subtitle on the right.
 * - Otherwise renders the joined lockup SVG (with symbol + wordmark fallback).
 */
export function Brand({ inverse = false, sub, forceLight = false, large = false }: { inverse?: boolean; sub?: string; forceLight?: boolean; large?: boolean }) {
  const dark = useTheme() === 'dark'
  inverse = forceLight ? false : inverse || dark
  const [imgFailed, setImgFailed] = useState(false)
  if (sub || imgFailed) {
    return (
      <span className="inline-flex items-center gap-3">
        <Mark size={large ? 38 : 32} inverse={inverse} />
        <span className="leading-none">
          <span className="block"><Wordmark height={large ? 27 : 23} inverse={inverse} /></span>
          {sub && <span className={`mt-1 block text-[9px] font-semibold uppercase tracking-[1.6px] ${inverse ? 'text-white/60' : 'text-[var(--fg-7C909B)]'}`}>{sub}</span>}
        </span>
      </span>
    )
  }
  const h = large ? 40 : 34
  return (
    <img
      src={inverse ? LOCKUP_DARK_PATH : LOCKUP_PATH}
      alt="afyahakiki"
      height={h}
      onError={() => setImgFailed(true)}
      style={{ height: h, width: 'auto' }}
      className="block select-none"
    />
  )
}

/* ---------- status and category ---------- */
const STATUS: Record<LicenceStatus | 'VERIFIED' | 'NOT_VERIFIED', { label: string; cls: string; icon: ReactNode }> = {
  ACTIVE: { label: 'Active', cls: 'bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)] ring-[var(--bd-BFE7E0)]', icon: <BadgeCheck size={13} /> },
  VERIFIED: { label: 'Verified', cls: 'bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)] ring-[var(--bd-BFE7E0)]', icon: <ShieldCheck size={13} /> },
  SUSPENDED: { label: 'Suspended', cls: 'bg-[var(--bg-FDF3E1)] text-[var(--fg-93600F)] ring-[var(--bd-F3DDB3)]', icon: <AlertTriangle size={13} /> },
  EXPIRED: { label: 'Expired', cls: 'bg-[var(--bg-FDF3E1)] text-[var(--fg-93600F)] ring-[var(--bd-F3DDB3)]', icon: <Clock3 size={13} /> },
  REVOKED: { label: 'Revoked', cls: 'bg-[var(--bg-FDECE6)] text-[var(--fg-A3340B)] ring-[var(--bd-F6CDBF)]', icon: <Ban size={13} /> },
  NOT_VERIFIED: { label: 'Not verified', cls: 'bg-[var(--bg-FDECE6)] text-[var(--fg-A3340B)] ring-[var(--bd-F6CDBF)]', icon: <XCircle size={13} /> },
}
export function StatusChip({ s, big = false }: { s: keyof typeof STATUS; big?: boolean }) {
  const x = STATUS[s]
  return <span className={`inline-flex items-center gap-1 rounded-full font-semibold ring-1 ring-inset ${x.cls} ${big ? 'px-3 py-1 text-[13px]' : 'px-2 py-[3px] text-[11.5px]'}`}>{x.icon}{tr(x.label)}</span>
}
export const resultChip = (r: ScanResult) => (r === 'VALID' ? 'VERIFIED' : r === 'INVALID_SIGNATURE' || r === 'NOT_FOUND' ? 'NOT_VERIFIED' : r)
const RESULT_EN: Record<ScanResult, string> = { VALID: 'Valid', INVALID_SIGNATURE: 'Invalid signature', NOT_FOUND: 'Not found', SUSPENDED: 'Suspended', REVOKED: 'Revoked', EXPIRED: 'Expired' }
/** Translated scan-result labels (read at render time, so the current language is used). */
export const RESULT_LABEL = new Proxy(RESULT_EN, { get: (o, k: string) => tr(o[k as ScanResult] ?? k) }) as Record<ScanResult, string>
/** Category is a square tag, deliberately unlike the rounded status chip (design conventions, Section 4.4.1). */
export function CatTag({ t, light = false }: { t: string; light?: boolean }) {
  return <span className={`inline-flex items-center rounded-[3px] border px-1.5 py-[1px] text-[10.5px] font-bold uppercase tracking-[0.5px] ${light ? 'border-white/50 text-white' : 'border-[var(--bd-173B57)] text-[var(--fg-173B57)]'}`}>{tr(t)}</span>
}
export function AlertTypeTag({ t }: { t: string }) {
  const label = t === 'IMPOSSIBLE_TRAVEL' ? 'Impossible travel' : t === 'LOCATION_MISMATCH' ? 'Location mismatch' : 'High frequency'
  return <span className="inline-flex items-center gap-1 rounded-[3px] bg-[var(--bg-173B57)] px-1.5 py-[2px] text-[10.5px] font-semibold text-white"><ShieldAlert size={11} />{tr(label)}</span>
}
export function RiskBadge({ r }: { r: number }) {
  const tone = r >= 80 ? 'bg-[var(--bg-C2410C)] text-white' : r >= 60 ? 'bg-[var(--bg-F4B860)] text-[var(--fg-4A3106)]' : 'bg-[var(--bg-E6ECEF)] text-[var(--fg-173B57)]'
  return <span className={`inline-grid h-8 w-10 place-items-center rounded-[6px] font-[Lexend] text-[14px] font-extrabold tabular-nums ${tone}`} title={tr('Risk score (0-99)')}>{r}</span>
}

/* ---------- people ---------- */
export function Avatar({ src, name, size = 44, ring = false }: { src?: string; name: string; size?: number; ring?: boolean }) {
  const [err, setErr] = useState(false)
  const initials = name.replace(/^Dr\.\s*/, '').split(' ').slice(0, 2).map((w) => w[0]).join('')
  return src && !err
    ? <img src={src} alt={tr('Verified photograph of {name}', { name })} onError={() => setErr(true)} style={{ width: size, height: size }} className={`shrink-0 rounded-full object-cover ${ring ? 'ring-[3px] ring-white' : ''}`} />
    : <span style={{ width: size, height: size, fontSize: size * 0.36 }} className="grid shrink-0 place-items-center rounded-full bg-[var(--bg-DDE7EA)] font-bold text-[var(--fg-173B57)]">{initials}</span>
}

export function FacilityThumb({ src, name, size = 44, rounded = 'rounded-[13px]' }: { src?: string; name: string; size?: number; rounded?: string }) {
  const [err, setErr] = useState(false)
  return src && !err
    ? <img src={src} alt={tr('Photograph of {name}', { name })} onError={() => setErr(true)} style={{ width: size, height: size }} className={`shrink-0 object-cover ${rounded}`} />
    : <span style={{ width: size, height: size }} className={`grid shrink-0 place-items-center bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)] ${rounded}`}><Building2 size={Math.round(size * 0.48)} /></span>
}

/* ---------- formatting ---------- */
export const fmtDate = (d: string) => new Date(d).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' })
export const fmtTime = (d: string) => new Date(d).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
export function ago(d: string) {
  const m = Math.round((Date.now() - +new Date(d)) / 60000)
  if (m < 1) return tr('just now')
  if (m < 60) return tr('{n} min ago', { n: m })
  if (m < 60 * 24) return tr('{n} h ago', { n: Math.round(m / 60) })
  return tr('{n} d ago', { n: Math.round(m / 1440) })
}

/* ---------- buttons and surfaces ---------- */
export function Btn({ children, onClick, kind = 'primary', type = 'button', disabled, className = '', full = false }: { children: ReactNode; onClick?: () => void; kind?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'teal'; type?: 'button' | 'submit'; disabled?: boolean; className?: string; full?: boolean }) {
  const k = {
    primary: 'bg-[var(--bg-173B57)] text-white hover:bg-[var(--bg-0F2C43)]',
    teal: 'bg-[var(--bg-159F98)] text-white hover:bg-[var(--bg-0F857F)]',
    secondary: 'bg-[var(--surface)] text-[var(--fg-173B57)] ring-1 ring-inset ring-[var(--bd-CBD8DC)] hover:bg-[var(--bg-F2F6F7)]',
    ghost: 'text-[var(--fg-173B57)] hover:bg-[var(--bg-EAF1F2)]',
    danger: 'bg-[var(--bg-C2410C)] text-white hover:bg-[var(--bg-A3340B)]',
  }[kind]
  return <button type={type} onClick={onClick} disabled={disabled} className={`inline-flex items-center justify-center gap-2 rounded-[10px] px-4 py-2.5 text-[14px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${k} ${full ? 'w-full' : ''} ${className}`}>{children}</button>
}
export function Card({ children, className = '', title, action }: { children: ReactNode; className?: string; title?: ReactNode; action?: ReactNode }) {
  return (
    <section className={`rounded-[14px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] ${className}`}>
      {title && <header className="flex items-center justify-between gap-3 border-b border-[var(--bd-EDF2F1)] px-5 py-3.5"><h2 className="font-[Lexend] text-[15px] font-bold text-[var(--fg-173B57)]">{title}</h2>{action}</header>}
      {children}
    </section>
  )
}
export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="block"><span className="mb-1.5 block text-[12.5px] font-semibold text-[var(--fg-3D5563)]">{label}</span>{children}{hint && <span className="mt-1 block text-[11.5px] text-[var(--fg-7C909B)]">{hint}</span>}</label>
}
export const inputCls = 'w-full rounded-[10px] border border-[var(--bd-CBD8DC)] bg-[var(--surface)] px-3 py-2.5 text-[14px] text-[var(--fg-173B57)] outline-none placeholder:text-[var(--fg-98AAB3)] focus:border-[var(--bd-159F98)] focus:ring-2 focus:ring-[var(--bd-159F98)]/20'

/* ---------- QR code ---------- */
export function QrImage({ text, size = 180, className = '' }: { text: string; size?: number; className?: string }) {
  const [src, setSrc] = useState('')
  useEffect(() => { QRCode.toDataURL(text, { errorCorrectionLevel: 'M', margin: 1, width: size * 2, color: { dark: '#0B2545', light: '#ffffff' } }).then(setSrc) }, [text, size])
  return src ? <img src={src} width={size} height={size} alt={tr('Signed credential QR code')} className={className} /> : <span style={{ width: size, height: size }} className={`block animate-pulse rounded bg-[var(--bg-EEF3F4)] ${className}`} />
}

/* ---------- map ---------- */
// Simplified Kenya national border (lat, lng) so the map still has geographic context even offline.
const KENYA_BORDER: [number, number][] = [
  [4.62, 35.0], [4.45, 35.95], [3.95, 36.22], [3.65, 37.95], [3.52, 39.05], [3.98, 41.0],
  [3.94, 41.88], [2.78, 40.98], [0.85, 40.99], [-1.67, 41.56], [-2.55, 40.7], [-4.05, 39.67],
  [-4.67, 39.2], [-3.76, 37.67], [-3.05, 37.55], [-2.85, 36.5], [-1.02, 34.08], [-0.09, 34.05],
  [0.5, 34.12], [1.18, 34.55], [2.25, 34.92], [3.62, 34.48], [4.62, 35.0],
]

export type MapPoint = { lat: number; lng: number; color?: string; radius?: number; label?: string; kind?: 'facility' | 'scan' | 'alert' }
export function MapView({ points, lines = [], className = 'h-[320px]', fitTo }: { points: MapPoint[]; lines?: [number, number][][]; className?: string; fitTo?: 'points' | 'kenya' }) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const layer = useRef<L.LayerGroup | null>(null)
  useEffect(() => {
    if (!el.current || map.current) return
    map.current = L.map(el.current, { zoomControl: true, attributionControl: true, scrollWheelZoom: false }).fitBounds(L.latLngBounds(KENYA_BORDER), { padding: [14, 14] })
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Tiles &copy; Esri &middot; OpenStreetMap contributors',
      maxZoom: 18,
      className: 'proto-tiles',
    }).addTo(map.current)
    // Built-in Kenya border and county anchors underneath live points
    L.polygon(KENYA_BORDER, { color: '#0B2545', weight: 1, opacity: 0.35, fillColor: '#1D84DB', fillOpacity: 0.04, interactive: false }).addTo(map.current)
    for (const c of COUNTIES) {
      L.circleMarker([c.lat, c.lng], { radius: 2.5, color: '#556D84', weight: 1, fillColor: '#556D84', fillOpacity: 0.35 }).bindTooltip(c.name).addTo(map.current)
    }
    layer.current = L.layerGroup().addTo(map.current)
    return () => { map.current?.remove(); map.current = null }
  }, [])
  const key = JSON.stringify([points, lines, fitTo])
  useEffect(() => {
    if (!map.current || !layer.current) return
    layer.current.clearLayers()
    for (const l of lines) L.polyline(l, { color: '#C2410C', weight: 2.5, dashArray: '6 6' }).addTo(layer.current)
    for (const p of points) {
      const m = L.circleMarker([p.lat, p.lng], { radius: p.radius ?? 6, color: '#fff', weight: 1.5, fillColor: p.color ?? C.teal, fillOpacity: 0.9 })
      if (p.label) m.bindTooltip(p.label)
      m.addTo(layer.current)
    }
    if (fitTo === 'points' && points.length) map.current.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])).pad(0.28), { maxZoom: 12, padding: [18, 18] })
    else map.current.fitBounds(L.latLngBounds(KENYA_BORDER), { padding: [14, 14] })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return <div ref={el} className={`relative z-0 overflow-hidden rounded-[12px] border border-[var(--bd-E1E8E6)] bg-[var(--bg-EEF3F2)] ${className}`} />
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="px-5 py-10 text-center text-[13.5px] text-[var(--fg-7C909B)]">{children}</div>
}

/* ---------- theme and language switches ---------- */
export function WorldIcon({ size = 18, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="9.25" stroke="currentColor" strokeWidth="1.9" />
      <path
        d="M11.2 3.1c-2.6.8-4.4 2.9-4.4 5.3 0 1.4.9 2.2 2.2 2.4 1.2.2 1.8.9 1.8 1.9 0 1.1.7 1.9 1.7 2.2.9.3 1.3 1.1 1.1 2.2-.2 1-.8 2.2-1.7 3.4A9.1 9.1 0 0 1 3 12c0-4.7 3.6-8.5 8.2-8.9Zm4.9 1.5c1.1.9 1.9 2.1 2.3 3.4-.9.4-1.8.3-2.5-.3-.6-.6-.6-1.6.2-3.1Zm3.8 5.9c.1.5.1 1 .1 1.5 0 2.9-1.4 5.5-3.5 7.2-.2-1.3.1-2.5.8-3.4.8-1 .8-2.2-.1-3-.8-.7-.6-1.7.4-2.1.7-.3 1.5-.3 2.3-.2Z"
        fill="currentColor"
      />
    </svg>
  )
}

export function LangDropdown({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const lang = useLang()
  const dark = useTheme() === 'dark'
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onDocClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [open])

  const pillCls =
    tone === 'dark'
      ? 'bg-white/12 text-white ring-1 ring-white/20 hover:bg-white/18'
      : dark
        ? 'bg-[var(--bg-E6EEEE)] text-[var(--fg-173B57)] ring-1 ring-[var(--bd-CBD8DC)] hover:bg-[var(--bg-EAF1F2)]'
        : 'bg-[#E2E5E9]/90 text-[#0B2545] ring-1 ring-[#CBD4DC] hover:bg-[#D7DCE2]'

  return (
    <div ref={wrapRef} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={tr('Change language')}
        title={tr('Change language')}
        className={`inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-bold tracking-[0.4px] transition-colors ${pillCls}`}
      >
        <span>{lang === 'en' ? 'EN' : 'SW'}</span>
        <WorldIcon size={18} />
        {open ? <ChevronUp size={14} className="opacity-75" /> : <ChevronDown size={14} className="opacity-75" />}
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={tr('Change language')}
          className="absolute right-0 top-full z-50 mt-1.5 min-w-[112px] overflow-hidden rounded-[10px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] py-1.5 text-[var(--fg-173B57)] shadow-[0_12px_28px_rgba(11,37,69,0.18)]"
        >
          {(['en', 'sw'] as const).map((l: Lang) => {
            const active = lang === l
            return (
              <button
                key={l}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  setLang(l)
                  setOpen(false)
                }}
                className={`flex w-full items-center justify-center gap-2.5 px-4 py-2.5 text-[13.5px] font-bold tracking-[0.4px] transition-colors hover:bg-[var(--bg-EAF1F2)] ${
                  active ? 'bg-[var(--bg-E3F5F2)] text-[var(--fg-159F98)]' : 'text-[var(--fg-173B57)]'
                }`}
              >
                <span className="w-6 text-left">{l === 'en' ? 'EN' : 'SW'}</span>
                <WorldIcon size={18} />
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

/** Light/dark and English/Kiswahili switches. tone="dark" for use on the navy sidebar. */
export function Toggles({ tone = 'light', compact = false }: { tone?: 'light' | 'dark'; compact?: boolean }) {
  const theme = useTheme()
  const base = tone === 'dark' ? 'bg-white/10 text-white ring-white/15 hover:bg-white/15' : 'bg-[var(--surface)] text-[var(--fg-173B57)] ring-[var(--bd-D4E0E3)] hover:bg-[var(--bg-F2F6F7)]'
  return (
    <span className="inline-flex items-center gap-2">
      <LangDropdown tone={tone} />
      <button type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? tr('Switch to light mode') : tr('Switch to dark mode')} title={theme === 'dark' ? tr('Switch to light mode') : tr('Switch to dark mode')} className={`inline-grid h-9 ${compact ? 'w-9' : 'w-9'} place-items-center rounded-full ring-1 ring-inset ${base}`}>
        {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
      </button>
    </span>
  )
}
