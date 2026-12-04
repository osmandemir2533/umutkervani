import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../features/auth/AuthContext'
import { emailToUsername } from '../../features/auth/username'
import { PANEL_BASE, panelPath, tespitYeniPath } from '../utils/kayitPath'
import { useTheme } from '../theme/ThemeContext'
import LiveClock from './LiveClock'
import ScrollToTopButton from './ScrollToTopButton'

function ListIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

function SearchIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
      <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function PlusIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

function ExitIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function ThemeIcon({ dark }: { dark: boolean }) {
  return dark ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4M12 8a4 4 0 100 8 4 4 0 000-8z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M21 14.5A8.5 8.5 0 1111.5 3 7 7 0 0021 14.5z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function Layout() {
  const { signOut, user } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [newMenuOpen, setNewMenuOpen] = useState(false)
  const hideMobileDock =
    pathname === `${PANEL_BASE}/duyurular` ||
    pathname === `${PANEL_BASE}/stok` ||
    pathname === `${PANEL_BASE}/bagiscilar`
  const hideDesktopFab =
    pathname === `${PANEL_BASE}/kayit/yeni` ||
    pathname.endsWith('/duzenle') ||
    hideMobileDock
  const displayName = emailToUsername(user?.email)

  useEffect(() => {
    setNewMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!newMenuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNewMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [newMenuOpen])

  async function handleSignOut() {
    // Önce ana siteye çık — yoksa ProtectedRoute /giris’e atar
    navigate('/', { replace: true })
    await signOut()
  }

  function focusSearch() {
    if (pathname === PANEL_BASE || pathname === `${PANEL_BASE}/`) {
      window.dispatchEvent(new CustomEvent('uk:focus-search'))
      return
    }
    navigate(panelPath(), { state: { focusSearch: true } })
  }

  return (
    <div className="min-h-screen pb-[calc(5.25rem+var(--safe-bottom))] sm:pb-8">
      <header
        className="sticky top-0 z-20 overflow-hidden text-white shadow-lg"
        style={{ boxShadow: `0 10px 30px -12px var(--uk-header-shadow)` }}
      >
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(120deg, #0a2f24 0%, #0f4a38 55%, #1a6b52 100%)',
          }}
        />
        <div className="relative mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5">
          <Link
            to={panelPath()}
            className="min-w-0 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#e8d5a3]">
              Balıkesir · Umut Kervanı
            </p>
            <h1 className="font-brand truncate text-xl font-bold leading-tight text-white sm:text-2xl">
              Panel
            </h1>
          </Link>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              to="/"
              className="uk-press hidden rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-white ring-1 ring-white/20 hover:bg-white/20 sm:inline-flex"
            >
              Ana web site
            </Link>
            <Link
              to={`${PANEL_BASE}/duyurular`}
              className="uk-press hidden rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-[#e8d5a3] ring-1 ring-white/20 hover:bg-white/20 sm:inline-flex"
            >
              Web site duyurular
            </Link>
            <Link
              to={`${PANEL_BASE}/stok`}
              className="uk-press hidden rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-[#e8d5a3] ring-1 ring-white/20 hover:bg-white/20 sm:inline-flex"
            >
              Stok
            </Link>
            <Link
              to={`${PANEL_BASE}/bagiscilar`}
              className="uk-press hidden rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-[#e8d5a3] ring-1 ring-white/20 hover:bg-white/20 sm:inline-flex"
            >
              Bağışçılarımız
            </Link>
            <LiveClock />
            <button
              type="button"
              onClick={toggleTheme}
              className="uk-press inline-flex size-10 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/25"
              title={theme === 'dark' ? 'Açık mod' : 'Koyu mod'}
              aria-label="Tema değiştir"
            >
              <ThemeIcon dark={theme === 'dark'} />
            </button>
            <div className="hidden flex-col items-end gap-1 sm:flex">
              <button
                type="button"
                onClick={() => {
                  void handleSignOut()
                }}
                className="uk-press inline-flex items-center gap-1.5 rounded-xl bg-[#c45c4a] px-3.5 py-2.5 text-sm font-bold text-white shadow-md shadow-black/20 ring-1 ring-white/10 hover:bg-[#b04e3d]"
              >
                <ExitIcon />
                <span>Çıkış</span>
              </button>
              {displayName && (
                <p className="max-w-[12rem] truncate px-0.5 text-[11px] font-semibold tracking-wide text-[#e8d5a3]">
                  {displayName}
                </p>
              )}
            </div>
            <button
              type="button"
              className="uk-press inline-flex size-10 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/20 sm:hidden"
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
          <div className="relative border-t border-white/10 bg-black/20 px-4 py-3 sm:hidden">
            <div className="mx-auto flex max-w-5xl flex-col gap-2">
              <Link
                to={`${PANEL_BASE}/duyurular`}
                className="rounded-xl bg-white/10 px-3 py-3 text-sm font-bold text-[#e8d5a3]"
                onClick={() => setMenuOpen(false)}
              >
                Web site duyurular
              </Link>
              <Link
                to={`${PANEL_BASE}/stok`}
                className="rounded-xl bg-white/10 px-3 py-3 text-sm font-bold text-[#e8d5a3]"
                onClick={() => setMenuOpen(false)}
              >
                Stok
              </Link>
              <Link
                to={`${PANEL_BASE}/bagiscilar`}
                className="rounded-xl bg-white/10 px-3 py-3 text-sm font-bold text-[#e8d5a3]"
                onClick={() => setMenuOpen(false)}
              >
                Bağışçılarımız
              </Link>
              {displayName && (
                <p className="px-1 pt-1 text-xs font-semibold text-[#e8d5a3]">{displayName}</p>
              )}
              <Link
                to="/"
                className="rounded-xl bg-white/10 px-3 py-3 text-sm font-bold text-white"
                onClick={() => setMenuOpen(false)}
              >
                Ana web site
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  void handleSignOut()
                }}
                className="rounded-xl bg-[#c45c4a] px-3 py-3 text-left text-sm font-bold text-white"
              >
                Çıkış
              </button>
            </div>
          </div>
        )}
        <div className="relative uk-ornament opacity-70" />
      </header>

      <main className="mx-auto max-w-5xl px-4 py-5 sm:py-7">
        <Outlet />
      </main>

      {newMenuOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/25 backdrop-blur-[1px]"
          aria-hidden
          onClick={() => setNewMenuOpen(false)}
        />
      )}

      {/* Mobil yeni kayıt baloncuk seçenekleri */}
      {newMenuOpen && (
        <div
          className="fixed bottom-[calc(5.25rem+var(--safe-bottom))] right-4 z-30 flex flex-col items-end gap-2.5 sm:hidden"
          role="menu"
          aria-label="Yeni form seçenekleri"
        >
          <Link
            to="/basvuru"
            role="menuitem"
            onClick={() => setNewMenuOpen(false)}
            className="uk-press flex items-center gap-2.5 rounded-2xl border border-[var(--uk-border)] bg-[var(--uk-surface)] px-4 py-3 text-sm font-bold text-[var(--uk-text)] shadow-xl transition hover:border-[var(--uk-accent)] hover:text-[var(--uk-accent)]"
          >
            <span>1. Form · Muhtaç Talep Formu</span>
          </Link>
          <Link
            to={tespitYeniPath()}
            role="menuitem"
            onClick={() => setNewMenuOpen(false)}
            className="uk-press flex items-center gap-2.5 rounded-2xl border border-[var(--uk-border)] bg-[var(--uk-surface)] px-4 py-3 text-sm font-bold text-[var(--uk-text)] shadow-xl transition hover:border-[var(--uk-accent)] hover:text-[var(--uk-accent)]"
          >
            <span>2. Form · Muhtaç Tespit Formu</span>
          </Link>
        </div>
      )}

      {!hideMobileDock && (
        <nav className="uk-mobile-dock" aria-label="Mobil menü">
          <div className="uk-mobile-dock__pill">
            <NavLink
              to={panelPath()}
              end
              className={({ isActive }) =>
                ['uk-mobile-dock__btn', isActive ? 'is-active' : ''].join(' ')
              }
            >
              <ListIcon />
              Liste
            </NavLink>

            <button
              type="button"
              onClick={focusSearch}
              className="uk-mobile-dock__btn"
              aria-label="Ara"
            >
              <SearchIcon />
              Ara
            </button>

            <button
              type="button"
              onClick={() => setNewMenuOpen((v) => !v)}
              className="uk-mobile-dock__add"
              aria-label="Yeni kayıt seçenekleri"
              aria-expanded={newMenuOpen}
              aria-haspopup="menu"
            >
              <span
                className="inline-flex transition-transform duration-200"
                style={{ transform: newMenuOpen ? 'rotate(45deg)' : 'rotate(0deg)' }}
              >
                <PlusIcon size={22} />
              </span>
            </button>
          </div>
        </nav>
      )}

      {!hideDesktopFab && (
        <div className="fixed bottom-6 right-6 z-30 hidden flex-col items-end gap-2.5 sm:flex">
          {newMenuOpen && (
            <div
              className="flex flex-col items-end gap-2"
              role="menu"
              aria-label="Yeni form seçenekleri"
            >
              <Link
                to="/basvuru"
                role="menuitem"
                onClick={() => setNewMenuOpen(false)}
                className="uk-press flex items-center gap-2.5 rounded-2xl border border-[var(--uk-border)] bg-[var(--uk-surface)] px-4 py-3 text-sm font-bold text-[var(--uk-text)] shadow-xl transition hover:-translate-y-0.5 hover:border-[var(--uk-accent)] hover:text-[var(--uk-accent)]"
              >
                <span>1. Form · Muhtaç Talep Formu</span>
              </Link>
              <Link
                to={tespitYeniPath()}
                role="menuitem"
                onClick={() => setNewMenuOpen(false)}
                className="uk-press flex items-center gap-2.5 rounded-2xl border border-[var(--uk-border)] bg-[var(--uk-surface)] px-4 py-3 text-sm font-bold text-[var(--uk-text)] shadow-xl transition hover:-translate-y-0.5 hover:border-[var(--uk-accent)] hover:text-[var(--uk-accent)]"
              >
                <span>2. Form · Muhtaç Tespit Formu</span>
              </Link>
            </div>
          )}
          <button
            type="button"
            onClick={() => setNewMenuOpen((v) => !v)}
            className="uk-btn-primary shadow-xl"
            aria-expanded={newMenuOpen}
            aria-haspopup="menu"
          >
            <span
              className="inline-flex transition-transform duration-200"
              style={{ transform: newMenuOpen ? 'rotate(45deg)' : 'rotate(0deg)' }}
            >
              <PlusIcon />
            </span>
            Yeni Kayıt
          </button>
        </div>
      )}

      <ScrollToTopButton
        bottomClassName={
          hideMobileDock
            ? 'bottom-[calc(1.25rem+var(--safe-bottom))] sm:bottom-6'
            : hideDesktopFab
              ? 'bottom-[calc(5.25rem+var(--safe-bottom))] sm:bottom-6'
              : 'bottom-[calc(5.25rem+var(--safe-bottom))] sm:bottom-24'
        }
      />
    </div>
  )
}

/*
 * وَالَّذِينَ آمَنُوا وَهَاجَرُوا وَجَاهَدُوا فِي سَبِيلِ اللَّهِ
 */
