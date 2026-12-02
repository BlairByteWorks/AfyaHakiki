import { useSyncExternalStore } from 'react'

/** Light / dark theme. Stored per browser; first visit follows the device setting. */
export type Theme = 'light' | 'dark'
const KEY = 'afyahakiki-theme'
const ls = new Set<() => void>()

function initial(): Theme {
  const saved = localStorage.getItem(KEY)
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

let current: Theme = initial()
const apply = () => {
  document.documentElement.classList.toggle('dark', current === 'dark')
  document.documentElement.style.colorScheme = current
}
apply()

export function setTheme(t: Theme) {
  current = t
  localStorage.setItem(KEY, t)
  apply()
  ls.forEach((l) => l())
}
export const toggleTheme = () => setTheme(current === 'dark' ? 'light' : 'dark')
export const getTheme = () => current
export const useTheme = () => useSyncExternalStore((l) => (ls.add(l), () => ls.delete(l)), () => current)
