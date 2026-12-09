import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { emailToUsername } from '../auth/username'
import { panelPath } from '../../shared/utils/kayitPath'
import ScrollToTopButton from '../../shared/components/ScrollToTopButton'
import PublicTopBar from './PublicTopBar'
import { useLocale } from './i18n'
import { SITE_LEGAL_NAME, SITE_LOGO_DARK_SRC, SITE_LOGO_SRC, SITE_NAME } from './siteContent'
import { useTheme } from '../../shared/theme/ThemeContext'
import { goHomeAndScrollTo, scrollToSection } from './scrollToSection'

function LogoMark({
  className = 'h-10 w-auto sm:h-12 md:h-13',
  forceDark = false,
}: {
  className?: string
  forceDark?: boolean
}) {
  const { theme } = useTheme()
  const [broken, setBroken] = useState(false)
  const src = forceDark || theme === 'dark' ? SITE_LOGO_DARK_SRC : SITE_LOGO_SRC
  useEffect(() => {
    setBroken(false)
  }, [src])
  if (broken) {
    return (
      <div
        className="relative flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[linear-gradient(145deg,#0f4a38,#1a6b52)] text-white shadow-md ring-2 ring-[#e8d5a3]/45 sm:size-12"
        aria-hidden
      >
        <span className="font-brand text-base tracking-wide sm:text-lg">UK</span>
      </div>
    )
  }
  return (
    <img
      src={src}
      alt=""
      className={`shrink-0 object-contain transition-transform duration-200 group-hover:scale-[1.03] ${className}`}
      onError={() => setBroken(true)}
    />
  )
}

export default function PublicSiteLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, signOut } = useAuth()
  const { t, dir } = useLocale()
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const displayName = emailToUsername(user?.email)

  async function handlePublicSignOut() {
    setMenuOpen(false)
    navigate('/', { replace: true })
    await signOut()
  }

  const NAV = [
    { id: 'banner', label: t('navAnasayfa') },
    { id: 'duyurular', label: t('navDuyurular') },
    { id: 'basvuru-bilgi', label: t('navBasvuru') },
    { id: 'iletisim', label: t('navIletisim') },
  ] as const

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  function onNav(id: string) {
    const wasMenuOpen = menuOpen
    setMenuOpen(false)
    if (location.pathname === '/' || location.pathname === '') {
      if (wasMenuOpen) {
        window.setTimeout(() => scrollToSection(id), 80)
      } else {
        scrollToSection(id)
      }
      return
    }
    // SSS vb. sayfadan: Bağış Yap / duyurular / başvuru / iletişim — doğru bölüme hizala
    goHomeAndScrollTo(id)
  }

  return (
    <div className="uk-public min-h-screen text-[var(--uk-ink)]" dir={dir}>
      {/* Tema + dil + menü — kaydırınca sabit kalır */}
      <div className="sticky top-0 z-50">
        <PublicTopBar />

        <header
          className={[
            'transition-[background,box-shadow,border-color] duration-200',
            scrolled
              ? 'border-b border-[var(--uk-green)]/15 bg-[var(--uk-sand)] shadow-md'
              : 'border-b border-transparent bg-[var(--uk-sand)]/95',
          ].join(' ')}
        >
          <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
            <Link
              to="/"
              className="group flex min-w-0 flex-1 items-center gap-2 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[var(--uk-green)]/40 sm:gap-3"
              onClick={() => onNav('banner')}
            >
              <LogoMark />
              <div className="min-w-0 leading-tight">
                <p className="whitespace-nowrap font-brand text-[15px] font-bold leading-tight text-[var(--uk-green)] sm:text-lg md:text-xl">
                  Umut Kervanı
                </p>
                <p className="text-[10px] font-semibold tracking-[0.14em] text-[var(--uk-muted)] uppercase sm:text-[11px]">
                  Balıkesir
                </p>
              </div>
            </Link>

            <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Site menüsü">
              {NAV.map((item) => (
                <span key={item.id} className="contents">
                  <button
                    type="button"
                    onClick={() => onNav(item.id)}
                    className="cursor-pointer rounded-full px-3.5 py-2 text-sm font-semibold text-[var(--uk-ink)]/80 transition duration-200 hover:-translate-y-0.5 hover:bg-[var(--uk-green)]/12 hover:text-[var(--uk-green)]"
                  >
                    {item.label}
                  </button>
                  {item.id === 'basvuru-bilgi' ? (
                    <button
                      type="button"
                      onClick={() => navigate('/sss')}
                      className="cursor-pointer rounded-full px-3.5 py-2 text-sm font-semibold text-[var(--uk-ink)]/80 transition duration-200 hover:-translate-y-0.5 hover:bg-[var(--uk-green)]/12 hover:text-[var(--uk-green)]"
                    >
                      {t('navSss')}
                    </button>
                  ) : null}
                </span>
              ))}
            </nav>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => onNav('bagis')}
                className="uk-public-btn-donate inline-flex !h-7 !min-h-0 cursor-pointer items-center justify-center !px-2.5 !py-0 !text-[11px] sm:!h-9 sm:!px-3.5 sm:!text-xs"
              >
                {t('bagisYap')}
              </button>

              {/* Masaüstü hesap — sakin, Bağış ile yarışmayan */}
              {user ? (
                <div className="hidden items-center gap-2 rounded-2xl border border-[var(--uk-green)]/15 bg-[var(--uk-surface)]/80 px-2.5 py-1.5 shadow-sm xl:flex">
                  <div className="min-w-0 pl-0.5">
                    <p className="max-w-[9rem] truncate text-xs font-semibold text-[var(--uk-ink)]">
                      {displayName || 'Yönetici'}
                    </p>
                    <p className="text-[10px] font-medium text-[var(--uk-muted)]">Oturum açık</p>
                  </div>
                  <Link
                    to={panelPath()}
                    className="inline-flex h-8 min-h-0 shrink-0 items-center justify-center rounded-full bg-[var(--uk-green)] px-3 text-xs font-bold leading-none text-white transition duration-200 hover:-translate-y-0.5 hover:brightness-110"
                  >
                    {t('paneleGit')}
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handlePublicSignOut()}
                    className="inline-flex h-8 min-h-0 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#c0392b] px-3 text-xs font-bold leading-none text-white transition duration-200 hover:-translate-y-0.5 hover:bg-[#a93226]"
                  >
                    {t('cikisYap')}
                  </button>
                </div>
              ) : (
                <Link
                  to="/giris"
                  className="hidden items-center gap-1.5 rounded-full bg-[var(--uk-green)] px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-[var(--uk-green)]/20 ring-1 ring-[#e8d5a3]/30 transition duration-200 hover:-translate-y-0.5 hover:brightness-110 hover:shadow-lg xl:inline-flex"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden
                    className="hidden sm:block"
                  >
                    <path
                      d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span>{t('yonetici')}</span>
                </Link>
              )}

              <button
                type="button"
                className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-[var(--uk-green)]/20 bg-[var(--uk-surface)] transition duration-200 hover:border-[var(--uk-green)]/40 hover:bg-[var(--uk-green)]/10 xl:hidden"
                aria-expanded={menuOpen}
                aria-label="Menü"
                onClick={() => setMenuOpen((v) => !v)}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
                  {menuOpen ? (
                    <path
                      d="M6 6l12 12M18 6L6 18"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  ) : (
                    <path
                      d="M4 7h16M4 12h16M4 17h16"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  )}
                </svg>
              </button>
            </div>
          </div>

          {menuOpen && (
            <div className="border-t border-[var(--uk-green)]/10 bg-[var(--uk-sand)] px-4 py-3 xl:hidden">
              <div className="mx-auto flex max-w-6xl flex-col gap-1">
                {NAV.map((item) => (
                  <span key={item.id} className="contents">
                    <button
                      type="button"
                      onClick={() => onNav(item.id)}
                      className="rounded-xl px-3 py-3 text-left text-sm font-semibold transition hover:bg-white/70"
                    >
                      {item.label}
                    </button>
                    {item.id === 'basvuru-bilgi' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false)
                          navigate('/sss')
                        }}
                        className="rounded-xl px-3 py-3 text-left text-sm font-semibold transition hover:bg-white/70"
                      >
                        {t('navSss')}
                      </button>
                    ) : null}
                  </span>
                ))}
                {user ? (
                  <div className="mt-2 space-y-1.5 border-t border-[var(--uk-green)]/10 pt-3">
                    {displayName && (
                      <p className="px-1 text-center text-xs font-semibold text-[var(--uk-muted)]">
                        {displayName}
                      </p>
                    )}
                    <Link
                      to={panelPath()}
                      className="block rounded-xl bg-[var(--uk-green)] px-3 py-3 text-center text-sm font-bold text-white transition hover:brightness-110"
                      onClick={() => setMenuOpen(false)}
                    >
                      {t('paneleGit')}
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handlePublicSignOut()}
                      className="w-full rounded-xl bg-[#c0392b] px-3 py-3 text-center text-sm font-bold text-white transition hover:bg-[#a93226]"
                    >
                      {t('cikisYap')}
                    </button>
                  </div>
                ) : (
                  <div className="mt-2 border-t border-[var(--uk-green)]/10 pt-3">
                    <Link
                      to="/giris"
                      onClick={() => setMenuOpen(false)}
                      className="block rounded-xl bg-[var(--uk-green)] px-3 py-3 text-center text-sm font-bold text-white transition hover:brightness-110"
                    >
                      {t('yoneticiGiris')}
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}
        </header>
      </div>

      <Outlet />

      <footer className="relative mt-4 overflow-hidden bg-[var(--uk-green-dark)] text-white">
        <div className="pointer-events-none absolute inset-0 uk-public-pattern opacity-20" />
        <div className="uk-ornament opacity-70" />
        <div className="relative mx-auto max-w-6xl px-4 py-12">
          <div className="grid gap-10 lg:grid-cols-[1.35fr_0.75fr]">
            <div>
              <p className="font-brand text-2xl font-bold sm:text-3xl">{SITE_NAME}</p>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">
                {t('footerAbout')}
              </p>
            </div>
            <div className="flex flex-col gap-2 lg:items-stretch">
              <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#e8d5a3]/80">
                {t('hizliErisim')}
              </p>
              <button
                type="button"
                onClick={() => onNav('duyurular')}
                className="w-full cursor-pointer rounded-full bg-white/10 px-3.5 py-2.5 text-sm font-semibold transition duration-200 hover:-translate-y-0.5 hover:bg-white/20"
              >
                {t('navDuyurular')}
              </button>
              <Link
                to="/basvuru"
                className="w-full rounded-full bg-white/10 px-3.5 py-2.5 text-center text-sm font-semibold transition duration-200 hover:-translate-y-0.5 hover:bg-white/20"
              >
                {t('muhtacBasvuru')}
              </Link>
              <button
                type="button"
                onClick={() => onNav('bagis')}
                className="w-full cursor-pointer rounded-full bg-[#c45c4a] px-3.5 py-2.5 text-sm font-bold transition duration-200 hover:-translate-y-0.5 hover:bg-[#b04e3d]"
              >
                {t('bagisYap')}
              </button>
              <button
                type="button"
                onClick={() => onNav('iletisim')}
                className="w-full cursor-pointer rounded-full bg-white/10 px-3.5 py-2.5 text-sm font-semibold transition duration-200 hover:-translate-y-0.5 hover:bg-white/20"
              >
                {t('navIletisim')}
              </button>
              <Link
                to="/sss"
                className="w-full rounded-full bg-[#e8d5a3] px-3.5 py-2.5 text-center text-sm font-bold text-[var(--uk-green-dark)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#f0e4c0]"
              >
                {t('navSss')}
              </Link>
            </div>
          </div>
        </div>
        <div className="relative border-t border-white/10 px-4 py-4 text-center">
          <p className="text-sm font-semibold text-white/90">{SITE_LEGAL_NAME}</p>
          <p className="mt-1 text-xs text-white/55">© {new Date().getFullYear()}</p>
        </div>
      </footer>

      <ScrollToTopButton label={t('yukariCik')} dir={dir} />
    </div>
  )
}

/*
 * وَمَا تُنفِقُوا مِنْ خَيْرٍ فَلِأَنفُسِكُمْ
 */
