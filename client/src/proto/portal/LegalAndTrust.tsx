import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  EyeOff,
  FileCheck2,
  Flag,
  KeyRound,
  Lock,
  MapPin,
  Scale,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react'
import { PortalShell } from './PortalShell'
import { href } from '../router'
import { t as tr } from '../i18n'

export function SecurityPage() {
  return (
    <PortalShell wide title={tr('Verification Security')}>
      <div className="mx-auto max-w-[1180px] px-6 py-10 md:px-12 md:py-14">
        <div className="max-w-[780px]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-E3F5F2)] px-3 py-1 text-[12px] font-bold text-[var(--fg-0E6F69)]">
            <ShieldCheck size={14} />
            {tr('Cryptographic Assurance')}
          </span>
          <h1 className="mt-4 font-[Lexend] text-[32px] font-extrabold leading-[1.12] tracking-[-1.1px] text-[var(--fg-173B57)] md:text-[40px]">
            {tr('How AfyaHakiki Protects Credential Integrity')}
          </h1>
          <p className="mt-3 text-[16px] leading-relaxed text-[var(--fg-5D7380)]">
            {tr('AfyaHakiki combines asymmetric digital signatures, real-time statutory registry lookups, and geospatial anomaly detection so forged or cloned medical certificates fail immediately.')}
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          <div className="rounded-[18px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-6 shadow-sm">
            <span className="grid h-11 w-11 place-items-center rounded-[12px] bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]">
              <KeyRound size={21} />
            </span>
            <h2 className="mt-4 font-[Lexend] text-[18px] font-bold text-[var(--fg-173B57)]">
              {tr('ECDSA P-256 Digital Signatures')}
            </h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--fg-5D7380)]">
              {tr('Every issued credential QR code contains a canonical JSON payload signed with the regulator’s ECDSA P-256 private key. Altering a single character in a name, registration number, or expiry date breaks signature verification immediately.')}
            </p>
          </div>

          <div className="rounded-[18px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-6 shadow-sm">
            <span className="grid h-11 w-11 place-items-center rounded-[12px] bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]">
              <FileCheck2 size={21} />
            </span>
            <h2 className="mt-4 font-[Lexend] text-[18px] font-bold text-[var(--fg-173B57)]">
              {tr('Real-Time Licence Standing')}
            </h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--fg-5D7380)]">
              {tr('Even when a printed certificate has a valid original signature, AfyaHakiki checks live council records on every verification so suspensions, revocations, or expired licences surface right away.')}
            </p>
          </div>

          <div className="rounded-[18px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-6 shadow-sm">
            <span className="grid h-11 w-11 place-items-center rounded-[12px] bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]">
              <MapPin size={21} />
            </span>
            <h2 className="mt-4 font-[Lexend] text-[18px] font-bold text-[var(--fg-173B57)]">
              {tr('Geospatial Clone Guard')}
            </h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--fg-5D7380)]">
              {tr('When location sharing is enabled, Haversine distance and travel-speed checks flag cloned certificates scanned across distant counties or outside registered facility premises for inspector review.')}
            </p>
          </div>
        </div>

        <div className="mt-10 rounded-[20px] bg-[var(--bg-173B57)] p-7 text-white shadow-lg md:p-9">
          <h2 className="font-[Lexend] text-[22px] font-extrabold tracking-[-0.5px]">
            {tr('Cryptographic & Operational Standards')}
          </h2>
          <p className="mt-2 max-w-[740px] text-[14px] leading-relaxed text-white/80">
            {tr('Built to align with national digital trust and public health inspection workflows across all 47 counties.')}
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['Signature Algorithm', 'ECDSA P-256 (FIPS 186-5)'],
              ['Digest Function', 'SHA-256'],
              ['Key Lifecycle', 'Non-disruptive key rotation'],
              ['Location Precision', '~110 m rounded coordinates'],
            ].map(([label, value]) => (
              <div key={label} className="rounded-[14px] border border-white/12 bg-white/8 p-4">
                <div className="text-[11px] font-bold uppercase tracking-[1.2px] text-[var(--fg-78DCC4)]">
                  {tr(label)}
                </div>
                <div className="mt-1.5 font-[Lexend] text-[15px] font-bold text-white">
                  {tr(value)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PortalShell>
  )
}

export function PrivacyPage() {
  return (
    <PortalShell wide title={tr('Privacy & Data Protection')}>
      <div className="mx-auto max-w-[1180px] px-6 py-10 md:px-12 md:py-14">
        <div className="max-w-[780px]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-E3F5F2)] px-3 py-1 text-[12px] font-bold text-[var(--fg-0E6F69)]">
            <Lock size={14} />
            {tr('Kenya Data Protection Act, 2019')}
          </span>
          <h1 className="mt-4 font-[Lexend] text-[32px] font-extrabold leading-[1.12] tracking-[-1.1px] text-[var(--fg-173B57)] md:text-[40px]">
            {tr('Privacy & Data Protection Notice')}
          </h1>
          <p className="mt-3 text-[16px] leading-relaxed text-[var(--fg-5D7380)]">
            {tr('AfyaHakiki is engineered around data minimization so patients and members of the public can verify medical credentials freely without surrendering personal identity details.')}
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <div className="rounded-[18px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]">
                <EyeOff size={20} />
              </span>
              <h2 className="font-[Lexend] text-[18px] font-bold text-[var(--fg-173B57)]">
                {tr('No Account or Identity Tracking')}
              </h2>
            </div>
            <p className="mt-3 text-[14px] leading-relaxed text-[var(--fg-5D7380)]">
              {tr('Public verification requires no registration, login, national ID, name, or phone number. Searches and QR checks are processed without profiling the individual patient or citizen performing the lookup.')}
            </p>
          </div>

          <div className="rounded-[18px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]">
                <MapPin size={20} />
              </span>
              <h2 className="font-[Lexend] text-[18px] font-bold text-[var(--fg-173B57)]">
                {tr('Optional & Rounded Geolocation')}
              </h2>
            </div>
            <p className="mt-3 text-[14px] leading-relaxed text-[var(--fg-5D7380)]">
              {tr('Sharing location during a check is strictly optional. When you consent, coordinates are rounded to three decimal places (approximately 110 metres) solely to detect impossible travel and credential cloning—exact street addresses are never stored.')}
            </p>
          </div>

          <div className="rounded-[18px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]">
                <UserCheck size={20} />
              </span>
              <h2 className="font-[Lexend] text-[18px] font-bold text-[var(--fg-173B57)]">
                {tr('Statutory Public Register Scope')}
              </h2>
            </div>
            <p className="mt-3 text-[14px] leading-relaxed text-[var(--fg-5D7380)]">
              {tr('Practitioner and facility records displayed on the portal contain only statutory licensing fields—such as full name, council registration number, professional category, approved practice premises, and current licence status.')}
            </p>
          </div>

          <div className="rounded-[18px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]">
                <ShieldCheck size={20} />
              </span>
              <h2 className="font-[Lexend] text-[18px] font-bold text-[var(--fg-173B57)]">
                {tr('Anonymous Whistleblowing Protection')}
              </h2>
            </div>
            <p className="mt-3 text-[14px] leading-relaxed text-[var(--fg-5D7380)]">
              {tr('Fraud and illegal-practice reports may be submitted completely anonymously. Optional contact details are visible only to authorized County Health Inspectors and Regulatory Administrators handling enforcement.')}
            </p>
          </div>
        </div>
      </div>
    </PortalShell>
  )
}

export function TermsPage() {
  return (
    <PortalShell wide title={tr('Terms of Use')}>
      <div className="mx-auto max-w-[1180px] px-6 py-10 md:px-12 md:py-14">
        <div className="max-w-[780px]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-E3F5F2)] px-3 py-1 text-[12px] font-bold text-[var(--fg-0E6F69)]">
            <Scale size={14} />
            {tr('Legal & Statutory Notice')}
          </span>
          <h1 className="mt-4 font-[Lexend] text-[32px] font-extrabold leading-[1.12] tracking-[-1.1px] text-[var(--fg-173B57)] md:text-[40px]">
            {tr('Terms of Use & Statutory Disclaimer')}
          </h1>
          <p className="mt-3 text-[16px] leading-relaxed text-[var(--fg-5D7380)]">
            {tr('By accessing the AfyaHakiki verification portal and registry, you agree to the conditions governing public licence lookups and regulatory data integrity.')}
          </p>
        </div>

        <div className="mt-10 max-w-[900px] space-y-5">
          <section className="rounded-[18px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-6 shadow-sm">
            <h2 className="font-[Lexend] text-[18px] font-bold text-[var(--fg-173B57)]">
              {tr('1. Scope of Verification')}
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-[var(--fg-5D7380)]">
              {tr('AfyaHakiki confirms digital signature authenticity and current licence standing as recorded in the registry. It does not substitute for clinical advice, medical diagnosis, or emergency triage.')}
            </p>
          </section>

          <section className="rounded-[18px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-6 shadow-sm">
            <h2 className="font-[Lexend] text-[18px] font-bold text-[var(--fg-173B57)]">
              {tr('2. Statutory Regulatory Framework')}
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-[var(--fg-5D7380)]">
              {tr('Licensing statuses and credential categories reflect regulatory oversight established under Kenyan health legislation, including the Medical Practitioners and Dentists Act (Cap. 253), the Pharmacy and Poisons Act (Cap. 244), the Nurses Act (Cap. 257), the Clinical Officers (Training, Registration and Licensing) Act (No. 20 of 2017), and the Health Act (No. 21 of 2017).')}
            </p>
          </section>

          <section className="rounded-[18px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-6 shadow-sm">
            <h2 className="font-[Lexend] text-[18px] font-bold text-[var(--fg-173B57)]">
              {tr('3. Acceptable Use & Prohibited Conduct')}
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-[var(--fg-5D7380)]">
              {tr('Automated bulk scraping, tampering with signed QR payloads, impersonating a licensed practitioner or facility, and submitting malicious false reports are strictly prohibited and may trigger enforcement action.')}
            </p>
          </section>

          <section className="rounded-[18px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-6 shadow-sm">
            <h2 className="font-[Lexend] text-[18px] font-bold text-[var(--fg-173B57)]">
              {tr('4. Record Discrepancies & Corrections')}
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-[var(--fg-5D7380)]">
              {tr('Licensed practitioners or facility administrators who identify an outdated status or premises entry should contact their issuing statutory council directly for official register updates.')}
            </p>
            <a
              href={href('/councils')}
              className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[var(--fg-159F98)] hover:underline"
            >
              <Building2 size={15} />
              {tr('View Statutory Health Councils directory')}
            </a>
          </section>
        </div>
      </div>
    </PortalShell>
  )
}

export function PatientSafetyPage() {
  const steps = [
    [
      '01',
      'Look for the Displayed Certificate',
      'Licensed practitioners and health facilities are required to display their current practising credential in public view at reception or consultation areas.',
    ],
    [
      '02',
      'Scan the Signed QR Code',
      'Always prefer scanning the certificate QR code so AfyaHakiki can cryptographically validate the regulator’s ECDSA P-256 signature rather than relying on paper stamps alone.',
    ],
    [
      '03',
      'Match the Verified Portrait & Premises',
      'Confirm that the verified photograph on your screen matches the clinician attending to you, and that the facility name and county match the clinic you are visiting.',
    ],
    [
      '04',
      'Check Live Standing & Validity',
      'Ensure the licence standing reads Active and has not been suspended, revoked, or expired. Never proceed with invasive treatment or restricted prescriptions if a licence is inactive.',
    ],
  ] as const

  const redFlags = [
    'Staff refuse to show a practising certificate or cover up the QR code.',
    'The verified portrait photo on AfyaHakiki does not match the person treating you.',
    'A certificate claims to belong to a clinic in a different county without authorization.',
    'The verification result returns Suspended, Revoked, Expired, or Invalid signature.',
  ]

  return (
    <PortalShell wide title={tr('Patient Safety Guide')}>
      <div className="mx-auto max-w-[1180px] px-6 py-10 md:px-12 md:py-14">
        <div className="max-w-[780px]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-E3F5F2)] px-3 py-1 text-[12px] font-bold text-[var(--fg-0E6F69)]">
            <CheckCircle2 size={14} />
            {tr('Patient Protection Checklist')}
          </span>
          <h1 className="mt-4 font-[Lexend] text-[32px] font-extrabold leading-[1.12] tracking-[-1.1px] text-[var(--fg-173B57)] md:text-[40px]">
            {tr('Patient Safety & Verification Guide')}
          </h1>
          <p className="mt-3 text-[16px] leading-relaxed text-[var(--fg-5D7380)]">
            {tr('A four-step checklist to help patients and families confirm credential authenticity before consultation, diagnostic testing, or dispensing of medicines.')}
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {steps.map(([num, title, body]) => (
            <div
              key={num}
              className="rounded-[18px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-6 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="font-[Lexend] text-[24px] font-extrabold text-[var(--fg-159F98)]">
                  {num}
                </span>
                <CheckCircle2 size={20} className="text-[var(--fg-0E6F69)]" />
              </div>
              <h2 className="mt-3 font-[Lexend] text-[18px] font-bold text-[var(--fg-173B57)]">
                {tr(title)}
              </h2>
              <p className="mt-2 text-[14px] leading-relaxed text-[var(--fg-5D7380)]">
                {tr(body)}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-10 rounded-[18px] border border-[var(--bd-F6CDBF)] bg-[var(--bg-FDECE6)] p-6 md:p-8">
          <div className="flex items-start gap-3.5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[12px] bg-[var(--bg-C2410C)] text-white shadow-sm">
              <ShieldAlert size={22} />
            </span>
            <div className="flex-1">
              <h2 className="font-[Lexend] text-[19px] font-extrabold text-[var(--fg-173B57)]">
                {tr('Warning Signs Not to Ignore')}
              </h2>
              <ul className="mt-3 space-y-2 text-[14px] text-[var(--fg-3D5563)]">
                {redFlags.map((flag) => (
                  <li key={flag} className="flex items-start gap-2">
                    <AlertTriangle size={16} className="mt-0.5 shrink-0 text-[var(--fg-A3340B)]" />
                    <span>{tr(flag)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[var(--bd-F6CDBF)] pt-5">
            <a
              href={href('/report')}
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-[var(--bg-C2410C)] px-4 py-2.5 text-[13.5px] font-semibold text-white shadow-sm hover:bg-[var(--bg-A3340B)]"
            >
              <Flag size={15} />
              {tr('Submit Anonymous Report')}
            </a>
            <a
              href={href('/councils')}
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-[var(--bd-CBD8DC)] bg-[var(--surface)] px-4 py-2.5 text-[13.5px] font-semibold text-[var(--fg-173B57)] hover:bg-[var(--bg-F2F6F7)]"
            >
              <Building2 size={15} />
              {tr('Statutory Health Councils')}
            </a>
          </div>
        </div>
      </div>
    </PortalShell>
  )
}
