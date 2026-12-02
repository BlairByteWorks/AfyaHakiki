import { useState } from 'react'
import { ArrowLeft, BadgeCheck, Building2, Printer, ShieldAlert } from 'lucide-react'
import { statusResult, subjectOf, useApiStatus, useStore } from '../store'
import { Brand, Mark, QrImage, fmtDate } from '../ui'
import { t as tr, tv, useLang } from '../i18n'

type CouncilInfo = { acronym: string; name: string; act: string }

function resolveCouncil(kind: 'P' | 'F', category: string): CouncilInfo {
  if (kind === 'P') {
    switch (category) {
      case 'Doctor / Specialist':
      case 'Dentist':
        return {
          acronym: 'KMPDC',
          name: 'Kenya Medical Practitioners and Dentists Council',
          act: 'Medical Practitioners and Dentists Act (Cap. 253)',
        }
      case 'Nurse':
        return {
          acronym: 'NCK',
          name: 'Nursing Council of Kenya',
          act: 'Nurses and Midwives Act (Cap. 257)',
        }
      case 'Clinical Officer':
        return {
          acronym: 'COC',
          name: 'Clinical Officers Council of Kenya',
          act: 'Clinical Officers Act (Cap. 260)',
        }
      case 'Pharmacist':
      case 'Pharmaceutical Technologist':
        return {
          acronym: 'PPB',
          name: 'Pharmacy and Poisons Board',
          act: 'Pharmacy and Poisons Act (Cap. 244)',
        }
      case 'Laboratory Technologist':
        return {
          acronym: 'KMLTTB',
          name: 'Kenya Medical Laboratory Technicians and Technologists Board',
          act: 'Medical Laboratory Technicians and Technologists Act (No. 10 of 1999)',
        }
      case 'Physiotherapist':
        return {
          acronym: 'PCK',
          name: 'Physiotherapy Council of Kenya',
          act: 'Physiotherapists Act (No. 20 of 2014)',
        }
      case 'Nutritionist':
        return {
          acronym: 'KNDI',
          name: 'Kenya Nutritionists and Dieticians Institute',
          act: 'Nutritionists and Dieticians Act (No. 18 of 2007)',
        }
    }
  }

  switch (category) {
    case 'Pharmacy':
      return {
        acronym: 'PPB',
        name: 'Pharmacy and Poisons Board',
        act: 'Pharmacy and Poisons Act (Cap. 244)',
      }
    case 'Laboratory':
      return {
        acronym: 'KMLTTB',
        name: 'Kenya Medical Laboratory Technicians and Technologists Board',
        act: 'Medical Laboratory Technicians and Technologists Act (No. 10 of 1999)',
      }
    case 'Nursing Home':
      return {
        acronym: 'NCK / KMPDC',
        name: 'Nursing Council of Kenya & Joint Health Inspections',
        act: 'Nurses and Midwives Act (Cap. 257)',
      }
    case 'Medical Clinic':
      return {
        acronym: 'COC / KMPDC',
        name: 'Clinical Officers Council & KMPDC Joint Registry',
        act: 'Health Act (No. 21 of 2017)',
      }
    default:
      return {
        acronym: 'KMPDC',
        name: 'Kenya Medical Practitioners and Dentists Council',
        act: 'Medical Practitioners and Dentists Act (Cap. 253)',
      }
  }
}

function fmtCoord(value: number, pos: string, neg: string) {
  return `${Math.abs(value).toFixed(4)}° ${value >= 0 ? pos : neg}`
}

function LicencePortrait({ src, name }: { src?: string; name: string }) {
  const [err, setErr] = useState(false)
  const initials = name
    .replace(/^Dr\.\s*/, '')
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
  return (
    <div className="relative h-[104px] w-[86px] shrink-0 overflow-hidden rounded-[8px] border border-[#B8C8CE] bg-[#EBF1F3] p-[3px] shadow-sm">
      {src && !err ? (
        <img
          src={src}
          alt={tr('Verified photograph of {name}', { name })}
          onError={() => setErr(true)}
          className="h-full w-full rounded-[5px] object-cover object-top"
        />
      ) : (
          <span className="grid h-full w-full place-items-center rounded-[5px] bg-[#DDE7F0] font-[Lexend] text-[24px] font-extrabold text-[#0B2545]">
          {initials}
        </span>
      )}
    </div>
  )
}

function FacilityCertificatePhoto({ src, name }: { src?: string; name: string }) {
  const [err, setErr] = useState(false)
  return (
    <div className="relative grid h-[88px] w-[112px] shrink-0 place-items-center overflow-hidden rounded-[8px] border border-[#B8C8CE] bg-[#F2F7FB] p-[3px] text-[#0B2545] shadow-sm">
      {src && !err ? (
        <img
          src={src}
          alt={tr('Verified photograph of {name}', { name })}
          onError={() => setErr(true)}
          className="h-full w-full rounded-[5px] object-cover"
        />
      ) : (
        <Building2 size={34} strokeWidth={1.7} />
      )}
    </div>
  )
}

function RegulatorySeal() {
  return (
    <div className="relative grid h-[76px] w-[76px] place-items-center" aria-hidden="true">
      <svg viewBox="0 0 120 120" className="h-full w-full">
        <defs>
          <path
            id="afh-seal-arc"
            d="M 60,60 m -43,0 a 43,43 0 1,1 86,0 a 43,43 0 1,1 -86,0"
          />
        </defs>
        <circle cx="60" cy="60" r="56" fill="#F8FAFD" stroke="#0B2545" strokeWidth="2" />
        <circle cx="60" cy="60" r="51" fill="none" stroke="#1D84DB" strokeWidth="1" strokeDasharray="3 2.5" />
        <circle cx="60" cy="60" r="32" fill="#FFFFFF" stroke="#0B2545" strokeWidth="1.4" />
        <text fill="#0B2545" fontSize="7.3" fontWeight="700" letterSpacing="1.85">
          <textPath href="#afh-seal-arc" startOffset="3%">
            REPUBLIC OF KENYA • AFYAHAKIKI REGISTRY •
          </textPath>
        </text>
      </svg>
      <div className="pointer-events-none absolute inset-0 grid place-items-center">
        <Mark size={26} />
      </div>
    </div>
  )
}

/** Printable statutory Certificate of Practice / Facility Operating Licence (FR7). */
export default function Certificate({ id }: { id: string }) {
  useLang()
  const s = useStore((st) => st)
  const api = useApiStatus()
  const c = s.credentials.find((x) => x.id === id)

  if (!c) {
    return (
      <div className="theme-light grid min-h-screen place-items-center bg-[#E5ECEA] p-10 text-[14px] font-medium text-[#3D5563]">
        {api.busy ? tr('Loading official credential…') : tr('Credential not found.')}
      </div>
    )
  }

  const sub = subjectOf(s, c)
  if ((sub.kind === 'P' && !sub.p) || (sub.kind === 'F' && !sub.f)) {
    return (
      <div className="theme-light grid min-h-screen place-items-center bg-[#E5ECEA] p-10 text-[14px] font-medium text-[#3D5563]">
        {api.busy ? tr('Loading official credential…') : tr('Credential not found.')}
      </div>
    )
  }

  const isPrac = sub.kind === 'P'
  const name = isPrac ? sub.p.name : sub.f.name
  const council = resolveCouncil(sub.kind, isPrac ? sub.p.category : sub.f.category)
  const live = statusResult(c)

  const affiliatedFacilities = isPrac
    ? sub.p.facilityIds
        .map((fid) => s.facilities.find((f) => f.id === fid))
        .filter((f): f is NonNullable<typeof f> => Boolean(f))
    : []

  const standingMeta = {
    VALID: {
      label: tr('Active Standing'),
      cls: 'bg-[#E6F2FD] text-[#1D84DB] ring-[#B8DCFA]',
      icon: <BadgeCheck size={13} />,
    },
    SUSPENDED: {
      label: tr('Suspended Standing'),
      cls: 'bg-[#FDF3E1] text-[#93600F] ring-[#F3DDB3]',
      icon: <ShieldAlert size={13} />,
    },
    EXPIRED: {
      label: tr('Expired Standing'),
      cls: 'bg-[#FDF3E1] text-[#93600F] ring-[#F3DDB3]',
      icon: <ShieldAlert size={13} />,
    },
    REVOKED: {
      label: tr('Revoked Standing'),
      cls: 'bg-[#FDECE6] text-[#A3340B] ring-[#F6CDBF]',
      icon: <ShieldAlert size={13} />,
    },
    INVALID_SIGNATURE: {
      label: tr('Not verified'),
      cls: 'bg-[#FDECE6] text-[#A3340B] ring-[#F6CDBF]',
      icon: <ShieldAlert size={13} />,
    },
    NOT_FOUND: {
      label: tr('Not found'),
      cls: 'bg-[#FDECE6] text-[#A3340B] ring-[#F6CDBF]',
      icon: <ShieldAlert size={13} />,
    },
  }[live]

  const digestPreview = c.payloadHash
    ? `${c.payloadHash.slice(0, 16)}…${c.payloadHash.slice(-12)}`
    : c.signature
      ? `${c.signature.slice(0, 22)}…`
      : tr('Signed Electronic Record')

  return (
    <div className="cert-page-wrap theme-light min-h-screen bg-[#E4ECEA] px-4 py-8 print:min-h-0 print:bg-white print:p-0">
      <style>{`
        @media print {
          @page { size: A4 landscape; margin: 0; }
          html, body, #root, .cert-page-wrap {
            width: 297mm !important;
            height: 210mm !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            overflow: hidden !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .cert-sheet {
            box-sizing: border-box !important;
            width: 297mm !important;
            height: 210mm !important;
            max-width: none !important;
            max-height: 210mm !important;
            margin: 0 !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            break-inside: avoid;
            page-break-inside: avoid;
            display: flex !important;
            flex-direction: column !important;
          }
          .cert-canvas {
            flex: 1 1 auto !important;
            display: flex !important;
            flex-direction: column !important;
          }
          .cert-inner {
            flex: 1 1 auto !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
          }
        }
      `}</style>

      {/* Action bar (hidden when printing) */}
      <div className="mx-auto mb-4 flex max-w-[960px] items-center justify-between print:hidden">
        <button
          type="button"
          onClick={() => window.history.back()}
          className="inline-flex items-center gap-1.5 rounded-[10px] bg-white px-3.5 py-2 text-[13.5px] font-semibold text-[#0B2545] shadow-sm ring-1 ring-[#CFDCE5] hover:bg-[#F5F8FA]"
        >
          <ArrowLeft size={15} />
          {tr('Back')}
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-[10px] bg-[#0B2545] px-4 py-2 text-[13.5px] font-semibold text-white shadow-sm hover:bg-[#07192F]"
        >
          <Printer size={15} />
          {tr('Print certificate')}
        </button>
      </div>

      {/* Official Certificate Sheet */}
      <article className="cert-sheet relative mx-auto flex max-w-[960px] flex-col overflow-hidden rounded-[6px] bg-[linear-gradient(135deg,#0B2545_0%,#1D84DB_32%,#3BA0F2_50%,#1D84DB_68%,#0B2545_100%)] p-[8px] shadow-[0_20px_50px_rgba(11,37,69,0.14)] print:max-w-none print:rounded-none print:p-[4.5mm] print:shadow-none">
        <div className="cert-canvas relative flex flex-1 flex-col bg-white">
          {/* Security double frame & corner brackets */}
          <div className="pointer-events-none absolute inset-[6px] rounded-[2px] border-[1.5px] border-[#0B2545] print:inset-[3mm]" />
          <div className="pointer-events-none absolute inset-[10px] rounded-[1px] border border-[#3BA0F2]/65 print:inset-[4.5mm]" />
          <span className="pointer-events-none absolute top-[14px] left-[14px] h-3.5 w-3.5 border-t-2 border-l-2 border-[#1D84DB] print:top-[6mm] print:left-[6mm]" />
          <span className="pointer-events-none absolute top-[14px] right-[14px] h-3.5 w-3.5 border-t-2 border-r-2 border-[#1D84DB] print:top-[6mm] print:right-[6mm]" />
          <span className="pointer-events-none absolute bottom-[14px] left-[14px] h-3.5 w-3.5 border-b-2 border-l-2 border-[#1D84DB] print:bottom-[6mm] print:left-[6mm]" />
          <span className="pointer-events-none absolute right-[14px] bottom-[14px] h-3.5 w-3.5 border-r-2 border-b-2 border-[#1D84DB] print:right-[6mm] print:bottom-[6mm]" />

          {/* Subtle central security guilloche watermark */}
          <div className="pointer-events-none absolute inset-0 grid place-items-center opacity-[0.035]" aria-hidden="true">
            <div className="relative grid h-[340px] w-[340px] place-items-center">
              <svg viewBox="0 0 200 200" className="h-full w-full">
                <circle cx="100" cy="100" r="94" fill="none" stroke="#0B2545" strokeWidth="1.5" />
                <circle cx="100" cy="100" r="82" fill="none" stroke="#0B2545" strokeWidth="1" strokeDasharray="4 3" />
                <circle cx="100" cy="100" r="68" fill="none" stroke="#0B2545" strokeWidth="1.2" />
                <circle cx="100" cy="100" r="52" fill="none" stroke="#0B2545" strokeWidth="0.8" />
              </svg>
              <div className="absolute">
                <Mark size={92} />
              </div>
            </div>
          </div>

          <div className="cert-inner relative flex flex-1 flex-col justify-between px-9 pt-8 pb-7 sm:px-11 sm:pt-9 sm:pb-8 print:px-[13mm] print:py-[10mm]">
            {/* Upper Band: Authority Header, Formal Title & Status Alert */}
            <div>
              {/* Top Authority Header */}
              <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DCE5EC] pb-4 print:pb-3">
                <Brand forceLight sub={tr('National Health Licensing Registry')} />
                <div className="text-right">
                  <div className="text-[11px] font-extrabold uppercase tracking-[2px] text-[#0B2545]">
                    {tr('Republic of Kenya')}
                  </div>
                  <div className="mt-0.5 text-[12px] font-semibold text-[#334E68]">
                    {tr(council.name)}
                  </div>
                  <div className="mt-1 inline-block rounded-[3px] border border-[#D4E0EA] bg-[#F6F9FC] px-2 py-[2px] font-mono text-[10px] font-semibold uppercase tracking-[0.8px] text-[#556D84]">
                    {tr('Form AFH-01 · Pilot Registry Edition')}
                  </div>
                </div>
              </header>

              {/* Formal Title Banner */}
              <div className="mt-4 border-b border-[#E6EEF5] pb-4 text-center print:mt-3 print:pb-3">
                <div className="text-[10.5px] font-bold uppercase tracking-[2.2px] text-[#1D84DB]">
                  {isPrac ? tr('Statutory Practising Credential') : tr('Statutory Facility Operating Credential')} · {council.acronym}
                </div>
                <h1 className="mt-1 font-[Lexend] text-[25px] font-extrabold uppercase tracking-[1.4px] text-[#0B2545] sm:text-[28px] print:mt-1 print:text-[26px]">
                  {isPrac ? tr('Certificate of Practice') : tr('Health Facility Operating Licence')}
                </h1>
                <p className="mx-auto mt-1 max-w-[690px] text-[12px] leading-relaxed text-[#4E6573] print:text-[11.5px] print:leading-snug">
                  {isPrac
                    ? tr('Be it known that the practitioner named hereunder is duly registered and licensed to engage in professional health practice within the Republic of Kenya.')
                    : tr('Be it known that the health institution named hereunder is duly inspected, registered, and licensed to operate health premises within the Republic of Kenya.')}
                </p>
              </div>

              {/* Non-active status alert banner if suspended, revoked, or expired */}
              {live !== 'VALID' && (
                <div className="mt-4 flex items-center gap-2 rounded-[6px] border border-[#F3C6B6] bg-[#FDECE6] px-3.5 py-2 text-[12px] font-semibold text-[#9A2E08] print:mt-2.5 print:py-1.5 print:text-[11px]">
                  <ShieldAlert size={15} className="shrink-0" />
                  <span>
                    {tr('Notice: This credential is currently marked as {status} in the National Digital Health Registry.', {
                      status: tv(live),
                    })}
                  </span>
                </div>
              )}
            </div>

            {/* Middle Band: Holder & Schedule (Left) + Cryptographic QR Seal (Right) */}
            <div className="mt-5 grid items-start gap-6 sm:grid-cols-[1fr_212px] print:mt-0 print:grid-cols-[1fr_224px] print:gap-6">
            <div>
              {/* Holder Identity Row */}
              <div className="flex items-center gap-4">
                {isPrac ? (
                  <LicencePortrait src={sub.p.photo} name={name} />
                ) : (
                  <FacilityCertificatePhoto src={sub.f.photo} name={name} />
                )}

                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-bold uppercase tracking-[1.5px] text-[#6E8490]">
                    {isPrac ? tr('Registered Holder') : tr('Registered Health Institution')}
                  </div>
                  <h2 className="mt-0.5 font-[Lexend] text-[24px] font-extrabold leading-[1.15] tracking-[-0.5px] text-[#0B2545] sm:text-[26px]">
                    {name}
                  </h2>

                  {/* Split Title & Specialty / Facility Classification Summary */}
                  <div className="mt-2.5 grid grid-cols-1 gap-2 rounded-[6px] border border-[#DCE6EF] bg-[#F8FAFD] px-3 py-2 sm:grid-cols-2 sm:gap-4">
                    <div>
                      <div className="text-[9.5px] font-bold uppercase tracking-[1.1px] text-[#738995]">
                        {isPrac ? tr('Professional Title') : tr('Facility Category')}
                      </div>
                      <div className="mt-0.5 text-[13px] font-bold text-[#0B2545]">
                        {isPrac ? tv(sub.p.category) : tv(sub.f.category)}
                      </div>
                    </div>
                    <div className="border-t border-[#E3ECF3] pt-1.5 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
                      <div className="text-[9.5px] font-bold uppercase tracking-[1.1px] text-[#738995]">
                        {isPrac ? tr('Registered Specialty') : tr('KEPH Tier & Ownership')}
                      </div>
                      <div className="mt-0.5 text-[13px] font-bold text-[#1D84DB]">
                        {isPrac
                          ? tv(sub.p.specialty)
                          : `${sub.f.level ? tr('Level {n}', { n: sub.f.level }) : tr('Stand-alone Unit')} · ${tv(sub.f.ownership)}`}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Structured Official Licence Particulars */}
              <dl className="mt-4 overflow-hidden rounded-[7px] border border-[#D8E2EC] bg-white text-[12.5px] print:mt-2.5 print:text-[11.5px]">
                <div className="grid grid-cols-1 divide-y divide-[#E5EEF5] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                  <div className="px-3 py-2">
                    <dt className="text-[9.5px] font-bold uppercase tracking-[1px] text-[#738995]">
                      {isPrac ? tr('Council Reg. No.') : tr('KMHFL Facility Code')}
                    </dt>
                    <dd className="mt-0.5 font-mono text-[13px] font-bold text-[#0B2545]">
                      {isPrac ? sub.p.regNo : sub.f.code}
                    </dd>
                  </div>
                  <div className="px-3 py-2">
                    <dt className="text-[9.5px] font-bold uppercase tracking-[1px] text-[#738995]">
                      {isPrac ? tr('County of Practice') : tr('Registered County')}
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[#0B2545]">
                      {isPrac
                        ? sub.p.counties && sub.p.counties.length > 1
                          ? sub.p.counties.join(', ')
                          : tr('{county} County', { county: sub.p.county })
                        : tr('{county} County', { county: sub.f.county })}
                    </dd>
                  </div>
                  <div className="px-3 py-2">
                    <dt className="text-[9.5px] font-bold uppercase tracking-[1px] text-[#738995]">
                      {tr('Regulatory Authority')}
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[#0B2545]">{council.acronym}</dd>
                  </div>
                </div>

                <div className="grid grid-cols-2 divide-x divide-y divide-[#E5EEF5] border-t border-[#E5EEF5] sm:grid-cols-4 sm:divide-y-0">
                  <div className="px-3 py-2">
                    <dt className="text-[9.5px] font-bold uppercase tracking-[1px] text-[#738995]">
                      {tr('Date of Issue')}
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[#0B2545]">{fmtDate(c.issuedAt)}</dd>
                  </div>
                  <div className="px-3 py-2">
                    <dt className="text-[9.5px] font-bold uppercase tracking-[1px] text-[#738995]">
                      {tr('Valid until')}
                    </dt>
                    <dd className="mt-0.5 font-bold text-[#0B2545]">{live === 'REVOKED' ? '—' : fmtDate(c.expiresAt)}</dd>
                  </div>
                  <div className="px-3 py-2">
                    <dt className="text-[9.5px] font-bold uppercase tracking-[1px] text-[#738995]">
                      {tr('Credential Serial')}
                    </dt>
                    <dd className="mt-0.5 font-mono font-bold text-[#0B2545]">{c.id}</dd>
                  </div>
                  <div className="px-3 py-2">
                    <dt className="text-[9.5px] font-bold uppercase tracking-[1px] text-[#738995]">
                      {tr('Signing Key ID')}
                    </dt>
                    <dd className="mt-0.5 truncate font-mono text-[11.5px] font-semibold text-[#0B2545]">
                      {c.kid}
                    </dd>
                  </div>
                </div>

                <div className="border-t border-[#E5EEF5] bg-[#FAFCFF] px-3 py-2">
                  <dt className="text-[9.5px] font-bold uppercase tracking-[1px] text-[#738995]">
                    {isPrac ? tr('Authorized Practice Premises') : tr('Registered Premises Coordinates')}
                  </dt>
                  <dd className="mt-0.5 text-[12px] font-semibold text-[#2A4555]">
                    {isPrac
                      ? affiliatedFacilities.length > 0
                        ? affiliatedFacilities.map((f) => `${f.name} (${f.code})`).join(' · ')
                        : tr('Registered Health Facilities · {county} County', { county: sub.p.county })
                      : `${fmtCoord(sub.f.lat, 'N', 'S')}, ${fmtCoord(sub.f.lng, 'E', 'W')} · ${tr('Geospatially Verified Health Premises')}`}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Cryptographic QR Verification Panel */}
            <div className="rounded-[8px] border border-[#CFDCE5] bg-[#F8FAFD] p-3 text-center">
              <div className="text-[9.5px] font-extrabold uppercase tracking-[1.6px] text-[#0B2545]">
                {tr('Cryptographic Seal')}
              </div>
              <div className="mt-2 inline-block rounded-[6px] border border-[#DCE6EF] bg-white p-2 shadow-[0_1px_3px_rgba(11,37,69,0.06)]">
                <QrImage text={c.qrText || c.id} size={168} className="mx-auto block" />
              </div>
              <div className="mt-2.5">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-[3px] text-[11px] font-bold ring-1 ring-inset ${standingMeta.cls}`}
                >
                  {standingMeta.icon}
                  {standingMeta.label}
                </span>
              </div>
              <div className="mt-1.5 font-mono text-[10px] font-semibold tracking-[0.4px] text-[#556D84]">
                ECDSA P-256 · SHA-256
              </div>
            </div>
          </div>

            {/* Lower Band: Registrar Attestation, Official Seal & Statutory Conditions */}
            <div>
              {/* Registrar Attestation, Official Seal & Digital Fingerprint */}
              <div className="mt-5 grid items-center gap-4 border-t border-[#D8E2EC] pt-3.5 sm:grid-cols-[1fr_auto_1fr] print:mt-0 print:pt-3">
                <div>
                  <svg width="136" height="24" viewBox="0 0 160 28" fill="none" aria-hidden="true" className="text-[#0B2545]">
                    <path
                      d="M6 21c12-13 21-16 25-8 3 6-4 11 4 9 9-2 21-15 28-14 4 1-2 11 5 11 8 0 18-10 26-10 5 0 4 7 11 7 9 0 22-8 39-6"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="mt-0.5 w-48 border-t border-[#9EB0B8] pt-1 text-[11.5px] font-bold text-[#0B2545]">
                    {tr('Office of the Registrar')}
                  </div>
                  <div className="text-[10.5px] text-[#556D84]">{tr(council.name)}</div>
                </div>

                <div className="justify-self-center">
                  <RegulatorySeal />
                </div>

                <div className="sm:text-right">
                  <div className="text-[9.5px] font-bold uppercase tracking-[1.1px] text-[#738995]">
                    {tr('Digital Signature Fingerprint (SHA-256)')}
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] font-semibold text-[#0B2545]">
                    {digestPreview}
                  </div>
                  <div className="mt-1 text-[10.5px] text-[#5D7380]">
                    {tr('Issued via AfyaHakiki National Registry')} · {tr('Form AFH-01')}
                  </div>
                </div>
              </div>

              {/* Official Statutory Conditions Footer */}
              <footer className="mt-3.5 border-t border-[#E6EEEE] pt-2.5 text-center text-[10.5px] leading-relaxed text-[#526875] print:mt-2.5 print:pt-2 print:text-[9.5px] print:leading-snug">
                {isPrac
                  ? tr(
                      'Issued pursuant to the {act} and the Health Laws of the Republic of Kenya. This Certificate of Practice remains the property of the issuing regulatory council, shall be displayed conspicuously at the authorized place of practice, and remains valid only while in active standing on the National Digital Health Registry.',
                      { act: tr(council.act) },
                    )
                  : tr(
                      'Issued pursuant to the {act} and the Health Laws of the Republic of Kenya. This Operating Licence remains the property of the issuing regulatory authority, shall be displayed conspicuously at the registered health premises, and remains valid only while in active standing on the National Digital Health Registry.',
                      { act: tr(council.act) },
                    )}
              </footer>
            </div>
          </div>
        </div>
      </article>
    </div>
  )
}