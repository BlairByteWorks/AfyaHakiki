import { useState } from 'react'
import { ChevronDown, ChevronRight, ChevronUp, Flag, QrCode, Search } from 'lucide-react'
import { PortalShell } from './PortalShell'
import { href } from '../router'
import { inputCls } from '../ui'
import { t as tr } from '../i18n'

type FaqItem = { q: string; a: string; cat: 'verify' | 'qr' | 'fraud' | 'privacy' }

const FAQS: FaqItem[] = [
  {
    cat: 'qr',
    q: 'How do I verify if a practitioner or health facility is licensed?',
    a: 'Locate the official practising or facility certificate displayed at the premises and open "Scan a QR Certificate" on AfyaHakiki. Scanning the QR code verifies the regulator’s ECDSA digital signature and displays the live licence status, category, and verified photograph or registered GPS location.',
  },
  {
    cat: 'verify',
    q: 'Can I check a practitioner or facility without scanning a QR code?',
    a: 'Yes. Open "Search Registry", choose Practitioner or Facility, and type at least 3 characters of the name, registration number, or facility code. You will see matching records with their live status, regulated category, and county, though scanning the QR code is recommended for full cryptographic proof.',
  },
  {
    cat: 'qr',
    q: 'What should I do if a facility has no licence on display or refuses verification?',
    a: 'Licensed health facilities and practitioners in Kenya are required to display valid practising credentials openly. If a clinic or practitioner refuses to show their licence or the photo on AfyaHakiki does not match the person attending to you, submit an anonymous report immediately via "Report a Concern".',
  },
  {
    cat: 'fraud',
    q: 'What happens after I submit a fraud or illegal facility report?',
    a: 'Your report is routed to the County Health Inspector for that specific county as well as the central Regulatory Administrator. The county inspector conducts a field verification, records findings, and escalates confirmed violations for regulatory enforcement or suspension.',
  },
  {
    cat: 'fraud',
    q: 'How does AfyaHakiki detect cloned or shared certificates?',
    a: 'When users consent to share approximate location during a QR check, AfyaHakiki evaluates Haversine distance and time between scans. If the same certificate is scanned across distant counties at an impossible travel speed or far from its registered facility GPS coordinates, an anomaly alert is raised automatically.',
  },
  {
    cat: 'privacy',
    q: 'Is my identity or exact address recorded when I verify a licence?',
    a: 'No. Verification requires no account, name, or phone number. Location sharing is optional, and when shared, coordinates are rounded to 3 decimal places (approximately 110 metres) so your exact pinpoint position is never stored.',
  },
  {
    cat: 'verify',
    q: 'What do the practitioner registration prefixes stand for?',
    a: 'Prefixes identify the licensing council: KMPDC/D (Medical Doctors), KMPDC/DN (Dentists), NCK/RN (Registered Nurses), COC/CO (Clinical Officers), PPB/PH (Pharmacists), PPB/PT (Pharmaceutical Technologists), KMLTTB/LT (Laboratory Technologists), PCK/PT (Physiotherapists), and KNDI/ND (Nutritionists).',
  },
]

export default function Help() {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<'all' | 'verify' | 'qr' | 'fraud' | 'privacy'>('all')
  const [openIdx, setOpenIdx] = useState<number | null>(0)

  const filtered = FAQS.filter((f) => {
    const matchCat = cat === 'all' || f.cat === cat
    const matchQ = !q.trim() || (f.q + ' ' + f.a).toLowerCase().includes(q.toLowerCase())
    return matchCat && matchQ
  })

  return (
    <PortalShell wide title={tr('Help Centre & FAQs')}>
      <div className="mx-auto max-w-[1180px] px-6 py-10 md:px-12 md:py-14">
        <div className="max-w-[740px]">
          <h1 className="font-[Lexend] text-[32px] font-extrabold leading-[1.12] tracking-[-1.1px] text-[var(--fg-173B57)] md:text-[40px]">
            {tr('Help Centre & Frequently Asked Questions')}
          </h1>
          <p className="mt-3 text-[16px] text-[var(--fg-5D7380)]">
            {tr('Answers on verifying practitioners and health facilities, scanning QR certificates, privacy protection, and reporting suspected fraud.')}
          </p>

          <div className="relative mt-6">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--fg-7C909B)]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={tr('Search questions, e.g. QR code, facility, privacy, report...')}
              className={inputCls + ' py-3.5 pl-11 text-[15px] shadow-sm'}
            />
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'All Questions'],
                ['verify', 'Registry Verification'],
                ['qr', 'QR Certificates'],
                ['fraud', 'Fraud & Alerts'],
                ['privacy', 'Privacy'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setCat(id)}
                className={`rounded-[8px] px-3 py-1.5 text-[12.5px] font-semibold transition-colors ${
                  cat === id
                    ? 'bg-[var(--bg-173B57)] text-white'
                    : 'bg-[var(--surface)] text-[var(--fg-3D5563)] ring-1 ring-[var(--bd-E1E8E6)] hover:bg-[var(--bg-F2F6F7)]'
                }`}
              >
                {tr(label)}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 max-w-[860px]">
          <div className="divide-y divide-[var(--bd-EDF2F1)] rounded-[18px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] shadow-sm">
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-[14px] text-[var(--fg-7C909B)]">
                {tr('No questions match your search. Try different keywords or view the Statutory Health Councils page.')}
              </div>
            ) : (
              filtered.map((item, idx) => (
                <div key={item.q} className="p-5">
                  <button
                    type="button"
                    onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
                    className="flex w-full items-start justify-between gap-4 text-left font-[Lexend] text-[16px] font-bold text-[var(--fg-173B57)]"
                  >
                    <span>{tr(item.q)}</span>
                    <span className="shrink-0 text-[var(--fg-159F98)]">
                      {openIdx === idx ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    </span>
                  </button>
                  {openIdx === idx && (
                    <p className="mt-3 text-[14.5px] leading-relaxed text-[var(--fg-5D7380)]">
                      {tr(item.a)}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="mt-12 grid max-w-[860px] gap-4 sm:grid-cols-2">
          <div className="rounded-[16px] border border-[var(--bd-F6CDBF)] bg-[var(--bg-FDECE6)] p-5">
            <span className="grid h-10 w-10 place-items-center rounded-[10px] bg-[var(--surface)] text-[var(--fg-C2410C)]">
              <Flag size={20} />
            </span>
            <h3 className="mt-3 font-[Lexend] text-[16px] font-bold text-[var(--fg-173B57)]">
              {tr('Suspect an illegal facility or a fake practitioner?')}
            </h3>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--fg-3D5563)]">
              {tr('Submit an anonymous report directly to the county health inspectorate and central regulator.')}
            </p>
            <a href={href('/report')} className="mt-3 inline-flex items-center gap-1 text-[13px] font-bold text-[var(--fg-C2410C)] hover:underline">
              {tr('Report a Concern')} <ChevronRight size={14} />
            </a>
          </div>

          <div className="rounded-[16px] border border-[var(--bd-BFE7E0)] bg-[var(--bg-E3F5F2)] p-5">
            <span className="grid h-10 w-10 place-items-center rounded-[10px] bg-[var(--surface)] text-[var(--fg-0E6F69)]">
              <QrCode size={20} />
            </span>
            <h3 className="mt-3 font-[Lexend] text-[16px] font-bold text-[var(--fg-173B57)]">
              {tr('Have a certificate in front of you?')}
            </h3>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--fg-3D5563)]">
              {tr('Open the QR scanner to validate its digital signature and live licence standing.')}
            </p>
            <a href={href('/scan')} className="mt-3 inline-flex items-center gap-1 text-[13px] font-bold text-[var(--fg-0E6F69)] hover:underline">
              {tr('Open QR Scanner')} <ChevronRight size={14} />
            </a>
          </div>
        </div>
      </div>
    </PortalShell>
  )
}
