// No secrets belong in VITE_* variables. The browser only knows the API URL.
const env = (import.meta as ImportMeta & { env?: Record<string, string> }).env
export const API_BASE = (env?.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '')
const TOKEN_KEY = 'afyahakiki-api-token'
let token = sessionStorage.getItem(TOKEN_KEY)
export function hasToken() { return Boolean(token) }
export function setToken(next: string | null) {
  token = next
  if (next) sessionStorage.setItem(TOKEN_KEY, next)
  else sessionStorage.removeItem(TOKEN_KEY)
}
export class ApiError extends Error {
  constructor(message: string, public status = 0) { super(message) }
}

export async function request<T = any>(path: string, options: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  for (let attempt = 0; attempt < 2; attempt++) {
    let response: Response
    try {
      response = await fetch(`${API_BASE}${path}`, {
        method: options.method || 'GET',
        headers: { ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: options.signal || AbortSignal.timeout(30000),
        cache: 'no-store',
      })
    } catch (error) {
      if (options.signal?.aborted) throw error
      throw new ApiError(`Cannot reach the API at ${API_BASE}. Check that server/ is running on port 5000 and the client origin is allowed.`)
    }
    const data = await response.json().catch(() => null)
    if (attempt === 0 && response.status === 502 && data === null && !options.signal?.aborted) {
      await new Promise((resolve) => setTimeout(resolve, 250))
      continue
    }
    if (!response.ok) {
      const detail = data?.details?.map((d: { field: string; message: string }) => `${d.field}: ${d.message}`).join('; ')
      throw new ApiError(`${data?.error || `API returned ${response.status}`}${detail ? `. ${detail}` : ''}`, response.status)
    }
    if (!data) throw new ApiError('The API did not return JSON. Check the API URL and Vite proxy.')
    return data as T
  }
  throw new ApiError('Request failed. Please try again.')
}
