import { useEffect, useState, type ReactNode } from 'react'
import { Activity, BarChart3, Building2, Calendar, ClipboardList, Flag, LayoutDashboard, LogOut, Menu, RefreshCw, Settings, ShieldAlert, UserCog, Users, X } from 'lucide-react'
import { getSession, logout, refreshFromServer, useApiStatus, useStore, type User } from '../store'
import { scope } from './scope'
import { go, href } from '../router'
import { Brand, Toggles } from '../ui'
import { locale, t as tr, useLang } from '../i18n'
import { useTheme } from '../theme'

type Nav = { to: string; label: string; icon: ReactNode; roles: User['role'][]; badge?: (u: User) => number }

export function useStaff(): User | null {
  useStore((s) => s.users)
  const u = getSession()
  useEffect(() => {
    if (!u && !window.location.hash.startsWith('#/staff/login')) go('/staff/login')
  }, [u])
  return u
}

export function StaffShell({ path, children, title, actions }: { path: string; children: ReactNode; title: string; actions?: ReactNode }) {
  useLang()
  useTheme()
  const user = useStaff()
  const api = useApiStatus()
  const fullState = useStore((s) => s)
  const [open, setOpen] = useState(false)
  if (!user) return null
  const scopedData = scope(fullState, user)
  const nav: Nav[] = [
    { to: '/staff', label: 'Overview', icon: <LayoutDashboard size={18} />, roles: ['ADMIN', 'INSPECTOR'] },
    {
      to: '/staff/alerts',
      label: 'Anomaly alerts',
      icon: <ShieldAlert size={18} />,
      roles: ['ADMIN', 'INSPECTOR'],
      badge: () => scopedData.alerts.filter((a) => a.status !== 'RESOLVED').length,
    },
    { to: '/staff/practitioners', label: 'Practitioners', icon: <Users size={18} />, roles: ['ADMIN', 'INSPECTOR'] },
    { to: '/staff/facilities', label: 'Facilities', icon: <Building2 size={18} />, roles: ['ADMIN', 'INSPECTOR'] },
    {
      to: '/staff/fraud-reports',
      label: 'Fraud reports',
      icon: <Flag size={18} />,
      roles: ['ADMIN', 'INSPECTOR'],
      badge: () => scopedData.reports.filter((r) => r.status !== 'ACTIONED' && r.status !== 'DISMISSED').length,
    },
    { to: '/staff/scans', label: 'Verification log', icon: <Activity size={18} />, roles: ['ADMIN', 'INSPECTOR'] },
    { to: '/staff/analytics', label: 'Reports & analytics', icon: <BarChart3 size={18} />, roles: ['ADMIN', 'INSPECTOR'] },
    { to: '/staff/users', label: 'User accounts', icon: <UserCog size={18} />, roles: ['ADMIN'] },
    { to: '/staff/audit', label: 'Audit trail', icon: <ClipboardList size={18} />, roles: ['ADMIN'] },
    { to: '/staff/settings', label: 'Keys and thresholds', icon: <Settings size={18} />, roles: ['ADMIN'] },
  ]
  const adminOnly = ['/staff/users', '/staff/audit', '/staff/settings'].some((x) => path.startsWith(x))
  if (adminOnly && user.role !== 'ADMIN') {
    children = (
      <div className="rounded-[14px] border border-[var(--bd-E1E8E6)] bg-[var(--surface)] p-8 text-center text-[14px] text-[var(--fg-5D7380)]">
        {tr('This section is restricted to regulatory administrators.')}
      </div>
    )
  }
  const active = (to: string) => (to === '/staff' ? path === '/staff' : path.startsWith(to))

  const side = (
    <nav className="flex h-full flex-col">
      <div className="px-5 pb-6 pt-6">
        <a href={href('/staff')}>
          <Brand inverse />
        </a>
      </div>
      <ul className="grid gap-0.5 px-3">
        {nav
          .filter((n) => n.roles.includes(user.role))
          .map((n) => {
            const b = n.badge?.(user) ?? 0
            return (
              <li key={n.to}>
                <a
                  href={href(n.to)}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[13.5px] font-semibold transition-colors ${
                    active(n.to) ? 'bg-white/12 text-white' : 'text-white/70 hover:bg-white/6 hover:text-white'
                  }`}
                >
                  {n.icon}
                  <span className="flex-1">{tr(n.label)}</span>
                  {b > 0 && (
                    <span className="rounded-full bg-[var(--bg-159F98)] px-2 py-[1px] text-[11px] font-bold text-white">
                      {b}
                    </span>
                  )}
                </a>
              </li>
            )
          })}
      </ul>
      <div className="mt-auto border-t border-white/10 p-4 text-white">
        <div className="text-[13.5px] font-bold">{user.name}</div>
        <div className="text-[12px] text-white/60">
          {user.role === 'ADMIN' ? tr('Regulatory administrator') : `${tr('Health inspector')} · ${user.county}`}
        </div>
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              await logout()
              go('/staff/login')
            }}
            className="inline-flex items-center gap-1.5 rounded-[8px] bg-white/10 px-2.5 py-1.5 text-[12px] font-semibold hover:bg-white/15"
          >
            <LogOut size={14} />
            {tr('Sign out')}
          </button>
          <a href={href('/')} className="rounded-[8px] px-2.5 py-1.5 text-[12px] text-white/70 hover:text-white">
            {tr('Public portal')}
          </a>
        </div>
      </div>
    </nav>
  )

  return (
    <div className="min-h-screen bg-[var(--bg-F2F6F5)] text-[var(--fg-173B57)]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] bg-[var(--bg-0F2C43)] lg:block">{side}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[260px] bg-[var(--bg-0F2C43)]">
            {side}
            <button type="button" onClick={() => setOpen(false)} className="absolute right-3 top-5 text-white" aria-label={tr('Close menu')}>
              <X />
            </button>
          </aside>
        </div>
      )}
      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex flex-wrap items-center gap-3 border-b border-[var(--bd-E1E8E6)] bg-[var(--surface)]/90 px-5 py-3.5 backdrop-blur lg:px-8">
          <button type="button" className="lg:hidden" onClick={() => setOpen(true)} aria-label={tr('Open menu')}>
            <Menu />
          </button>
          <h1 className="font-[Lexend] text-[19px] font-extrabold tracking-[-0.4px]">{title}</h1>
          {user.role !== 'ADMIN' && user.county && (
            <span className="rounded-full bg-[var(--bg-EAF1F2)] px-2.5 py-1 text-[12px] font-semibold text-[var(--fg-3D5563)]">
              {tr('{county} County', { county: user.county })}
            </span>
          )}
          <span className="hidden h-4 w-px bg-[var(--bd-CBD8DC)] md:inline-block" aria-hidden="true" />
          <span className="hidden items-center gap-1.5 text-[13px] font-medium text-[var(--fg-5D7380)] md:inline-flex">
            <Calendar size={14} className="shrink-0 text-[var(--fg-159F98)]" />
            {new Date().toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </span>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {actions}
            <button
              type="button"
              disabled={api.busy}
              onClick={() => void refreshFromServer()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--bd-CBD8DC)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--fg-173B57)] transition-colors hover:bg-[var(--bg-F2F6F7)] disabled:opacity-60"
            >
              <RefreshCw size={13} className={api.busy ? 'animate-spin' : ''} />
              {tr('Refresh live data')}
            </button>
            <Toggles />
          </div>
        </header>
        <main className="px-5 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  )
}
