import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { SITE_LOGO_DARK_SRC } from '../site/siteContent'
import { panelPath } from '../../shared/utils/kayitPath'
import { useAuth } from './AuthContext'

export default function LoginPage() {
  const { user, signIn, loading } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (!loading && user) {
    return <Navigate to={panelPath()} replace />
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    const result = await signIn(username.trim(), password)
    setSubmitting(false)
    if (result.error) {
      setError('Giriş başarısız. Kullanıcı adı veya şifreyi kontrol edin.')
      return
    }
    navigate(panelPath(), { replace: true })
  }

  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-hidden bg-[var(--uk-sand)] text-[var(--uk-ink)]">
      <div className="relative flex flex-1 flex-col justify-end px-5 pb-12 pt-14 text-white sm:justify-center sm:pb-16">
        <div
          className="absolute inset-0 -z-10"
          style={{
            background:
              'linear-gradient(165deg, #0a2f24 0%, #0f4a38 42%, #1a6b52 78%, #246b4a 100%)',
          }}
        />
        <div className="pointer-events-none absolute -right-16 top-10 size-56 rounded-full bg-[radial-gradient(circle,#e8d5a3_0%,transparent_70%)] opacity-20 blur-2xl" />

        <div className="uk-fade-up mx-auto w-full max-w-md text-center">
          <p
            className="font-arabic text-[1.65rem] leading-relaxed text-[#e8d5a3] sm:text-3xl"
            dir="rtl"
            lang="ar"
          >
            بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
          </p>
          <img
            src={SITE_LOGO_DARK_SRC}
            alt="Umut Kervanı Balıkesir"
            className="mx-auto mt-5 h-28 w-auto object-contain drop-shadow-lg sm:h-32"
          />
          <div className="uk-ornament mx-auto my-5 w-40" />
          <p className="text-sm text-white/80 sm:text-base">Yönetim paneli · Balıkesir</p>
        </div>
      </div>

      <div className="uk-fade-up-delay relative z-10 -mt-6 rounded-t-[2rem] border-t border-[var(--uk-input-border)] bg-[var(--uk-surface)] px-5 pb-[max(1.75rem,var(--safe-bottom))] pt-7 shadow-[0_-12px_40px_rgba(10,47,36,0.2)] sm:mx-auto sm:-mt-10 sm:mb-12 sm:w-full sm:max-w-md sm:rounded-[1.75rem] sm:border sm:border-[var(--uk-input-border)] sm:px-7 sm:py-8 sm:shadow-[0_18px_50px_rgba(10,47,36,0.22)]">
        <form onSubmit={handleSubmit} className="mx-auto w-full max-w-md space-y-4">
          <div>
            <label htmlFor="username" className="mb-1.5 block text-sm font-semibold text-[var(--uk-ink)]">
              Kullanıcı adı
            </label>
            <input
              id="username"
              type="text"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="uk-input text-base"
              placeholder="örn. ahmet"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-[var(--uk-ink)]">
              Şifre
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="uk-input text-base"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-[var(--uk-u1-bg)] px-3.5 py-2.5 text-sm font-medium text-[var(--uk-u1-text)]">
              {error}
            </p>
          )}

          <button type="submit" disabled={submitting} className="uk-btn-primary mt-1 w-full text-base">
            {submitting ? 'Giriş yapılıyor…' : 'Giriş Yap'}
          </button>

          <p className="pt-1 text-center text-sm">
            <Link to="/" className="font-semibold text-[var(--uk-green)] hover:underline">
              ← Siteye dön
            </Link>
          </p>

          <p className="pt-2 text-center font-arabic text-sm text-[var(--uk-muted)]" dir="rtl" lang="ar">
            وَتَعَاوَنُوا عَلَى ٱلْبِرِّ وَٱلتَّقْوَىٰ
          </p>
        </form>
      </div>
    </div>
  )
}

/*
 * وَقُل رَّبِّ أَدْخِلْنِي مُدْخَلَ صِدْقٍ وَأَخْرِجْنِي مُخْرَجَ صِدْقٍ
 * "Rabbim! Beni doğrulukla girdir ve doğrulukla çıkar." (İsrâ 17/80)
 */
