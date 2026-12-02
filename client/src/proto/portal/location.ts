import { useSyncExternalStore } from 'react'
import { county, jitter } from '../lib/geo'
import type { Located } from '../store'

/** Consent-based location for the public portal (FR12, NFR4). Shared by scan and search. */
type Loc = { mode: 'ask' | 'granted' | 'denied'; loc: Located; source: 'device' | 'simulated' | null }
const KEY = 'afyahakiki-location'
let cur: Loc = (() => {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(KEY) || '') as Loc
    if (parsed?.mode === 'granted' && parsed.loc) return parsed
    sessionStorage.removeItem(KEY)
  } catch {
    // ignore corrupt storage
  }
  return { mode: 'ask', loc: null, source: null }
})()
const ls = new Set<() => void>()
function put(v: Loc) {
  cur = v
  if (v.mode === 'granted') sessionStorage.setItem(KEY, JSON.stringify(v))
  else sessionStorage.removeItem(KEY)
  ls.forEach((l) => l())
}
export const useLocationConsent = () => useSyncExternalStore((l) => (ls.add(l), () => ls.delete(l)), () => cur)
export const getLocation = (): Located => {
  if (!cur.loc) return null
  return cur.loc.county ? cur.loc : { lat: cur.loc.lat, lng: cur.loc.lng }
}

export function denyLocation() { put({ mode: 'denied', loc: null, source: null }) }
export function simulateCounty(name: string) { const p = jitter(county(name), 1.5); put({ mode: 'granted', loc: { lat: p.lat, lng: p.lng, county: name }, source: 'simulated' }) }
export type DeviceLocationResult = 'ok' | 'denied' | 'unavailable' | 'timeout' | 'unsupported'

export function askDevice(): Promise<DeviceLocationResult> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve('unsupported')
    const saveAndResolve = (p: GeolocationPosition) => {
      put({ mode: 'granted', loc: { lat: p.coords.latitude, lng: p.coords.longitude }, source: 'device' })
      resolve('ok')
    }
    const mapError = (err: GeolocationPositionError): Exclude<DeviceLocationResult, 'ok'> =>
      err.code === 1 ? 'denied' : err.code === 3 ? 'timeout' : 'unavailable'

    navigator.geolocation.getCurrentPosition(
      saveAndResolve,
      (err) => {
        if (err.code === 1) return resolve('denied')
        navigator.geolocation.getCurrentPosition(
          saveAndResolve,
          (err2) => resolve(mapError(err2)),
          { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 },
        )
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 },
    )
  })
}

export function locationErrorMessage(result: Exclude<DeviceLocationResult, 'ok'>): string {
  if (result === 'denied') {
    return 'Location is blocked in your browser settings. Click the site-info icon next to the address bar, turn Location on (or reset permissions), then try again — or continue without location.'
  }
  if (result === 'unsupported') {
    return 'This browser does not support location services. You can continue without location.'
  }
  return 'Could not read your device location. Make sure device location services are turned on and try again, or continue without location.'
}
export function resetLocation() { put({ mode: 'ask', loc: null, source: null }) }

/**
 * Resolves the location to attach to a verification request.
 * If device location was previously cached in this tab but permission was revoked
 * or device location is now turned off, clears it and returns null.
 */
export async function resolveLocationForCheck(): Promise<Located> {
  if (cur.mode !== 'granted' || !cur.loc) return null
  if (cur.source === 'simulated') return cur.loc

  if (!navigator.geolocation) {
    put({ mode: 'ask', loc: null, source: null })
    return null
  }

  try {
    if (navigator.permissions?.query) {
      const perm = await navigator.permissions.query({ name: 'geolocation' })
      if (perm.state === 'denied' || perm.state === 'prompt') {
        put({ mode: 'ask', loc: null, source: null })
        return null
      }
    }
  } catch {
    // Ignore Permissions API errors in browsers that restrict it
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const loc = { lat: p.coords.latitude, lng: p.coords.longitude }
        put({ mode: 'granted', loc, source: 'device' })
        resolve(loc)
      },
      () => {
        put({ mode: 'ask', loc: null, source: null })
        resolve(null)
      },
      { enableHighAccuracy: false, timeout: 3000, maximumAge: 60000 },
    )
  })
}
