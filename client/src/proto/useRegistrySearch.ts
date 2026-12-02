import { useEffect, useState } from 'react'
import { searchRegistry, type SearchMatch } from './store'

export default function useRegistrySearch(q: string, kind: 'P' | 'F', category = '', county = '') {
  const [result, setResult] = useState<{ key: string; items: SearchMatch[]; error: string; loading: boolean }>({ key: '', items: [], error: '', loading: false })
  const [retry, setRetry] = useState(0)
  const key = JSON.stringify([q.trim(), kind, category, county, retry])
  const ready = q.trim().length >= 3
  useEffect(() => {
    if (!ready) return
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setResult({ key, items: [], error: '', loading: true })
      try {
        const items = await searchRegistry(q, kind, category, county, controller.signal)
        if (!controller.signal.aborted) setResult({ key, items, error: '', loading: false })
      } catch (error) {
        if (!controller.signal.aborted) setResult({ key, items: [], error: error instanceof Error ? error.message : 'Search failed', loading: false })
      }
    }, 500)
    return () => { clearTimeout(timer); controller.abort() }
  }, [key, ready])
  return {
    items: ready && result.key === key ? result.items : [],
    error: ready && result.key === key ? result.error : '',
    loading: ready && (result.key !== key || result.loading),
    retry: () => setRetry((n) => n + 1),
  }
}
