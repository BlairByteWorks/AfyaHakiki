import { useEffect, useRef, useState } from 'react'
import { Clock, LogOut } from 'lucide-react'
import { getSession, logout, useStore } from '../store'
import { go } from '../router'
import { Btn } from '../ui'
import { t as tr } from '../i18n'

export const STAFF_IDLE_TIMEOUT_MS = 5 * 60 * 1000
export const STAFF_IDLE_WARNING_MS = 60 * 1000
export const IDLE_LOCK_STORAGE_KEY = 'afyahakiki-idle-lock'

const ACTIVITY_EVENTS = ['click', 'mousedown', 'pointerdown', 'keydown', 'touchstart', 'wheel'] as const

export function StaffIdleGuard({ path }: { path: string }) {
  useStore((s) => s.users)
  const user = getSession()
  const routePath = path.split('?')[0] || '/'
  const active = Boolean(
    user && ((routePath.startsWith('/staff') && routePath !== '/staff/login') || routePath.startsWith('/certificate'))
  )

  const lastActivityRef = useRef(Date.now())
  const lockingRef = useRef(false)
  const warningOpenRef = useRef(false)
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null)
  warningOpenRef.current = secondsLeft !== null

  useEffect(() => {
    if (!active) {
      setSecondsLeft(null)
      lockingRef.current = false
      return
    }

    lastActivityRef.current = Date.now()
    lockingRef.current = false
    setSecondsLeft(null)

    const onActivity = () => {
      if (!warningOpenRef.current) {
        lastActivityRef.current = Date.now()
      }
    }

    const checkIdle = () => {
      const remaining = STAFF_IDLE_TIMEOUT_MS - (Date.now() - lastActivityRef.current)
      if (remaining <= 0) {
        if (lockingRef.current) return
        lockingRef.current = true
        setSecondsLeft(null)
        try {
          sessionStorage.setItem(IDLE_LOCK_STORAGE_KEY, '1')
        } catch {
          /* ignore storage errors */
        }
        void logout('idle').finally(() => go('/staff/login?reason=idle'))
      } else if (remaining <= STAFF_IDLE_WARNING_MS) {
        setSecondsLeft(Math.max(1, Math.ceil(remaining / 1000)))
      } else {
        setSecondsLeft((prev) => (prev === null ? prev : null))
      }
    }

    for (const evt of ACTIVITY_EVENTS) {
      window.addEventListener(evt, onActivity, { passive: true })
    }
    document.addEventListener('visibilitychange', checkIdle)
    const interval = window.setInterval(checkIdle, 1000)

    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', checkIdle)
      for (const evt of ACTIVITY_EVENTS) {
        window.removeEventListener(evt, onActivity)
      }
    }
  }, [active])

  if (!active || secondsLeft === null) return null

  return (
    <div className="fixed inset-0 z-[95] grid place-items-center bg-black/60 p-4 backdrop-blur-[2px]">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="staff-idle-title"
        className="w-full max-w-[430px] rounded-[18px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-6 text-[var(--fg-173B57)] shadow-2xl"
      >
        <span className="grid h-11 w-11 place-items-center rounded-[12px] bg-[var(--bg-FDF3E1)] text-[var(--fg-93600F)]">
          <Clock size={22} />
        </span>

        <h2 id="staff-idle-title" className="mt-3 font-[Lexend] text-[20px] font-extrabold tracking-[-0.3px]">
          {tr('Session about to lock')}
        </h2>
        <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--fg-5D7380)]">
          {tr('No activity detected in the regulatory portal. For security, you will be signed out in {n} seconds.', {
            n: secondsLeft,
          })}
        </p>

        <div className="mt-5 grid gap-2.5">
          <Btn
            full
            onClick={() => {
              lastActivityRef.current = Date.now()
              setSecondsLeft(null)
            }}
          >
            {tr('Stay signed in')}
          </Btn>
          <Btn
            full
            kind="secondary"
            onClick={() => {
              lockingRef.current = true
              setSecondsLeft(null)
              void logout().finally(() => go('/staff/login'))
            }}
          >
            <LogOut size={16} />
            {tr('Sign out now')}
          </Btn>
        </div>
      </div>
    </div>
  )
}
