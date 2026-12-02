import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Ban,
  Check,
  ChevronRight,
  Clock3,
  Copy,
  Fingerprint,
  Flag,
  Loader2,
  MapPin,
  QrCode,
  Search,
  ShieldCheck,
  ShieldX,
  UserCheck,
  X,
  ZoomIn,
} from 'lucide-react'
import { PortalShell } from './PortalShell'
import { resolveLocationForCheck, useLocationConsent } from './location'
import { LocationConsentModal } from './LocationConsentModal'
import { useStore, verifyManual, type Facility, type Located, type ScanEvent } from '../store'
import { haversineKm } from '../lib/geo'
import { go, href, useHashPath } from '../router'
import { Avatar, CatTag, FacilityThumb, MapView, fmtDate, fmtTime, type MapPoint } from '../ui'
import { t as tr, tv } from '../i18n'
import { useTheme } from '../theme'

function resolveCouncil(kind: 'P' | 'F', category: string): { acronym: string; name: string } {
  if (kind === 'P') {
    switch (category) {
      case 'Doctor / Specialist':
      case 'Dentist':
        return { acronym: 'KMPDC', name: 'Kenya Medical Practitioners and Dentists Council' }
      case 'Nurse':
        return { acronym: 'NCK', name: 'Nursing Council of Kenya' }
      case 'Clinical Officer':
        return { acronym: 'COC', name: 'Clinical Officers Council of Kenya' }
      case 'Pharmacist':
      case 'Pharmaceutical Technologist':
        return { acronym: 'PPB', name: 'Pharmacy and Poisons Board' }
      case 'Laboratory Technologist':
        return { acronym: 'KMLTTB', name: 'Kenya Medical Laboratory Technicians and Technologists Board' }
      case 'Physiotherapist':
        return { acronym: 'PCK', name: 'Physiotherapy Council of Kenya' }
      case 'Nutritionist':
        return { acronym: 'KNDI', name: 'Kenya Nutritionists and Dieticians Institute' }
    }
  }
  switch (category) {
    case 'Pharmacy':
      return { acronym: 'PPB', name: 'Pharmacy and Poisons Board' }
    case 'Laboratory':
      return { acronym: 'KMLTTB', name: 'Kenya Medical Laboratory Technicians and Technologists Board' }
    case 'Nursing Home':
      return { acronym: 'NCK / KMPDC', name: 'Nursing Council of Kenya' }
    case 'Medical Clinic':
      return { acronym: 'COC / KMPDC', name: 'Clinical Officers Council & KMPDC' }
    default:
      return { acronym: 'KMPDC', name: 'Kenya Medical Practitioners and Dentists Council' }
  }
}

function validityHint(isoDate: string, dark: boolean) {
  const exp = new Date(isoDate).getTime()
  if (Number.isNaN(exp)) return null
  const diffDays = Math.ceil((exp - Date.now()) / 86400000)
  if (diffDays < 0) {
    const agoDays = Math.abs(diffDays)
    return {
      text:
        agoDays >= 30
          ? tr('Expired {n} mo ago', { n: Math.max(1, Math.round(agoDays / 30)) })
          : tr('Expired {n} d ago', { n: agoDays }),
      cls: dark ? 'text-[#FDBA74]' : 'text-[#9A3412]',
    }
  }
  if (diffDays <= 30) {
    return {
      text: tr('{n} d left', { n: Math.max(1, diffDays) }),
      cls: dark ? 'text-[#FCD34D]' : 'text-[#B45309]',
    }
  }
  const months = Math.round(diffDays / 30.4375)
  if (months < 12) {
    return { text: tr('{n} mo left', { n: months }), cls: 'text-[var(--fg-5D7380)]' }
  }
  const yrs = Math.floor(months / 12)
  const remMo = months % 12
  return {
    text:
      remMo > 0
        ? yrs === 1
          ? tr('1 yr {m} mo left', { m: remMo })
          : tr('{y} yr {m} mo left', { y: yrs, m: remMo })
        : yrs === 1
          ? tr('1 yr left')
          : tr('{y} yr left', { y: yrs }),
    cls: 'text-[var(--fg-5D7380)]',
  }
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-dashed border-[var(--bd-E1E8E6)] py-3 text-[14px] first:pt-0 last:border-0 last:pb-0">
      <span className="shrink-0 text-[var(--fg-5D7380)]">{k}</span>
      <span className="min-w-0 text-right font-semibold text-[var(--fg-173B57)]">{v}</span>
    </div>
  )
}

function ResultStatusPill({ result, dark }: { result: ScanEvent['result']; dark: boolean }) {
  const cfg =
    result === 'VALID'
      ? {
          label: tr('Active'),
          cls: dark ? 'bg-[#0E3328] text-[#6EE7B7] ring-[#1B5C47]' : 'bg-[#E7F7F1] text-[#0A5E46] ring-[#B6E7D5]',
          icon: <BadgeCheck size={13} />,
        }
      : result === 'SUSPENDED'
        ? {
            label: tr('Suspended'),
            cls: dark ? 'bg-[#3B2608] text-[#FCD34D] ring-[#6B4A14]' : 'bg-[#FEF3C7] text-[#B45309] ring-[#F5D08A]',
            icon: <AlertTriangle size={13} />,
          }
        : result === 'EXPIRED'
          ? {
              label: tr('Expired'),
              cls: dark ? 'bg-[#3B180B] text-[#FDBA74] ring-[#6B3318]' : 'bg-[#FFEDD5] text-[#9A3412] ring-[#F4C29F]',
              icon: <Clock3 size={13} />,
            }
          : {
              label: tr('Revoked'),
              cls: dark ? 'bg-[#3A1414] text-[#FCA5A5] ring-[#6E2020]' : 'bg-[#FEE2E2] text-[#991B1B] ring-[#F7B8B8]',
              icon: <Ban size={13} />,
            }

  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-[3px] text-[12px] font-bold ring-1 ring-inset ${cfg.cls}`}>
      {cfg.icon}
      {cfg.label}
    </span>
  )
}

function ChannelPill({ channel }: { channel: ScanEvent['channel'] }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/18 px-2.5 py-1 text-[11px] font-bold tracking-[0.3px] text-white backdrop-blur-sm">
      {channel === 'QR' ? <QrCode size={12} /> : <Search size={12} />}
      {channel === 'QR' ? tr('QR Certificate Scan') : tr('Registry Search')}
    </span>
  )
}

function VerificationFoot({
  scan,
  kid,
  isWarning = false,
}: {
  scan: ScanEvent
  kid?: string
  isWarning?: boolean
}) {
  if (scan.channel === 'QR') {
    if (!isWarning) {
      return (
        <div className="mt-4 flex items-start gap-3 rounded-[14px] bg-[#0B2545] px-4 py-3 text-white">
          <Fingerprint size={19} className="mt-0.5 shrink-0 text-[#9CD4FF]" />
          <div className="min-w-0 text-[12.5px] leading-relaxed">
            <div className="font-bold text-white">{tr('Digital signature verified')}</div>
            <div className="mt-0.5 text-white/75">
              {tr('Authentic regulator QR certificate')}
              {kid ? ` · ${tr('key')} ${kid}` : ''} · {tr('checked live')} {fmtTime(scan.at)}
            </div>
          </div>
        </div>
      )
    }
    return (
      <div className="mt-4 flex items-start gap-3 rounded-[14px] border border-[var(--bd-E1E8E6)] bg-[var(--bg-F2F6F7)] px-4 py-3 text-[12.5px] leading-relaxed text-[var(--fg-3D5563)]">
        <Fingerprint size={17} className="mt-0.5 shrink-0 text-[var(--fg-173B57)]" />
        <div>
          <b className="text-[var(--fg-173B57)]">{tr('QR signature verified.')}</b>{' '}
          {tr('The certificate QR code was issued by the regulator, but its live status in the registry is no longer active.')}
          {kid ? <span className="ml-1 font-mono text-[11px] text-[var(--fg-7C909B)]">({kid})</span> : null}
        </div>
      </div>
    )
  }

  return (
    <div className="mt-4 flex items-start gap-3 rounded-[14px] border border-[var(--bd-BFE7E0)] bg-[var(--bg-E3F5F2)] px-4 py-3 text-[12.5px] leading-relaxed text-[var(--fg-0E4F4B)]">
      <Search size={17} className="mt-0.5 shrink-0 text-[var(--fg-159F98)]" />
      <div>
        <b className="text-[var(--fg-173B57)]">{tr('Registry search result.')}</b>{' '}
        {isWarning
          ? tr('Live status retrieved directly from the National Digital Health Registry. No QR certificate was scanned.')
          : tr('You searched the registry, so no certificate signature was checked. Compare the photo and details carefully, or scan the certificate QR code for cryptographic proof.')}
        <div className="mt-1.5">
          <a
            href={href('/scan')}
            className="inline-flex items-center gap-1.5 font-bold text-[var(--fg-0E6F69)] hover:underline"
          >
            <QrCode size={13} />
            {tr('Scan QR certificate for cryptographic proof')} →
          </a>
        </div>
      </div>
    </div>
  )
}

type StatusTheme = {
  badge: string
  headline: string
  guidance: string
  bannerCls: string
  borderCls: string
  ringCls: string
  icon: React.ReactNode
}

function statusThemeFor(
  result: ScanEvent['result'],
  subjectKind: 'P' | 'F',
  dark: boolean
): StatusTheme {
  switch (result) {
    case 'VALID':
      return {
        badge: tr('Verified · Active Licence'),
        headline:
          subjectKind === 'P'
            ? tr('This practitioner holds a current licence.')
            : tr('This facility holds a current licence.'),
        guidance:
          subjectKind === 'P'
            ? tr('Licensed and in good standing with the national health registry.')
            : tr('Registered and authorised to operate health premises.'),
        bannerCls: 'bg-gradient-to-br from-[#0A7B56] to-[#129972] text-white',
        borderCls: dark ? 'border-[#1B5C47]' : 'border-[#B6E7D5]',
        ringCls: 'ring-[#129972]/35',
        icon: <ShieldCheck size={19} />,
      }
    case 'SUSPENDED':
      return {
        badge: tr('Suspended Licence'),
        headline: tr('This licence is currently suspended by the regulator.'),
        guidance: tr('Practice is temporarily prohibited while a regulatory suspension is in effect.'),
        bannerCls: 'bg-gradient-to-br from-[#B45309] to-[#D97706] text-white',
        borderCls: dark ? 'border-[#6B4A14]' : 'border-[#F5D08A]',
        ringCls: 'ring-[#D97706]/35',
        icon: <AlertTriangle size={19} />,
      }
    case 'EXPIRED':
      return {
        badge: tr('Expired Licence'),
        headline: tr('This licence has expired and has not been renewed.'),
        guidance: tr('The licence validity period has lapsed. Request a renewed certificate before proceeding.'),
        bannerCls: 'bg-gradient-to-br from-[#9A3412] to-[#C2511B] text-white',
        borderCls: dark ? 'border-[#6B3318]' : 'border-[#F4C29F]',
        ringCls: 'ring-[#C2511B]/35',
        icon: <Clock3 size={19} />,
      }
    case 'REVOKED':
    default:
      return {
        badge: tr('Revoked Licence'),
        headline: tr('This licence has been revoked. The holder may not practise.'),
        guidance: tr('Permanently cancelled by the regulator. Do not proceed with treatment and report if it is being presented.'),
        bannerCls: 'bg-gradient-to-br from-[#991B1B] to-[#DC2626] text-white',
        borderCls: dark ? 'border-[#6E2020]' : 'border-[#F7B8B8]',
        ringCls: 'ring-[#DC2626]/35',
        icon: <Ban size={19} />,
      }
  }
}

export default function Result({ id }: { id: string }) {
  const dark = useTheme() === 'dark'
  const s = useStore((st) => st)
  const hashPath = useHashPath()
  const consent = useLocationConsent()
  const [zoomOpen, setZoomOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [busyFacility, setBusyFacility] = useState('')
  const [pendingFacilityCred, setPendingFacilityCred] = useState('')

  useEffect(() => {
    setZoomOpen(false)
    setCopied(false)
    setBusyFacility('')
    setPendingFacilityCred('')
  }, [id])

  useEffect(() => {
    if (!zoomOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [zoomOpen])

  const scan = s.scans.find((x) => x.id === id)

  if (!scan) {
    return (
      <PortalShell back="/">
        <div className="mx-auto max-w-[520px] px-5 py-12 text-center">
          <p className="text-[15px] text-[var(--fg-5D7380)]">{tr('This result has expired.')}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <a
              href={href('/scan')}
              className="inline-flex items-center gap-2 rounded-[12px] bg-[var(--bg-173B57)] px-4 py-2.5 text-[14px] font-semibold text-white"
            >
              <QrCode size={16} />
              {tr('Scan another certificate')}
            </a>
            <a
              href={href('/search')}
              className="inline-flex items-center gap-2 rounded-[12px] border border-[var(--bd-CBD8DC)] bg-[var(--surface)] px-4 py-2.5 text-[14px] font-semibold text-[var(--fg-173B57)]"
            >
              <Search size={16} />
              {tr('Search the registry')}
            </a>
          </div>
        </div>
      </PortalShell>
    )
  }

  const cred = scan.credentialId ? s.credentials.find((c) => c.id === scan.credentialId) : undefined
  const p = cred?.subjectType === 'PRACTITIONER' ? s.practitioners.find((x) => x.id === cred.subjectId) : undefined
  const f = cred?.subjectType === 'FACILITY' ? s.facilities.find((x) => x.id === cred.subjectId) : undefined
  const reportLink = href(`/report?scan=${scan.id}${cred ? `&cred=${cred.id}` : ''}`)

  // Keep the user on the same verification flow they entered from (QR scan vs manual registry search).
  const isManual = scan.channel === 'MANUAL'
  const repeatHref = isManual
    ? href(f ? '/search?tab=F' : '/search?tab=P')
    : href('/scan')
  const repeatLabel = isManual ? tr('Search another in registry') : tr('Scan another certificate')
  const repeatIcon = isManual ? <Search size={17} /> : <QrCode size={17} />

  const fromScanId = new URLSearchParams(hashPath.split('?')[1] ?? '').get('from')
  const parentScan = fromScanId ? s.scans.find((x) => x.id === fromScanId) : undefined
  const parentCred = parentScan?.credentialId ? s.credentials.find((c) => c.id === parentScan.credentialId) : undefined
  const parentPrac = parentCred?.subjectType === 'PRACTITIONER' ? s.practitioners.find((x) => x.id === parentCred.subjectId) : undefined
  const parentName = parentPrac?.name ?? ''

  const backHref = parentScan ? href(`/result/${parentScan.id}`) : repeatHref
  const backCrumbLabel = parentScan
    ? parentName
      ? tr('Back to {name}', { name: parentName })
      : tr('Back to Practitioner Result')
    : isManual
      ? tr('Back to Registry Search')
      : tr('Back to QR Scanner')

  // 1. Forged / Altered / Unrecognised QR certificate
  if (scan.result === 'INVALID_SIGNATURE' || scan.result === 'NOT_FOUND') {
    return (
      <PortalShell wide back="/" title={tr('Result')}>
        <div className="mx-auto max-w-[980px] px-5 py-6 sm:px-8 sm:py-8">
          <div className="mb-3">
            <a
              href={backHref}
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--fg-5D7380)] transition-colors hover:text-[var(--fg-173B57)]"
            >
              <ArrowLeft size={14} />
              {backCrumbLabel}
            </a>
          </div>
          <div className={`overflow-hidden rounded-[22px] border bg-[var(--surface)] shadow-[0_20px_50px_-22px_rgba(127,29,29,0.3)] ${dark ? 'border-[#6E2020]' : 'border-[#F7B8B8]'}`}>
            <div className="bg-gradient-to-br from-[#7F1D1D] to-[#B91C1C] px-6 py-5 text-white sm:px-7">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-[Lexend] text-[12px] font-extrabold uppercase tracking-[1.8px]">
                    <ShieldX size={19} />
                    {tr('Not verified')}
                  </div>
                  <h1 className="mt-2 font-[Lexend] text-[24px] font-extrabold leading-tight tracking-[-0.5px] sm:text-[26px]">
                    {tr('Do not rely on this certificate.')}
                  </h1>
                  <p className="mt-1 text-[13.5px] text-white/90">
                    {tr('This code could not be confirmed against Kenya’s digital health registry.')}
                  </p>
                </div>
                <div className="shrink-0">
                  <ChannelPill channel={scan.channel} />
                </div>
              </div>
            </div>

            <div className="grid gap-6 p-6 sm:p-7 md:grid-cols-2 md:gap-0 md:divide-x md:divide-[var(--bd-E1E8E6)]">
              <div className="md:pr-7">
                <h2 className="font-[Lexend] text-[15px] font-bold text-[var(--fg-173B57)]">{tr('Why?')}</h2>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--fg-3D5563)]">
                  {tr(scan.reason ?? 'The certificate could not be verified.')}
                </p>
              </div>

              <div className="md:pl-7">
                <h2 className="font-[Lexend] text-[15px] font-bold text-[var(--fg-173B57)]">{tr('What you can do')}</h2>
                <ul className="mt-1.5 list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-[var(--fg-3D5563)]">
                  <li>{tr('Ask to see another form of licence, or search the registry by name.')}</li>
                  <li>{tr('Report it. Your report is linked to this scan, so inspectors can act quickly.')}</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <a
              href={reportLink}
              className="flex items-center justify-center gap-2 rounded-[13px] bg-[#B91C1C] px-4 py-3 text-[14.5px] font-bold text-white shadow-sm transition-colors hover:bg-[#991B1B]"
            >
              <Flag size={17} />
              {tr('Report this certificate')}
            </a>
            <a
              href={repeatHref}
              className="flex items-center justify-center gap-2 rounded-[13px] bg-[var(--bg-173B57)] px-4 py-3 text-[14.5px] font-semibold text-white transition-colors hover:bg-[var(--bg-0F2C43)]"
            >
              {repeatIcon}
              {repeatLabel}
            </a>
          </div>
        </div>
      </PortalShell>
    )
  }

  // 2. Active, Suspended, Expired, or Revoked Subject Card
  const subjectKind: 'P' | 'F' = p ? 'P' : 'F'
  const theme = statusThemeFor(scan.result, subjectKind, dark)
  const isValid = scan.result === 'VALID'
  const isCritical = scan.result === 'REVOKED' || scan.result === 'SUSPENDED'
  const facilities: Facility[] = p ? s.facilities.filter((x) => p.facilityIds.includes(x.id)) : []
  const dist = f && scan.lat != null ? haversineKm({ lat: scan.lat, lng: scan.lng! }, f) : null
  const countiesText = p
    ? (p.counties && p.counties.length > 0 ? p.counties : [p.county]).join(', ')
    : f?.county ?? ''
  const council = resolveCouncil(subjectKind, (p ?? f)?.category ?? '')
  const expHint = scan.result !== 'REVOKED' && (p ?? f) ? validityHint((p ?? f)!.licenceExpiry, dark) : null
  const subjectPhoto = p?.photo || f?.photo || ''
  const subjectName = p?.name ?? f?.name ?? ''
  const subjectCode = p?.regNo ?? f?.code ?? ''
  const hasFacilityMap = Boolean(f && (f.lat !== 0 || f.lng !== 0))

  const mapPoints: MapPoint[] = hasFacilityMap && f
    ? [
        { lat: f.lat, lng: f.lng, color: '#0A7B56', radius: 9, label: f.name },
        ...(scan.lat != null && scan.lng != null
          ? [
              {
                lat: scan.lat,
                lng: scan.lng,
                color: dist != null && dist <= 2 ? '#1D84DB' : '#C2410C',
                radius: 7,
                label: tr('Your scan location'),
              },
            ]
          : []),
      ]
    : []

  const mapLines: [number, number][][] =
    hasFacilityMap && f && scan.lat != null && scan.lng != null && dist != null && dist > 2
      ? [[[f.lat, f.lng], [scan.lat, scan.lng]]]
      : []

  async function runFacilityVerify(credentialId: string, loc: Located) {
    setBusyFacility(credentialId)
    const nextScanId = await verifyManual(credentialId, loc)
    setBusyFacility('')
    if (nextScanId) go(`/result/${nextScanId}?from=${encodeURIComponent(id)}`)
  }

  async function openFacility(credentialId: string) {
    if (consent.mode !== 'granted') {
      setPendingFacilityCred(credentialId)
      return
    }
    const loc = await resolveLocationForCheck()
    if (!loc) {
      setPendingFacilityCred(credentialId)
      return
    }
    await runFacilityVerify(credentialId, loc)
  }

  async function copyProof() {
    const lines = [
      `AfyaHakiki Verification Record`,
      `Name: ${subjectName}`,
      `${p ? 'Registration No.' : 'Facility Code'}: ${subjectCode}`,
      `Category: ${(p ?? f)?.category ?? ''}`,
      `Regulated By: ${council.name} (${council.acronym})`,
      `Licence Status: ${scan!.result}`,
      ...(scan!.result !== 'REVOKED' && (p ?? f) ? [`Valid Until: ${fmtDate((p ?? f)!.licenceExpiry)}`] : []),
      ...(countiesText ? [`County: ${countiesText}`] : []),
      `Method: ${scan!.channel === 'QR' ? 'QR Certificate Scan (ECDSA P-256)' : 'National Registry Search'}`,
      `Checked: ${fmtTime(scan!.at)}`,
    ]
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      /* ignore clipboard denial */
    }
  }

  return (
    <PortalShell wide back="/" title={tr('Result')}>
      <div className="mx-auto max-w-[1060px] px-5 py-6 sm:px-8 sm:py-8">
        <div className="mb-3 flex items-center justify-between gap-3">
          <a
            href={backHref}
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--fg-5D7380)] transition-colors hover:text-[var(--fg-173B57)]"
          >
            <ArrowLeft size={14} />
            {backCrumbLabel}
          </a>
        </div>

        <article
          className={`overflow-hidden rounded-[22px] border bg-[var(--surface)] shadow-[0_20px_50px_-22px_rgba(11,37,69,0.28)] ${theme.borderCls}`}
        >
          {/* Distinct Status Banner */}
          <div className={`px-6 py-5 sm:px-7 ${theme.bannerCls}`}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
              <div className="min-w-0">
                <div className="flex items-center gap-2 font-[Lexend] text-[12px] font-extrabold uppercase tracking-[1.8px]">
                  {theme.icon}
                  {theme.badge}
                </div>
                <h1 className="mt-2 font-[Lexend] text-[22px] font-extrabold leading-snug tracking-[-0.4px] sm:text-[25px]">
                  {theme.headline}
                </h1>
                <p className="mt-1 text-[13.5px] leading-relaxed text-white/90">{theme.guidance}</p>
              </div>
              <div className="shrink-0">
                <ChannelPill channel={scan.channel} />
              </div>
            </div>
          </div>

          {/* Patient-Focused Identity & Key Details */}
          <div className="grid lg:grid-cols-12 lg:divide-x lg:divide-[var(--bd-E1E8E6)]">
            <div className="flex flex-col p-5 sm:p-6 lg:col-span-5 lg:p-7">
              {p ? (
                <div className="flex items-center gap-4">
                  {p.photo ? (
                    <button
                      type="button"
                      onClick={() => setZoomOpen(true)}
                      aria-label={tr('Enlarge photograph')}
                      className={`group relative shrink-0 rounded-full p-0.5 ring-4 transition-transform hover:scale-[1.03] ${theme.ringCls}`}
                    >
                      <Avatar src={p.photo} name={p.name} size={88} />
                      <span className="absolute -bottom-0.5 -right-0.5 grid h-6 w-6 place-items-center rounded-full bg-[var(--surface)] text-[var(--fg-173B57)] shadow ring-1 ring-[var(--bd-CBD8DC)] transition-colors group-hover:bg-[var(--bg-173B57)] group-hover:text-white">
                        <ZoomIn size={12} />
                      </span>
                    </button>
                  ) : (
                    <div className={`rounded-full p-0.5 ring-4 ${theme.ringCls}`}>
                      <Avatar src={p.photo} name={p.name} size={88} />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <CatTag t={p.category} />
                    <h2 className="mt-1.5 font-[Lexend] text-[21px] font-extrabold leading-tight tracking-[-0.4px] text-[var(--fg-173B57)] sm:text-[22px]">
                      {p.name}
                    </h2>
                    <p className="mt-0.5 text-[13.5px] text-[var(--fg-5D7380)]">{tr(p.specialty)}</p>
                  </div>
                </div>
              ) : f ? (
                <div className="flex items-start gap-4">
                  {f.photo ? (
                    <button
                      type="button"
                      onClick={() => setZoomOpen(true)}
                      aria-label={tr('Enlarge photograph')}
                      className={`group relative shrink-0 rounded-[17px] p-0.5 ring-4 transition-transform hover:scale-[1.03] ${theme.ringCls}`}
                    >
                      <FacilityThumb src={f.photo} name={f.name} size={80} rounded="rounded-[15px]" />
                      <span className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full bg-[var(--surface)] text-[var(--fg-173B57)] shadow ring-1 ring-[var(--bd-CBD8DC)] transition-colors group-hover:bg-[var(--bg-173B57)] group-hover:text-white">
                        <ZoomIn size={12} />
                      </span>
                    </button>
                  ) : (
                    <FacilityThumb src={f.photo} name={f.name} size={80} rounded="rounded-[15px]" />
                  )}
                  <div className="min-w-0 flex-1">
                    <CatTag t={f.category} />
                    <h2 className="mt-1.5 font-[Lexend] text-[21px] font-extrabold leading-tight tracking-[-0.4px] text-[var(--fg-173B57)] sm:text-[22px]">
                      {f.name}
                    </h2>
                    <p className="mt-0.5 text-[13.5px] text-[var(--fg-5D7380)]">
                      {tr(f.ownership)}
                      {f.level ? ` · ${tr('Level {n}', { n: f.level })}` : ''} · {f.county} {tr('County')}
                    </p>
                  </div>
                </div>
              ) : null}

              {/* Visual Photo Verification Cue for Active Practitioners */}
              {isValid && p && (
                <div className="mt-4 flex items-center gap-2.5 rounded-[11px] bg-[var(--bg-F2F6F7)] px-3.5 py-2.5 text-[12.5px] font-medium text-[var(--fg-3D5563)]">
                  <UserCheck size={16} className={`shrink-0 ${dark ? 'text-[#4ADE80]' : 'text-[#0A7B56]'}`} />
                  <span>{tr('Check that this photo matches the person treating you.')}</span>
                </div>
              )}

              {/* Proximity Check for Active Facilities */}
              {isValid && f && dist != null && (
                <div
                  className={`mt-4 flex items-center gap-2.5 rounded-[11px] px-3.5 py-2.5 text-[12.5px] font-medium ${
                    dist <= 2
                      ? dark
                        ? 'bg-[#0E3328] text-[#6EE7B7]'
                        : 'bg-[#E7F7F1] text-[#0A5E46]'
                      : 'bg-[var(--bg-FDF3E1)] text-[var(--fg-93600F)]'
                  }`}
                >
                  <MapPin size={16} className="shrink-0" />
                  <span>
                    {dist <= 2
                      ? tr('You are {d} from the registered location.', {
                          d: dist < 1 ? `${Math.round(dist * 1000)} m` : `${dist.toFixed(1)} km`,
                        })
                      : tr('You are {d} km from the registered location. If this certificate is displayed here, report it.', {
                          d: dist.toFixed(0),
                        })}
                  </span>
                </div>
              )}

              {/* Interactive Proximity Map for Facilities */}
              {hasFacilityMap && f && (
                <div className="mt-4">
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[var(--fg-7C909B)]">
                    <span className="font-semibold">{tr('Registered premises location')}</span>
                    <span className="font-mono">
                      {f.lat.toFixed(3)}, {f.lng.toFixed(3)}
                    </span>
                  </div>
                  <MapView points={mapPoints} lines={mapLines} className="h-[185px]" fitTo="points" />
                </div>
              )}

              {!hasFacilityMap && (
                <div className="mt-auto pt-2">
                  <VerificationFoot scan={scan} kid={cred?.kid} isWarning={!isValid} />
                </div>
              )}
            </div>

            {/* Essential Patient Particulars */}
            <div className="flex flex-col justify-between border-t border-[var(--bd-E1E8E6)] p-5 sm:p-6 lg:col-span-7 lg:border-t-0 lg:p-7">
              <div>
                <Row k={tr('Licence status')} v={<ResultStatusPill result={scan.result} dark={dark} />} />
                <Row
                  k={p ? tr('Registration no.') : tr('Facility code')}
                  v={<span className="font-mono text-[13.5px]">{subjectCode}</span>}
                />
                <Row
                  k={tr('Regulated by')}
                  v={
                    <span>
                      {tr(council.name)}{' '}
                      <span className="text-[12px] font-bold text-[var(--fg-0E6F69)]">({council.acronym})</span>
                    </span>
                  }
                />
                {scan.result !== 'REVOKED' && p && facilities.length > 0 && (
                  <Row
                    k={tr('Practises at')}
                    v={
                      <span className="flex flex-wrap justify-end gap-1.5">
                        {facilities.map((fac) => {
                          const facCredId =
                            fac.credentialId ||
                            s.credentials.find((c) => c.subjectType === 'FACILITY' && c.subjectId === fac.id)?.id
                          if (!facCredId) {
                            return (
                              <span
                                key={fac.id}
                                className="inline-flex items-center gap-1.5 rounded-[9px] border border-[var(--bd-E1E8E6)] bg-[var(--bg-F7FAF9)] px-2 py-1 text-[12.5px] font-semibold text-[var(--fg-173B57)]"
                              >
                                <FacilityThumb src={fac.photo} name={fac.name} size={20} rounded="rounded-[5px]" />
                                <span>{fac.name}</span>
                              </span>
                            )
                          }
                          return (
                            <button
                              key={fac.id}
                              type="button"
                              disabled={Boolean(busyFacility)}
                              onClick={() => openFacility(facCredId)}
                              title={tr('Verify facility {name}', { name: fac.name })}
                              className="inline-flex items-center gap-1.5 rounded-[9px] border border-[var(--bd-CBD8DC)] bg-[var(--bg-F7FAF9)] px-2 py-1 text-[12.5px] font-semibold text-[var(--fg-173B57)] transition-colors hover:border-[var(--bd-159F98)] hover:bg-[var(--bg-E3F5F2)] disabled:opacity-60"
                            >
                              <FacilityThumb src={fac.photo} name={fac.name} size={20} rounded="rounded-[5px]" />
                              <span>{fac.name}</span>
                              {busyFacility === facCredId ? (
                                <Loader2 size={12} className="animate-spin text-[var(--fg-159F98)]" />
                              ) : (
                                <ChevronRight size={13} className="text-[var(--fg-159F98)]" />
                              )}
                            </button>
                          )
                        })}
                      </span>
                    }
                  />
                )}
                {countiesText && <Row k={tr('County')} v={countiesText} />}
                {scan.result !== 'REVOKED' && (p || f) && (
                  <Row
                    k={tr('Licence valid until')}
                    v={
                      <span>
                        <span>{fmtDate((p ?? f)!.licenceExpiry)}</span>
                        {expHint && <span className={`ml-2 text-[12px] font-medium ${expHint.cls}`}>· {expHint.text}</span>}
                      </span>
                    }
                  />
                )}
                <Row k={tr('Status checked')} v={fmtTime(scan.at)} />
              </div>

              {hasFacilityMap && (
                <div className="mt-auto pt-2">
                  <VerificationFoot scan={scan} kid={cred?.kid} isWarning={!isValid} />
                </div>
              )}
            </div>
          </div>
        </article>

        {/* Path-Aware Actions */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.15fr_auto_1fr]">
          <a
            href={repeatHref}
            className="flex items-center justify-center gap-2 rounded-[13px] bg-[var(--bg-173B57)] px-4 py-3 text-[14.5px] font-bold text-white shadow-sm transition-colors hover:bg-[var(--bg-0F2C43)]"
          >
            {repeatIcon}
            {repeatLabel}
          </a>

          <button
            type="button"
            onClick={copyProof}
            className="inline-flex items-center justify-center gap-2 rounded-[13px] border border-[var(--bd-CBD8DC)] bg-[var(--surface)] px-5 py-3 text-[14px] font-semibold text-[var(--fg-173B57)] transition-colors hover:bg-[var(--bg-F2F6F7)]"
          >
            {copied ? (
              <>
                <Check size={16} className={dark ? 'text-[#4ADE80]' : 'text-[#0A7B56]'} />
                {tr('Copied proof')}
              </>
            ) : (
              <>
                <Copy size={16} />
                {tr('Copy proof')}
              </>
            )}
          </button>

          <a
            href={reportLink}
            className={`flex items-center justify-between rounded-[13px] px-4 py-3 text-[14px] font-semibold transition-colors sm:col-span-2 lg:col-span-1 ${
              isCritical
                ? dark
                  ? 'border border-[#6E2020] bg-[#3A1414] text-[#FCA5A5] hover:bg-[#4B1A1A]'
                  : 'border border-[#F5B8B8] bg-[#FEF2F2] text-[#991B1B] hover:bg-[#FEE2E2]'
                : 'border border-[var(--bd-E1E8E6)] bg-[var(--surface)] text-[var(--fg-173B57)] hover:bg-[var(--bg-F2F6F7)]'
            }`}
          >
            <span className="flex items-center gap-2">
              <Flag size={17} className={isCritical ? (dark ? 'text-[#FCA5A5]' : 'text-[#DC2626]') : 'text-[var(--fg-C2410C)]'} />
              {tr('Something not right? Report it')}
            </span>
            <ChevronRight size={17} />
          </a>
        </div>
      </div>

      {/* Tap-to-Enlarge Photo Lightbox */}
      {zoomOpen && subjectPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={tr('Verified photograph of {name}', { name: subjectName })}
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-50 grid place-items-center bg-[#061322]/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[440px] overflow-hidden rounded-[20px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label={tr('Close')}
              className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-black/55 text-white transition-colors hover:bg-black/75"
            >
              <X size={18} />
            </button>
            <img
              src={subjectPhoto}
              alt={tr('Verified photograph of {name}', { name: subjectName })}
              className="max-h-[65vh] w-full bg-[#0B2545] object-cover"
            />
            <div className="p-4">
              <CatTag t={(p ?? f)?.category ?? ''} />
              <div className="mt-1.5 font-[Lexend] text-[18px] font-extrabold text-[var(--fg-173B57)]">{subjectName}</div>
              <div className="mt-0.5 font-mono text-[12.5px] text-[var(--fg-5D7380)]">{subjectCode}</div>
            </div>
          </div>
        </div>
      )}

      {pendingFacilityCred && (
        <LocationConsentModal
          onCancel={() => setPendingFacilityCred('')}
          onResolved={(loc) => {
            const cid = pendingFacilityCred
            setPendingFacilityCred('')
            void runFacilityVerify(cid, loc)
          }}
        />
      )}
    </PortalShell>
  )
}
