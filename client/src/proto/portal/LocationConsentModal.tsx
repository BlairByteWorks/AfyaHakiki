import { useEffect, useState } from 'react'
import { AlertTriangle, Loader2, MapPin, MapPinOff, X } from 'lucide-react'
import { askDevice, denyLocation, getLocation, locationErrorMessage } from './location'
import type { Located } from '../store'
import { Btn } from '../ui'
import { t as tr } from '../i18n'

/**
 * Prompts the user for optional location consent before running a manual search verification.
 * If the user explicitly declines ("Not now" / "Continue without location"), resolves with `null`
 * so the verification still proceeds. If the browser blocks or fails to read location, keeps
 * the modal open with clear instructions so the user can enable it or choose to continue without it.
 */
export function LocationConsentModal({
  onResolved,
  onCancel,
}: {
  onResolved: (loc: Located) => void
  onCancel: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    let active = true
    let permStatus: PermissionStatus | null = null
    if (!navigator.permissions?.query) return
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((perm) => {
        if (!active) return
        permStatus = perm
        if (perm.state === 'granted') setErr('')
        perm.onchange = () => {
          if (active && perm.state === 'granted') setErr('')
        }
      })
      .catch(() => {})
    return () => {
      active = false
      if (permStatus) permStatus.onchange = null
    }
  }, [])

  async function handleAllow() {
    setErr('')
    setBusy(true)
    const r = await askDevice()
    setBusy(false)
    if (r === 'ok') {
      onResolved(getLocation())
    } else {
      setErr(locationErrorMessage(r))
    }
  }

  function handleDeny() {
    denyLocation()
    onResolved(null)
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4 backdrop-blur-[2px]"
      onClick={onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="loc-prompt-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[440px] rounded-[18px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-6 text-[var(--fg-173B57)] shadow-2xl"
      >
        <button
          type="button"
          onClick={onCancel}
          aria-label={tr('Close')}
          className="absolute right-4 top-4 rounded-full p-1.5 text-[var(--fg-7C909B)] hover:bg-[var(--bg-F2F6F7)]"
        >
          <X size={18} />
        </button>

        <span className="grid h-11 w-11 place-items-center rounded-[12px] bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)]">
          <MapPin size={22} />
        </span>

        <h2 id="loc-prompt-title" className="mt-3 font-[Lexend] text-[20px] font-extrabold tracking-[-0.3px]">
          {tr('Share your location for this check?')}
        </h2>
        <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--fg-5D7380)]">
          {tr('It helps the regulator spot fake certificates being used in more than one place. Your location is rounded to about 110 m and is never linked to your name. You can say no and still verify.')}
        </p>

        {err && (
          <div
            role="alert"
            className="mt-3.5 flex items-start gap-2.5 rounded-[12px] border border-[var(--bd-F3DDB3)] bg-[var(--bg-FDF3E1)] px-3.5 py-3 text-[13px] leading-relaxed text-[var(--fg-93600F)]"
          >
            <AlertTriangle size={17} className="mt-0.5 shrink-0" />
            <span>{tr(err)}</span>
          </div>
        )}

        <div className="mt-5 grid gap-2.5">
          <Btn full disabled={busy} onClick={handleAllow}>
            {busy ? <Loader2 className="animate-spin" size={18} /> : <MapPin size={18} />}
            {err ? tr('Try again') : tr('Allow location')}
          </Btn>
          <Btn full kind="secondary" disabled={busy} onClick={handleDeny}>
            <MapPinOff size={18} />
            {err ? tr('Continue without location') : tr('Not now')}
          </Btn>
        </div>
      </div>
    </div>
  )
}
