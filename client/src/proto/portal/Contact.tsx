import { Building2, Flag, Mail, MapPin, Phone, ShieldAlert } from 'lucide-react'
import { PortalShell } from './PortalShell'
import { href } from '../router'
import { t as tr } from '../i18n'

const REGULATORS = [
  {
    code: 'KMPDC',
    name: 'Kenya Medical Practitioners and Dentists Council',
    role: 'Medical Doctors, Dentists, Health Institutions & Hospitals',
    location: 'KMPDC Complex, Woodlands Rd, Off Lenana Rd, Hurlingham, Nairobi',
    phone: '+254 720 771 411 / +254 20 272 8888',
    email: 'info@kmpdc.go.ke',
    web: 'kmpdc.go.ke',
  },
  {
    code: 'PPB',
    name: 'Pharmacy and Poisons Board',
    role: 'Pharmacists, Pharmaceutical Technologists, Pharmacies & Chemists',
    location: 'Lenana Road, Opposite DOD, Nairobi',
    phone: '+254 720 608 811 / +254 20 271 6905',
    email: 'info@pharmacyboardkenya.org',
    web: 'pharmacyboardkenya.org',
  },
  {
    code: 'NCK',
    name: 'Nursing Council of Kenya',
    role: 'Registered Nurses, Enrolled Nurses, Midwives & Nursing Homes',
    location: 'NCK Plaza, Kabarnet Rd, Off Ngong Rd, Nairobi',
    phone: '+254 721 920 567 / +254 20 388 2930',
    email: 'info@nckenya.com',
    web: 'nckenya.com',
  },
  {
    code: 'COC',
    name: 'Clinical Officers Council of Kenya',
    role: 'Clinical Officers, Specialized COs & Outpatient Medical Clinics',
    location: 'Ngong Rd, Opp. Nairobi Baptist Church, Nairobi',
    phone: '+254 725 705 144 / +254 20 271 2060',
    email: 'info@clinicalofficerscouncil.org',
    web: 'clinicalofficerscouncil.org',
  },
]

export default function Contact() {
  return (
    <PortalShell wide title={tr('Statutory Health Councils')}>
      <div className="mx-auto max-w-[1180px] px-6 py-10 md:px-12 md:py-14">
        <div className="max-w-[760px]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-E3F5F2)] px-3 py-1 text-[12px] font-bold text-[var(--fg-0E6F69)]">
            <Building2 size={14} />
            {tr('Official Regulatory Directory')}
          </span>
          <h1 className="mt-4 font-[Lexend] text-[32px] font-extrabold leading-[1.12] tracking-[-1.1px] text-[var(--fg-173B57)] md:text-[40px]">
            {tr('Statutory Health Councils & Whistleblowing Hotlines')}
          </h1>
          <p className="mt-3 text-[16px] text-[var(--fg-5D7380)]">
            {tr('AfyaHakiki aligns with Kenya’s statutory health councils. Use these official contacts for regulatory inquiries or report suspected violations directly.')}
          </p>
        </div>

        {/* Anonymous Whistleblower Alert Banner */}
        <div className="mt-8 rounded-[18px] border border-[var(--bd-F6CDBF)] bg-[var(--bg-FDECE6)] p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[12px] bg-[var(--bg-C2410C)] text-white shadow-sm">
                <ShieldAlert size={22} />
              </span>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-[1.5px] text-[var(--fg-A3340B)]">
                  {tr('Public Vigilance & Patient Safety')}
                </span>
                <h2 className="mt-0.5 font-[Lexend] text-[18px] font-extrabold text-[var(--fg-173B57)]">
                  {tr('Suspect an illegal facility or a fake practitioner?')}
                </h2>
                <p className="mt-1 max-w-[680px] text-[13.5px] leading-relaxed text-[var(--fg-3D5563)]">
                  {tr('Submit an anonymous report with optional GPS coordinates directly to the responsible County Health Inspectorate and central regulator.')}
                </p>
              </div>
            </div>
            <a
              href={href('/report')}
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-[var(--bg-C2410C)] px-4 py-2.5 text-[13px] font-semibold text-white shadow-sm hover:bg-[var(--bg-A3340B)]"
            >
              <Flag size={15} />
              {tr('Submit Anonymous Report')}
            </a>
          </div>
        </div>

        {/* 4 Statutory Councils Grid */}
        <div id="councils" className="mt-12">
          <h2 className="font-[Lexend] text-[22px] font-extrabold tracking-[-0.5px] text-[var(--fg-173B57)]">
            {tr('National Regulatory Councils')}
          </h2>

          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {REGULATORS.map((reg) => (
              <div key={reg.code} className="rounded-[18px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="rounded-[6px] bg-[var(--bg-173B57)] px-2.5 py-1 font-mono text-[12px] font-bold text-white">
                    {reg.code}
                  </span>
                  <span className="text-[12px] font-semibold text-[var(--fg-159F98)]">{reg.web}</span>
                </div>
                <h3 className="mt-3 font-[Lexend] text-[17px] font-bold text-[var(--fg-173B57)]">{tr(reg.name)}</h3>
                <p className="mt-1 text-[12.5px] font-semibold text-[var(--fg-0E6F69)]">{tr(reg.role)}</p>

                <div className="mt-4 space-y-2 border-t border-[var(--bd-EDF2F1)] pt-3 text-[13px] text-[var(--fg-5D7380)]">
                  <div className="flex items-start gap-2">
                    <MapPin size={15} className="mt-0.5 shrink-0 text-[var(--fg-7C909B)]" />
                    <span>{tr(reg.location)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone size={15} className="shrink-0 text-[var(--fg-7C909B)]" />
                    <span className="font-medium text-[var(--fg-173B57)]">{reg.phone}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail size={15} className="shrink-0 text-[var(--fg-7C909B)]" />
                    <span>{reg.email}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PortalShell>
  )
}
