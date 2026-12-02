import { useEffect, useState, type ReactNode } from 'react'
import { LockKeyhole, Menu, X } from 'lucide-react'
import { Brand, Toggles } from '../ui'
import { href, useHashPath } from '../router'
import { t as tr, useLang } from '../i18n'
import { useTheme } from '../theme'

export function PortalShell({
  children,
  wide = false,
  overlay = false,
  overlayTone = 'dark',
}: {
  children: ReactNode
  back?: string
  title?: string
  wide?: boolean
  overlay?: boolean
  overlayTone?: 'dark' | 'light'
}) {
  useLang()
  const dark = useTheme() === 'dark'
  const rawPath = useHashPath()
  const currentPath = rawPath.split('?')[0] || '/'
  const isActive = (p: string) => (p === '/' ? currentPath === '/' || currentPath === '/home' || currentPath === '/app' : currentPath === p)

  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setMenuOpen(false)
  }, [currentPath])

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  const crystalTop = overlay && !scrolled
  const darkOverlayTop = crystalTop && overlayTone === 'dark'

  const navLinkCls = (active: boolean) =>
    `rounded-full px-4 py-2 text-[14px] font-semibold transition-all sm:text-[14.5px] ${
      darkOverlayTop
        ? active
          ? 'bg-white/20 text-white ring-1 ring-white/30 backdrop-blur-md'
          : 'text-white/90 hover:bg-white/15 hover:text-white'
        : active
          ? 'bg-[var(--bg-173B57)] text-white shadow-sm'
          : 'text-[var(--fg-3D5563)] hover:bg-[var(--bg-E6EEEE)] hover:text-[var(--fg-173B57)]'
    }`

  const mobileNavCls = (active: boolean) =>
    `flex items-center justify-between rounded-[12px] px-4 py-3 text-[15px] font-semibold transition-colors ${
      darkOverlayTop
        ? active
          ? 'bg-white/20 text-white ring-1 ring-white/25'
          : 'text-white/90 hover:bg-white/12 hover:text-white'
        : active
          ? 'bg-[var(--bg-173B57)] text-white'
          : 'text-[var(--fg-173B57)] hover:bg-[var(--bg-E6EEEE)]'
    }`

  const headerCls = menuOpen
    ? darkOverlayTop
      ? 'border-b border-white/15 bg-[#0B2545]/92 backdrop-blur-2xl backdrop-saturate-[180%]'
      : dark
        ? 'border-b border-white/12 bg-[#0F2137]/92 backdrop-blur-2xl backdrop-saturate-[180%]'
        : 'border-b border-[var(--bd-CBD8DC)]/60 bg-white/94 backdrop-blur-2xl backdrop-saturate-[180%]'
    : crystalTop
      ? 'border-b border-transparent bg-transparent shadow-none'
      : dark
        ? 'border-b border-white/12 bg-[#0F2137]/44 shadow-[0_12px_36px_-12px_rgba(0,0,0,0.45)] backdrop-blur-2xl backdrop-saturate-[180%]'
        : 'border-b border-white/55 bg-white/44 shadow-[0_12px_36px_-12px_rgba(11,37,69,0.18)] backdrop-blur-2xl backdrop-saturate-[180%]'

  const staffCls = darkOverlayTop
    ? 'ml-1 inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/12 px-4 py-2 text-[14px] font-bold text-white backdrop-blur-md transition-colors hover:bg-white hover:text-[#0B2545] sm:ml-2 sm:text-[14.5px]'
    : 'ml-1 inline-flex items-center gap-2 rounded-full border border-[var(--bd-159F98)]/45 bg-[var(--bg-E3F5F2)] px-4 py-2 text-[14px] font-bold text-[var(--fg-0E6F69)] transition-colors hover:bg-[var(--bg-159F98)] hover:text-white sm:ml-2 sm:text-[14.5px]'

  const menuBtnCls = darkOverlayTop
    ? 'inline-grid h-10 w-10 place-items-center rounded-full bg-white/14 text-white ring-1 ring-white/25 transition-colors hover:bg-white/22 lg:hidden'
    : 'inline-grid h-10 w-10 place-items-center rounded-full bg-[var(--surface)]/80 text-[var(--fg-173B57)] ring-1 ring-[var(--bd-CBD8DC)] transition-colors hover:bg-[var(--bg-E6EEEE)] lg:hidden'

  return (
    <div className="relative flex min-h-screen w-full flex-col bg-[var(--bg-F7FAF9)] text-[var(--fg-173B57)]">
      {/* Fixed full-width floating header: pure crystal-clear at hero top, transitioning to 44% liquid-glass blur on scroll */}
      <header className={`fixed inset-x-0 top-0 z-50 w-full transition-all duration-300 ${headerCls}`}>
        <div className="flex h-[74px] w-full items-center justify-between px-6 sm:px-10 lg:px-14 xl:px-16">
          <a href={href('/')} aria-label="AfyaHakiki" className="shrink-0">
            <span className="lg:hidden"><Brand inverse={darkOverlayTop} /></span>
            <span className="hidden lg:inline-flex"><Brand large inverse={darkOverlayTop} /></span>
          </a>

          <nav className="hidden items-center gap-1.5 lg:flex lg:gap-3.5">
            <a href={href('/')} className={navLinkCls(isActive('/'))}>
              {tr('Home')}
            </a>
            <a href={href('/search')} className={navLinkCls(isActive('/search'))}>
              {tr('Search Registry')}
            </a>
            <a href={href('/about')} className={navLinkCls(isActive('/about'))}>
              {tr('About')}
            </a>
            <a href={href('/staff/login')} className={staffCls}>
              <LockKeyhole size={14} />
              {tr('Staff')}
            </a>
            <div className="ml-1 sm:ml-2">
              <Toggles tone={darkOverlayTop ? 'dark' : 'light'} />
            </div>
          </nav>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-controls="portal-mobile-menu"
            aria-label={menuOpen ? tr('Close menu') : tr('Open menu')}
            className={menuBtnCls}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {menuOpen && (
          <div
            id="portal-mobile-menu"
            className={`border-t px-6 pb-5 pt-3 shadow-lg lg:hidden sm:px-10 ${
              darkOverlayTop
                ? 'border-white/12 bg-transparent text-white'
                : dark
                  ? 'border-white/12 bg-[#0F2137]/92 text-white backdrop-blur-2xl'
                  : 'border-[var(--bd-CBD8DC)]/60 bg-white/94 text-[var(--fg-173B57)] backdrop-blur-2xl'
            }`}
          >
            <nav className="flex flex-col gap-1.5">
              <a href={href('/')} onClick={() => setMenuOpen(false)} className={mobileNavCls(isActive('/'))}>
                {tr('Home')}
              </a>
              <a href={href('/search')} onClick={() => setMenuOpen(false)} className={mobileNavCls(isActive('/search'))}>
                {tr('Search Registry')}
              </a>
              <a href={href('/about')} onClick={() => setMenuOpen(false)} className={mobileNavCls(isActive('/about'))}>
                {tr('About')}
              </a>
              <a
                href={href('/staff/login')}
                onClick={() => setMenuOpen(false)}
                className={`mt-1 inline-flex items-center justify-center gap-2 rounded-[12px] px-4 py-3 text-[14.5px] font-bold transition-colors ${
                  darkOverlayTop
                    ? 'border border-white/35 bg-white/12 text-white hover:bg-white hover:text-[#0B2545]'
                    : 'border border-[var(--bd-159F98)]/45 bg-[var(--bg-E3F5F2)] text-[var(--fg-0E6F69)] hover:bg-[var(--bg-159F98)] hover:text-white'
                }`}
              >
                <LockKeyhole size={15} />
                {tr('Staff')}
              </a>
            </nav>

            <div className={`mt-4 flex items-center justify-between border-t pt-4 ${darkOverlayTop || dark ? 'border-white/12' : 'border-[var(--bd-CBD8DC)]/60'}`}>
              <span className={`text-[12px] font-semibold ${darkOverlayTop || dark ? 'text-white/70' : 'text-[var(--fg-5D7380)]'}`}>
                {tr('Language & Theme')}
              </span>
              <Toggles tone={darkOverlayTop ? 'dark' : 'light'} />
            </div>
          </div>
        )}
      </header>

      {menuOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 top-[74px] z-40 bg-[#0B2545]/35 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* Main Content */}
      <main className={`flex-1 ${overlay ? '' : 'pt-[74px]'}`}>
        {wide ? children : <div className="mx-auto w-full max-w-[680px] py-4">{children}</div>}
      </main>

      {/* Consistent Footer across all public pages */}
      <footer className="border-t border-[var(--bd-E1E8E6)] bg-[var(--surface)] px-6 py-10 sm:px-10 lg:px-14 xl:px-16">
        <div className="grid w-full gap-10 md:grid-cols-[1fr_auto_1fr] md:items-start">
          <div>
            <a href={href('/')} aria-label="AfyaHakiki">
              <Brand />
            </a>
            <p className="mt-3 max-w-[380px] text-[13.5px] leading-relaxed text-[var(--fg-5D7380)]">
              {tr('Cryptographic licensing and real-time verification for medical practitioners and health facilities across all 47 counties of Kenya.')}
            </p>
          </div>

          <div className="md:justify-self-center">
            <div className="text-[12px] font-bold uppercase tracking-[1px] text-[var(--fg-173B57)]">
              {tr('Trust & Standards')}
            </div>
            <ul className="mt-3 space-y-2 text-[13.5px] text-[var(--fg-5D7380)]">
              <li>
                <a href={href('/security')} className="hover:text-[var(--fg-159F98)]">
                  {tr('Verification Security')}
                </a>
              </li>
              <li>
                <a href={href('/privacy')} className="hover:text-[var(--fg-159F98)]">
                  {tr('Privacy & Data Protection')}
                </a>
              </li>
              <li>
                <a href={href('/terms')} className="hover:text-[var(--fg-159F98)]">
                  {tr('Terms of Use')}
                </a>
              </li>
            </ul>
          </div>

          <div className="md:justify-self-end">
            <div className="text-[12px] font-bold uppercase tracking-[1px] text-[var(--fg-173B57)]">
              {tr('Resources & Support')}
            </div>
            <ul className="mt-3 space-y-2 text-[13.5px] text-[var(--fg-5D7380)]">
              <li>
                <a href={href('/patient-safety')} className="hover:text-[var(--fg-159F98)]">
                  {tr('Patient Safety Guide')}
                </a>
              </li>
              <li>
                <a href={href('/help')} className="hover:text-[var(--fg-159F98)]">
                  {tr('Help Centre & FAQs')}
                </a>
              </li>
              <li>
                <a href={href('/councils')} className="hover:text-[var(--fg-159F98)]">
                  {tr('Statutory Health Councils')}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 w-full border-t border-[var(--bd-EDF2F1)] pt-6 text-center text-[12.5px] font-medium text-[var(--fg-7C909B)]">
          {tr('© 2026 AfyaHakiki · National Health Licensing & Verification Registry. All rights reserved.')}
        </div>
      </footer>
    </div>
  )
}
