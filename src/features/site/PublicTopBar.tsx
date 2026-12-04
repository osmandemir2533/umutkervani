import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useTheme } from '../../shared/theme/ThemeContext'
import { panelPath } from '../../shared/utils/kayitPath'
import { useLocale } from './i18n'
import { SITE_LEGAL_NAME } from './siteContent'

function SunIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4M12 8a4 4 0 100 8 4 4 0 000-8z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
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

type Props = {
  /** Başvuru sayfasında "Siteye dön" butonu */
  showBackToSite?: boolean
}

export default function PublicTopBar({ showBackToSite = false }: Props) {
  const { user } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const { t, locale, setLocale, locales } = useLocale()
  const optionStyle =
    theme === 'dark'
      ? { backgroundColor: '#0f2a22', color: '#f5f0e4' }
      : { backgroundColor: '#ffffff', color: '#0f172a' }

  return (
    <div className="bg-[var(--uk-green-dark)] text-[#e8d5a3]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-1.5 sm:gap-3 sm:px-4">
        <p className="min-w-0 flex-1 text-[8.5px] font-semibold leading-[1.25] tracking-wide text-[#e8d5a3]/95 sm:truncate sm:text-[11px] sm:leading-tight">
          {SITE_LEGAL_NAME}
        </p>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {showBackToSite && user && (
            <Link
              to={panelPath()}
              className="inline-flex h-7 items-center gap-1 rounded-full bg-[#e8d5a3]/20 px-2.5 text-[11px] font-bold text-[#e8d5a3] ring-1 ring-[#e8d5a3]/40 transition duration-200 hover:-translate-y-0.5 hover:bg-[#e8d5a3]/30 sm:h-8 sm:px-3 sm:text-xs"
            >
              <span>{t('paneleGit')}</span>
            </Link>
          )}
          {showBackToSite && (
            <Link
              to="/"
              className="inline-flex h-7 items-center gap-1 rounded-full bg-white/12 px-2.5 text-[11px] font-bold text-white ring-1 ring-white/20 transition duration-200 hover:-translate-y-0.5 hover:bg-white/22 sm:h-8 sm:px-3 sm:text-xs"
            >
              <span aria-hidden>←</span>
              <span>{t('siteyeDon')}</span>
            </Link>
          )}

          {/* Tek tıkla değişen tema butonu — neresine basılırsa değişir */}
          <button
            type="button"
            onClick={toggleTheme}
            title={theme === 'dark' ? t('temaAcik') : t('temaKoyu')}
            aria-label={theme === 'dark' ? t('temaAcik') : t('temaKoyu')}
            className="inline-flex items-center gap-0.5 rounded-full bg-white/10 p-0.5 ring-1 ring-white/15 transition duration-200 hover:bg-white/20 hover:ring-white/30"
          >
            <span
              className={[
                'inline-flex size-7 items-center justify-center rounded-full transition sm:size-8',
                theme === 'light' ? 'bg-white/25 text-white shadow-sm' : 'text-[#e8d5a3]/65',
              ].join(' ')}
            >
              <SunIcon />
            </span>
            <span
              className={[
                'inline-flex size-7 items-center justify-center rounded-full transition sm:size-8',
                theme === 'dark' ? 'bg-white/25 text-white shadow-sm' : 'text-[#e8d5a3]/65',
              ].join(' ')}
            >
              <MoonIcon />
            </span>
          </button>

          <label className="sr-only" htmlFor="uk-locale">
            {t('dil')}
          </label>
          <select
            id="uk-locale"
            value={locale}
            onChange={(e) => setLocale(e.target.value as typeof locale)}
            className="h-7 cursor-pointer rounded-full border-0 bg-white/10 px-2 text-[11px] font-bold text-[#e8d5a3] ring-1 ring-white/15 outline-none transition duration-200 hover:bg-white/20 sm:h-8 sm:px-3 sm:text-xs"
          >
            {(Object.keys(locales) as Array<keyof typeof locales>).map((code) => (
              <option key={code} value={code} style={optionStyle}>
                {locales[code].label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="uk-ornament opacity-80" />
    </div>
  )
}

/*
 * وَقُل رَّبِّ زِدْنِي عِلْمًا
 */
