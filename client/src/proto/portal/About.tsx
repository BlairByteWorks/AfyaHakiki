import { CheckCircle2, ChevronRight, Fingerprint, Lock, MapPin, QrCode, Search, Shield, ShieldCheck } from 'lucide-react'
import { PortalShell } from './PortalShell'
import { href } from '../router'
import { t as tr } from '../i18n'
import { useTheme } from '../theme'
import { Mark } from '../ui'

export default function About() {
  const dark = useTheme() === 'dark'

  const fraudChallenges = [
    {
      num: '01',
      title: 'Unlicensed Practitioners',
      body: 'Unqualified individuals posing as doctors, nurses, or clinical officers endanger patient lives and dispense restricted medicines unlawfully.',
      icon: <Shield size={20} />,
      badgeCls: dark ? 'bg-rose-400/15 text-rose-300' : 'bg-rose-50 text-rose-600',
    },
    {
      num: '02',
      title: 'Forged Paper Certificates',
      body: 'Laminated wall certificates and photocopies with edited names or forged stamps cannot be distinguished from genuine licences by the naked eye.',
      icon: <Lock size={20} />,
      badgeCls: dark ? 'bg-amber-400/15 text-amber-300' : 'bg-amber-50 text-amber-600',
    },
    {
      num: '03',
      title: 'Credential Renting & Cloning',
      body: 'Genuine registration numbers are sometimes copied and displayed across multiple distant clinics simultaneously—behaviour our geospatial anomaly rules flag automatically.',
      icon: <MapPin size={20} />,
      badgeCls: dark ? 'bg-[#5EB6FA]/15 text-[#9CD4FF]' : 'bg-[#E6F2FD] text-[#1D84DB]',
    },
  ] as const

  const assurances = [
    {
      num: '01',
      text: 'Tamper-evident: altering even one character invalidates the digital signature immediately.',
    },
    {
      num: '02',
      text: 'Live licence standing: suspensions, revocations, and expiries show on the very next check.',
    },
    {
      num: '03',
      text: 'Visual identity match: verified portrait and facility GPS anchor prevent impersonation.',
    },
  ] as const

  return (
    <PortalShell wide overlay overlayTone={dark ? 'dark' : 'light'} title={tr('About AfyaHakiki')}>
      {/* Section 1: Split Airy Editorial Hero */}
      <section
        className={`relative overflow-hidden ${
          dark
            ? 'bg-gradient-to-br from-[#08121A] via-[#0B1D2E] to-[#0E273F] text-white'
            : 'bg-gradient-to-br from-[#F7FAF9] via-[#F2F8FC] to-[#E6F1FA] text-[#0B2545]'
        }`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -right-24 top-10 h-[440px] w-[440px] rounded-full blur-3xl ${
            dark ? 'bg-[#1D84DB]/15' : 'bg-[#56B2F8]/20'
          }`}
        />

        <div className="relative w-full px-6 pb-16 pt-28 sm:px-10 md:pb-22 md:pt-32 lg:px-14 xl:px-16">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
            {/* Left Column: Narrative & Proof Metadata */}
            <div className="lg:col-span-6">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-bold ${
                  dark
                    ? 'border-[#5EB6FA]/30 bg-[#5EB6FA]/12 text-[#9CD4FF]'
                    : 'border-[#1D84DB]/25 bg-[#E6F2FD] text-[#0F4C85]'
                }`}
              >
                <ShieldCheck size={14} />
                {tr('National Digital Health Integrity')}
              </span>

              <h1 className="mt-4 font-[Lexend] text-[36px] font-extrabold leading-[1.08] tracking-[-1.3px] sm:text-[46px] xl:text-[52px]">
                {tr('Bridging physical medical credentials with zero-trust cryptographic verification')}
              </h1>

              <p
                className={`mt-4 max-w-[600px] text-[16px] leading-relaxed md:text-[17.5px] ${
                  dark ? 'text-white/80' : 'text-[#3D5563]'
                }`}
              >
                {tr('AfyaHakiki is Kenya’s web-based medical practitioner licensing and health facility verification platform. It enables patients, pharmacists, and health managers to confirm whether any doctor, nurse, clinical officer, pharmacy, or hospital holds an authentic, active statutory licence in seconds.')}
              </p>
            </div>

            {/* Right Column: Sculpted Architectural Showcase Frame */}
            <div className="lg:col-span-6">
              <div className="relative mx-auto max-w-[580px] lg:max-w-none">
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute -inset-3 rounded-tl-[104px] rounded-tr-[24px] rounded-br-[104px] rounded-bl-[24px] border ${
                    dark ? 'border-[#5EB6FA]/20' : 'border-[#1D84DB]/20'
                  }`}
                />
                <div className="relative overflow-hidden rounded-tl-[100px] rounded-tr-[22px] rounded-br-[100px] rounded-bl-[22px] bg-[#0B2545] shadow-[0_24px_56px_-18px_rgba(11,37,69,0.3)] ring-1 ring-[#1D84DB]/15">
                  <img
                    src="/hero/hero-5.jpg"
                    alt={tr('Diagnostic Laboratories')}
                    className="aspect-[4/3] w-full object-cover object-center"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: The Healthcare Fraud Problem in Kenya */}
      <section
        className={`relative overflow-hidden border-t border-[var(--bd-E1E8E6)] px-6 py-16 sm:px-10 md:py-22 lg:px-14 xl:px-16 ${
          dark ? 'bg-[#0B1928]' : 'bg-[#EEF5FB]'
        }`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-16 -right-8 select-none ${
            dark ? 'opacity-[0.03]' : 'opacity-[0.035]'
          }`}
        >
          <Mark size={440} inverse={dark} strokeWidth={15} />
        </div>

        <div className="relative z-10 w-full">
          <div className="max-w-[720px]">
            <h2 className="font-[Lexend] text-[28px] font-extrabold leading-tight tracking-[-0.7px] text-[var(--fg-173B57)] sm:text-[34px]">
              {tr('The Healthcare Fraud Problem in Kenya')}
            </h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--fg-5D7380)]">
              {tr('Inspections by statutory health councils and county health teams continue to uncover unlicensed clinics, forged paper certificates, and impersonation across counties.')}
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {fraudChallenges.map((item) => (
              <div
                key={item.num}
                className="flex flex-col rounded-tl-[36px] rounded-tr-[16px] rounded-br-[36px] rounded-bl-[16px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-6 shadow-sm transition-all duration-300 hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`grid h-11 w-11 place-items-center rounded-[12px] ${item.badgeCls}`}>
                    {item.icon}
                  </span>
                  <span className="font-[Lexend] text-[13px] font-extrabold tracking-[0.6px] text-[var(--fg-7C909B)]">
                    {item.num}
                  </span>
                </div>
                <h3 className="mt-5 font-[Lexend] text-[18px] font-bold tracking-[-0.2px] text-[var(--fg-173B57)]">
                  {tr(item.title)}
                </h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[var(--fg-5D7380)]">
                  {tr(item.body)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3: How ECDSA Cryptography Replaces Trust with Math & Action CTA */}
      <section className="border-t border-[var(--bd-E1E8E6)] bg-[var(--bg-F7FAF9)] px-6 py-16 sm:px-10 md:py-22 lg:px-14 xl:px-16">
        <div className="w-full">
          {/* Sculpted Split Command Panel */}
          <div className="relative">
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-2.5 hidden rounded-tl-[56px] rounded-tr-[24px] rounded-br-[56px] rounded-bl-[24px] border sm:block ${
                dark ? 'border-[#5EB6FA]/18' : 'border-[#1D84DB]/18'
              }`}
            />
            <div className="relative overflow-hidden rounded-tl-[48px] rounded-tr-[20px] rounded-br-[48px] rounded-bl-[20px] border border-white/12 bg-gradient-to-br from-[#091D36] via-[#0D2A4E] to-[#133D70] p-7 text-white shadow-[0_26px_64px_-22px_rgba(9,29,54,0.55)] md:p-10 lg:p-12">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-[#56B2F8]/18 blur-3xl"
              />

              <div className="relative grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
                <div className="lg:col-span-6">
                  <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[1.6px] text-[#9CD4FF]">
                    <Fingerprint size={14} />
                    {tr('Digital Credential Assurance')}
                  </span>
                  <h2 className="mt-3 font-[Lexend] text-[28px] font-extrabold leading-[1.14] tracking-[-0.7px] sm:text-[34px]">
                    {tr('How ECDSA Cryptography Replaces Trust with Math')}
                  </h2>
                  <p className="mt-3.5 max-w-[580px] text-[15px] leading-relaxed text-white/85">
                    {tr('Traditional QR codes merely contain a website link, which counterfeiters can spoof or point to a look-alike domain. AfyaHakiki embeds a canonical credential payload directly inside the QR code, digitally signed by the regulator using the Elliptic Curve Digital Signature Algorithm (ECDSA P-256 with SHA-256).')}
                  </p>

                  <div className="mt-6">
                    <div className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#9CD4FF]/85">
                      {tr('3-Stage Verification Pipeline')}
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {['ECDSA P-256 Signature Check', 'Live Licence & Photo Match', 'Geospatial Clone Guard'].map((stage) => (
                        <span
                          key={stage}
                          className="inline-flex items-center rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 text-[12px] font-semibold text-white/95"
                        >
                          {tr(stage)}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <div className="space-y-3.5">
                    {assurances.map((item) => (
                      <div
                        key={item.num}
                        className="flex items-start gap-3.5 rounded-tl-[24px] rounded-tr-[12px] rounded-br-[24px] rounded-bl-[12px] border border-white/14 bg-white/[0.08] p-4.5 backdrop-blur-md"
                      >
                        <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#5EB6FA]" />
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-bold uppercase tracking-[1.2px] text-[#9CD4FF]">
                            {item.num}
                          </div>
                          <p className="mt-0.5 text-[14px] leading-relaxed text-white/95">
                            {tr(item.text)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Try the Verification System CTA */}
          <div className="mt-12 flex flex-col justify-between gap-6 rounded-tl-[36px] rounded-tr-[16px] rounded-br-[36px] rounded-bl-[16px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-6 shadow-sm sm:p-8 md:flex-row md:items-center md:p-10">
            <div>
              <h3 className="font-[Lexend] text-[22px] font-extrabold tracking-[-0.4px] text-[var(--fg-173B57)] sm:text-[24px]">
                {tr('Verify a practitioner or facility now')}
              </h3>
              <p className="mt-1.5 max-w-[540px] text-[14.5px] leading-relaxed text-[var(--fg-5D7380)]">
                {tr('Scan a signed QR certificate for full cryptographic verification, or search the national registry.')}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href={href('/scan')}
                className="inline-flex items-center gap-2 rounded-[13px] bg-[var(--bg-159F98)] px-5 py-3 text-[14px] font-bold text-white shadow-sm transition-colors hover:bg-[var(--bg-0F857F)]"
              >
                <QrCode size={17} />
                {tr('Scan QR Code')}
                <ChevronRight size={16} />
              </a>
              <a
                href={href('/search')}
                className="inline-flex items-center gap-2 rounded-[13px] border border-[var(--bd-CBD8DC)] bg-[var(--surface)] px-5 py-3 text-[14px] font-bold text-[var(--fg-173B57)] transition-colors hover:bg-[var(--bg-F2F6F7)]"
              >
                <Search size={16} />
                {tr('Search Registry')}
              </a>
            </div>
          </div>
        </div>
      </section>
    </PortalShell>
  )
}
