import { useEffect, useState } from 'react'
import { AlertTriangle, ArrowLeft, Clock, Eye, EyeOff, Fingerprint, Loader2, LockKeyhole, Mail, MapPinned, ShieldCheck } from 'lucide-react'
import { login } from '../store'
import { go, href, useHashPath } from '../router'
import { IDLE_LOCK_STORAGE_KEY } from './StaffIdleGuard'
import { Brand, Btn, Field, Toggles, inputCls } from '../ui'
import { t as tr, useLang } from '../i18n'
import { useTheme } from '../theme'

export default function Login() {
  useLang()
  const dark = useTheme() === 'dark'
  const hashPath = useHashPath()
  const [idleLocked, setIdleLocked] = useState(() => {
    const q = new URLSearchParams(hashPath.split('?')[1] ?? '')
    try {
      return q.get('reason') === 'idle' || sessionStorage.getItem(IDLE_LOCK_STORAGE_KEY) === '1'
    } catch {
      return q.get('reason') === 'idle'
    }
  })
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [show, setShow] = useState(false)
  const [capsLock, setCapsLock] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const q = new URLSearchParams(hashPath.split('?')[1] ?? '')
    if (q.get('reason') === 'idle') setIdleLocked(true)
    try {
      if (sessionStorage.getItem(IDLE_LOCK_STORAGE_KEY) === '1') {
        setIdleLocked(true)
        sessionStorage.removeItem(IDLE_LOCK_STORAGE_KEY)
      }
    } catch {
      /* ignore storage errors */
    }
  }, [hashPath])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setErr('')
    setIdleLocked(false)
    const r = await login(email, pw)
    setBusy(false)
    if (r.ok) go('/staff')
    else setErr(r.error)
  }

  return (
    <div className="grid min-h-screen text-[var(--fg-173B57)] lg:grid-cols-[1.15fr_540px]">
      {/* Left Visual Hero with Bespoke Regulatory Background Image */}
      <div className="relative hidden overflow-hidden bg-[#0B2545] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <img
          src="/hero/regulator-login.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[84%_center]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(8,24,46,0.52) 0%, rgba(11,37,69,0.22) 38%, rgba(8,24,46,0.72) 72%, rgba(6,20,38,0.92) 100%), linear-gradient(90deg, rgba(6,20,38,0.68) 0%, rgba(11,37,69,0.18) 60%, rgba(11,37,69,0.08) 100%)',
          }}
        />
        {/* Subtle ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 bottom-10 h-[360px] w-[360px] rounded-full bg-[#1D84DB]/20 blur-3xl"
        />

        <div className="relative z-10">
          <a href={href('/')} aria-label="AfyaHakiki" className="inline-flex">
            <Brand large inverse />
          </a>
        </div>

        <div className="relative z-10 max-w-[580px]">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11.5px] font-bold uppercase tracking-[1.6px] text-[#9CD4FF] backdrop-blur-md">
            <ShieldCheck size={14} />
            {tr('For regulators and county inspectors')}
          </span>
          <h1 className="mt-4 font-[Lexend] text-[40px] font-extrabold leading-[1.08] tracking-[-1.2px] xl:text-[44px]">
            {tr('Issue trusted credentials. Catch the fakes early.')}
          </h1>
          <p className="mt-4 text-[16px] leading-relaxed text-white/82">
            {tr('Signed QR credentials, live licence status and location-aware alerts when a certificate turns up where it should not.')}
          </p>

          <div className="mt-7 grid grid-cols-3 gap-3">
            {[
              {
                icon: <Fingerprint size={16} className="text-[#9CD4FF]" />,
                title: 'ECDSA P-256 signing',
                note: 'Tamper-evident QR credentials',
              },
              {
                icon: <ShieldCheck size={16} className="text-[#9CD4FF]" />,
                title: '47-county live registry',
                note: 'Instant licence status updates',
              },
              {
                icon: <MapPinned size={16} className="text-[#9CD4FF]" />,
                title: 'Geospatial anomaly alerts',
                note: 'Flags cloned certificates & impossible travel',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-[14px] border border-white/15 bg-white/[0.08] p-3.5 backdrop-blur-md"
              >
                <div className="mb-2 grid h-8 w-8 place-items-center rounded-[9px] bg-white/10">
                  {item.icon}
                </div>
                <div className="font-[Lexend] text-[12.5px] font-bold leading-snug text-white">
                  {tr(item.title)}
                </div>
                <div className="mt-1 text-[11.5px] leading-snug text-white/75">
                  {tr(item.note)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Sign-in Panel */}
      <div
        className={`relative flex flex-col justify-between overflow-hidden p-6 sm:p-10 lg:p-11 ${
          dark
            ? 'bg-gradient-to-br from-[#08121A] via-[#0B1928] to-[#0E2238]'
            : 'bg-gradient-to-br from-[#F7FAFD] via-[#F2F7FC] to-[#E8F2FB]'
        }`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full blur-3xl ${
            dark ? 'bg-[#1D84DB]/14' : 'bg-[#56B2F8]/20'
          }`}
        />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <a href={href('/')} className="lg:hidden" aria-label="AfyaHakiki">
              <Brand />
            </a>
            <a
              href={href('/')}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold text-[var(--fg-5D7380)] transition-colors hover:bg-[var(--bg-E6EEEE)] hover:text-[var(--fg-173B57)]"
            >
              <ArrowLeft size={16} />
              {tr('Public portal')}
            </a>
          </div>
          <Toggles />
        </div>

        <div className="relative z-10 mx-auto my-auto w-full max-w-[440px] py-8">
          <div className="rounded-[24px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-7 shadow-[0_24px_54px_-24px_rgba(11,37,69,0.22)] sm:p-8">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]">
                <ShieldCheck size={20} />
              </span>
              <span className="text-[11.5px] font-extrabold uppercase tracking-[1.5px] text-[var(--fg-159F98)]">
                {tr('Regulatory Portal')}
              </span>
            </div>

            <h2 className="mt-4 font-[Lexend] text-[26px] font-extrabold tracking-[-0.6px] text-[var(--fg-173B57)]">
              {tr('Staff sign in')}
            </h2>
            <p className="mt-1 text-[13.5px] text-[var(--fg-5D7380)]">
              {tr('Administrators and county health inspectors only.')}
            </p>

            {idleLocked && (
              <div
                role="status"
                className="mt-4 flex items-start gap-2.5 rounded-[12px] border border-[var(--bd-F3DDB3)] bg-[var(--bg-FDF3E1)] px-3.5 py-3 text-[13px] text-[var(--fg-93600F)]"
              >
                <Clock size={17} className="mt-0.5 shrink-0" />
                <div>
                  <div className="font-bold">{tr('Session locked due to inactivity')}</div>
                  <div className="mt-0.5 leading-snug">
                    {tr('You were automatically signed out after 5 minutes of inactivity. Please sign in again to continue.')}
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={submit} className="mt-6 grid gap-4">
              <Field label={tr('Work email')}>
                <div className="relative">
                  <Mail
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--fg-7C909B)]"
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@afyahakiki.go.ke"
                    className={inputCls + ' py-2.5 pl-10 pr-3.5 focus:ring-4 focus:ring-[var(--bd-159F98)]/15'}
                    autoComplete="username"
                  />
                </div>
              </Field>

              <Field label={tr('Password')}>
                <div className="relative">
                  <LockKeyhole
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--fg-7C909B)]"
                  />
                  <input
                    type={show ? 'text' : 'password'}
                    required
                    value={pw}
                    onChange={(e) => setPw(e.target.value)}
                    onKeyUp={(e) => setCapsLock(e.getModifierState('CapsLock'))}
                    onKeyDown={(e) => setCapsLock(e.getModifierState('CapsLock'))}
                    placeholder={tr('Enter your password')}
                    className={inputCls + ' py-2.5 pl-10 pr-10 focus:ring-4 focus:ring-[var(--bd-159F98)]/15'}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShow(!show)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--fg-7C909B)] hover:text-[var(--fg-173B57)]"
                    aria-label={show ? tr('Hide password') : tr('Show password')}
                  >
                    {show ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {capsLock && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[var(--fg-93600F)]">
                    <AlertTriangle size={13} className="shrink-0" />
                    <span>{tr('Caps Lock is on')}</span>
                  </p>
                )}
              </Field>

              {err && (
                <p role="alert" className="rounded-[10px] bg-[var(--bg-FDECE6)] px-3 py-2 text-[13px] text-[var(--fg-A3340B)]">
                  {tr(err)}
                </p>
              )}

              <Btn type="submit" full disabled={busy} className="mt-1 py-3">
                {busy ? <Loader2 size={18} className="animate-spin" /> : <LockKeyhole size={17} />}
                {tr('Sign in')}
              </Btn>
            </form>
          </div>
        </div>

        <p className="relative z-10 mx-auto max-w-[420px] text-center text-[11.5px] font-medium leading-relaxed text-[var(--fg-5D7380)]">
          <ShieldCheck size={13} className="mr-1.5 inline-block -translate-y-[1px] text-[var(--fg-159F98)]" />
          {tr('Authorized regulatory access · 3 failed attempts lock the account for 15 minutes.')}
        </p>
      </div>
    </div>
  )
}
