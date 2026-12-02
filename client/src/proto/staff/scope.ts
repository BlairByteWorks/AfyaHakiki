import type { State, User } from '../store'

/** Inspectors see only their own county (FR2), including multi-county alerts and fraud reports citing their county; administrators see all. */
export function scope(s: State, u: User) {
  const own = <T extends { county: string | null }>(xs: T[]) => (u.role === 'ADMIN' ? xs : xs.filter((x) => x.county === u.county))
  const byInvolved = <T extends { county: string; involvedCounties?: string[] }>(xs: T[]) =>
    u.role === 'ADMIN' ? xs : xs.filter((x) => x.county === u.county || x.involvedCounties?.includes(u.county ?? ''))
  return { alerts: byInvolved(s.alerts), reports: byInvolved(s.reports), scans: own(s.scans) }
}
