import { env } from '../config/env.js'
import { analyseScan } from './anomaly.service.js'

/**
 * Sends a stored scan to the analytics tier without delaying the user's result
 * (Figure 4.12, messages 16-19). Uses the Python service when ANALYTICS_URL is set,
 * otherwise (or if it is unreachable) the built-in copy of the same rules.
 */
export function dispatchAnalysis(scanId) {
  setImmediate(async () => {
    try {
      if (env.analyticsUrl) {
        const r = await fetch(`${env.analyticsUrl}/api/v1/analyse`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-analytics-key': env.analyticsKey }, body: JSON.stringify({ scanId: String(scanId) }), signal: AbortSignal.timeout(5000) })
        if (r.ok) return
        throw new Error(`analytics service responded ${r.status}`)
      }
      if (env.analyticsFallback) await analyseScan(scanId)
    } catch (err) {
      console.warn(`Analytics: ${err.message}${env.analyticsFallback ? '; using built-in rules' : ''}`)
      if (env.analyticsFallback) await analyseScan(scanId).catch((e) => console.error('Built-in analysis failed:', e.message))
    }
  })
}
