import { useEffect, useState } from 'react'

/** Minimal hash router. Prototype routes live under #/ so the wireframe board (#board, #P1…) keeps working. */
export function useHashPath() {
  const read = () => (window.location.hash.startsWith('#/') ? window.location.hash.slice(1) : '/')
  const [path, setPath] = useState(read)
  useEffect(() => {
    const on = () => { setPath(read()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return path
}
export const go = (path: string) => { window.location.hash = path }
export const href = (path: string) => `#${path}`
/** match('/staff/practitioners/:id', path) -> { id } | null */
export function match(pattern: string, path: string): Record<string, string> | null {
  const a = pattern.split('/').filter(Boolean)
  const b = path.split('?')[0].split('/').filter(Boolean)
  if (a.length !== b.length) return null
  const out: Record<string, string> = {}
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(':')) out[a[i].slice(1)] = decodeURIComponent(b[i])
    else if (a[i] !== b[i]) return null
  }
  return out
}
