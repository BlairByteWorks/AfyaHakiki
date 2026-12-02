import { useEffect, useRef, useState } from 'react'
import { clearApiError, getSession, init, refreshFromServer, useApiStatus } from './store'
import { match, useHashPath } from './router'
import Home from './portal/Home'
import Scan from './portal/Scan'
import Result from './portal/Result'
import Search from './portal/Search'
import Report from './portal/Report'
import About from './portal/About'
import Help from './portal/Help'
import Contact from './portal/Contact'
import { PatientSafetyPage, PrivacyPage, SecurityPage, TermsPage } from './portal/LegalAndTrust'
import Login from './staff/Login'
import Overview from './staff/Overview'
import Alerts from './staff/Alerts'
import AlertDetail from './staff/AlertDetail'
import Practitioners from './staff/Practitioners'
import PractitionerProfile from './staff/PractitionerProfile'
import Facilities from './staff/Facilities'
import FacilityProfile from './staff/FacilityProfile'
import FraudReports from './staff/FraudReports'
import Scans from './staff/Scans'
import Analytics from './staff/Analytics'
import Users from './staff/Users'
import Audit from './staff/Audit'
import Settings from './staff/Settings'
import Certificate from './staff/Certificate'
import { StaffIdleGuard } from './staff/StaffIdleGuard'
import { SplashLoader } from './SplashLoader'
import { t as tr, useLang } from './i18n'
import { useTheme } from './theme'

const normalizeRoute = (p: string) => {
  const base = p.split('?')[0] || '/'
  return base === '/home' || base === '/app' ? '/' : base
}
const isSplashRoute = (r: string) => r === '/'
const HERO_PRELOAD: Record<string, string> = {
  '/': '/hero/hero-4.jpg',
}
const SPLASH_ACTIVE_KEY = 'afyahakiki-splash-last-active'
const SPLASH_COOLDOWN_MS = 30 * 60 * 1000 // 30 minutes away

function readLastActive(): number | null {
  try {
    const raw = localStorage.getItem(SPLASH_ACTIVE_KEY)
    const n = raw ? Number(raw) : NaN
    return Number.isFinite(n) ? n : null
  } catch {
    return null
  }
}

function writeLastActive(ts = Date.now()) {
  try {
    localStorage.setItem(SPLASH_ACTIVE_KEY, String(ts))
  } catch {
    /* ignore storage errors */
  }
}

function shouldShowSplashNow(): boolean {
  const last = readLastActive()
  return last === null || Date.now() - last >= SPLASH_COOLDOWN_MS
}

const SPLASH_LOADS_KEY = 'afyahakiki-splash-loads'

function nextSplashMinDelayMs(reset: boolean): number {
  let count = 1
  try {
    const prev = reset ? 0 : Number(sessionStorage.getItem(SPLASH_LOADS_KEY) || '0')
    count = Number.isFinite(prev) && prev > 0 ? prev + 1 : 1
    sessionStorage.setItem(SPLASH_LOADS_KEY, String(count))
  } catch {
    count = 1
  }
  if (count === 1) return 1600
  if (count === 2) return 950
  if (count === 3) return 550
  return 300
}

export default function Prototype() {
  const api = useApiStatus()
  const path = useHashPath()
  const route = normalizeRoute(path)
  const splashMinDelayRef = useRef(1600)
  const [prevRoute, setPrevRoute] = useState(route)
  const [splashRoute, setSplashRoute] = useState<string | null>(() => {
    if (!isSplashRoute(route)) return null
    const longAway = shouldShowSplashNow()
    splashMinDelayRef.current = nextSplashMinDelayMs(longAway)
    writeLastActive()
    return route
  })
  const [fading, setFading] = useState(false)

  if (prevRoute !== route) {
    setPrevRoute(route)
    if (isSplashRoute(route) && shouldShowSplashNow()) {
      splashMinDelayRef.current = nextSplashMinDelayMs(true)
      writeLastActive()
      setSplashRoute(route)
      setFading(false)
    } else {
      if (readLastActive() !== null) writeLastActive()
      setSplashRoute(null)
      setFading(false)
    }
  }

  useLang()
  useTheme()
  useEffect(() => {
    void init()
  }, [])
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        if (isSplashRoute(route) && shouldShowSplashNow()) {
          splashMinDelayRef.current = nextSplashMinDelayMs(true)
          writeLastActive()
          setSplashRoute(route)
          setFading(false)
        } else if (readLastActive() !== null) {
          writeLastActive()
        }
      } else if (readLastActive() !== null) {
        writeLastActive()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [route])
  useEffect(() => {
    if (!getSession() || !(path.startsWith('/staff') || path.startsWith('/certificate'))) return
    void refreshFromServer(true)
    const timer = window.setInterval(() => { if (!document.hidden) void refreshFromServer(true) }, 15000)
    return () => clearInterval(timer)
  }, [path])

  useEffect(() => {
    if (!splashRoute) return

    let cancelled = false
    let finished = false
    let minDone = false
    const preloadUrl = HERO_PRELOAD[splashRoute]
    let imgDone = !preloadUrl
    let fontsDone = !document.fonts?.ready
    let fadeTimer = 0
    let raf1 = 0
    let raf2 = 0

    const reveal = () => {
      if (cancelled || finished) return
      finished = true
      window.clearTimeout(maxTimer)
      raf1 = window.requestAnimationFrame(() => {
        if (cancelled) return
        raf2 = window.requestAnimationFrame(() => {
          if (cancelled) return
          setFading(true)
          fadeTimer = window.setTimeout(() => {
            if (!cancelled) {
              setSplashRoute(null)
              setFading(false)
            }
          }, 300)
        })
      })
    }

    const maybeFinish = () => {
      if (minDone && imgDone && fontsDone) reveal()
    }

    const minTimer = window.setTimeout(() => {
      minDone = true
      maybeFinish()
    }, splashMinDelayRef.current)

    const maxTimer = window.setTimeout(() => {
      reveal()
    }, 2000)

    if (document.fonts?.ready) {
      document.fonts.ready.then(
        () => {
          fontsDone = true
          maybeFinish()
        },
        () => {
          fontsDone = true
          maybeFinish()
        }
      )
    }

    let img: HTMLImageElement | null = null
    if (preloadUrl) {
      img = new Image()
      const finishImg = () => {
        imgDone = true
        maybeFinish()
      }
      const onLoad = () => {
        if (typeof img?.decode === 'function') {
          img.decode().then(finishImg, finishImg)
        } else {
          finishImg()
        }
      }
      img.onload = onLoad
      img.onerror = finishImg
      img.src = preloadUrl
      if (img.complete) {
        if (img.naturalWidth > 0) {
          onLoad()
        } else {
          finishImg()
        }
      }
    }

    return () => {
      cancelled = true
      window.clearTimeout(minTimer)
      window.clearTimeout(maxTimer)
      window.clearTimeout(fadeTimer)
      if (raf1) window.cancelAnimationFrame(raf1)
      if (raf2) window.cancelAnimationFrame(raf2)
      if (img) {
        img.onload = null
        img.onerror = null
      }
    }
  }, [splashRoute])

  return (
    <>
      {splashRoute !== null && <SplashLoader key={splashRoute} fading={fading} />}
      <StaffIdleGuard path={path} />
      <div aria-live="polite" className="fixed bottom-4 left-4 right-4 z-[90] mx-auto max-w-2xl">
        {api.error && <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-950 shadow-xl">{tr(api.error)}<div className="mt-2 flex gap-4"><button onClick={() => void refreshFromServer()} className="font-bold underline">{tr('Refresh data')}</button><button onClick={clearApiError} className="underline">{tr('Dismiss')}</button></div></div>}
      </div>
      <Routes path={path} />
    </>
  )
}

function Routes({ path }: { path: string }) {
  const [p, qs] = path.split('?')
  const query = new URLSearchParams(qs ?? '')
  let m: Record<string, string> | null
  if (p === '/' || p === '' || p === '/app' || p === '/home') return <Home />
  if (p === '/scan') return <Scan />
  if ((m = match('/result/:id', p))) return <Result id={m.id} />
  if (p === '/search') return <Search />
  if (p === '/report') return <Report query={query} />
  if (p === '/about') return <About />
  if (p === '/help') return <Help />
  if (p === '/councils' || p === '/contact') return <Contact />
  if (p === '/security') return <SecurityPage />
  if (p === '/privacy') return <PrivacyPage />
  if (p === '/terms') return <TermsPage />
  if (p === '/patient-safety') return <PatientSafetyPage />
  if ((m = match('/certificate/:id', p))) return <Certificate id={m.id} />
  if (p === '/staff/login') return <Login />
  if (p === '/staff') return <Overview path={p} />
  if (p === '/staff/alerts') return <Alerts path={p} />
  if ((m = match('/staff/alerts/:id', p))) return <AlertDetail path={p} id={m.id} />
  if (p === '/staff/practitioners') return <Practitioners path={p} />
  if ((m = match('/staff/practitioners/:id', p))) return <PractitionerProfile path={p} id={m.id} />
  if (p === '/staff/facilities') return <Facilities path={p} />
  if ((m = match('/staff/facilities/:id', p))) return <FacilityProfile path={p} id={m.id} />
  if (p === '/staff/fraud-reports') return <FraudReports path={p} />
  if (p === '/staff/scans') return <Scans path={p} />
  if (p === '/staff/analytics') return <Analytics path={p} />
  if (p === '/staff/users') return <Users path={p} />
  if (p === '/staff/audit') return <Audit path={p} />
  if (p === '/staff/settings') return <Settings path={p} />
  return <Home />
}
