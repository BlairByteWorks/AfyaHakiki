import { useSyncExternalStore } from 'react'
import { SW, SW_PATTERNS } from './sw'

/**
 * English / Kiswahili. English text is the key: t('Scan QR code') returns the Swahili
 * translation when Swahili is selected, and falls back to English if none exists.
 * Placeholders: t('{n} min ago', { n: 5 }).
 */
export type Lang = 'en' | 'sw'
const KEY = 'afyahakiki-lang'
const ls = new Set<() => void>()
let current: Lang = localStorage.getItem(KEY) === 'sw' ? 'sw' : 'en'
document.documentElement.lang = current

export function setLang(l: Lang) {
  current = l
  localStorage.setItem(KEY, l)
  document.documentElement.lang = l
  ls.forEach((f) => f())
}
export const toggleLang = () => setLang(current === 'en' ? 'sw' : 'en')
export const getLang = () => current
export const useLang = () => useSyncExternalStore((l) => (ls.add(l), () => ls.delete(l)), () => current)

export function t(text: string, vars?: Record<string, string | number>): string {
  if (text == null) return text
  let out = current === 'sw' ? SW[text] ?? swPattern(text) ?? text : text
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v))
  return out
}

/** Sentences generated with numbers by the server / analytics service (e.g. alert details). */
function swPattern(text: string): string | undefined {
  for (const [re, sw] of SW_PATTERNS) if (re.test(text)) return text.replace(re, sw)
  return undefined
}

/** Locale for dates and numbers. */
export const locale = () => (current === 'sw' ? 'sw-KE' : 'en-GB')

/** Categories, statuses and other values stored in English in the database. */
export const tv = (value: string) => t(value)
