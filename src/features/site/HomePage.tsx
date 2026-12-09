import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Reveal } from '../../shared/components/Reveal'
import DuyuruImageFrame from './DuyuruImageFrame'
import DuyuruMediaCarousel from './DuyuruMediaCarousel'
import { fetchPublicDuyurular } from './duyuruApi'
import { useLocale } from './i18n'
import {
  BAGIS_PLACEHOLDER,
  DUYURU_PREVIEW_COUNT,
  ILETISIM,
  SITE_NAME,
  SITE_TAGLINE,
  type SiteDuyuru,
} from './siteContent'
import { peekPendingHomeScroll, scheduleStableScroll } from './scrollToSection'

export default function HomePage() {
  const { t } = useLocale()
  const [duyurular, setDuyurular] = useState<SiteDuyuru[]>([])
  const [active, setActive] = useState<SiteDuyuru | null>(null)
  const [activeImg, setActiveImg] = useState(0)
  const [bannerIndex, setBannerIndex] = useState(0)
  const [bannerImg, setBannerImg] = useState(0)
  const [showAllDuyuru, setShowAllDuyuru] = useState(false)
  const [duyuruReady, setDuyuruReady] = useState(false)

  useEffect(() => {
    void fetchPublicDuyurular().then((list) => {
      setDuyurular(list)
      setDuyuruReady(true)
    })
  }, [])

  // SSS vb. sayfadan menüyle gelince: duyuru/banner oturunca doğru bölüme hizala
  // (erken kaydırma başvuru alanına düşüyordu — layout uzayınca kayma)
  useEffect(() => {
    if (!duyuruReady) return
    const id = peekPendingHomeScroll()
    if (!id) return
    const t = window.setTimeout(() => scheduleStableScroll(id), 80)
    return () => window.clearTimeout(t)
  }, [duyuruReady, duyurular])

  const bannerItems = duyurular.slice(0, 5)
  const current = bannerItems[bannerIndex] ?? bannerItems[0]
  const bannerImgs = current?.gorsel_urls ?? []
  const visibleDuyurular = showAllDuyuru
    ? duyurular
    : duyurular.slice(0, DUYURU_PREVIEW_COUNT)

  useEffect(() => {
    setBannerImg(0)
  }, [bannerIndex, current?.id])

  useEffect(() => {
    if (bannerItems.length < 2) return
    const timer = window.setInterval(() => {
      setBannerIndex((i) => (i + 1) % bannerItems.length)
    }, 8000)
    return () => window.clearInterval(timer)
  }, [bannerItems.length])

  useEffect(() => {
    if (bannerImgs.length < 2) return
    const timer = window.setInterval(() => {
      setBannerImg((i) => (i + 1) % bannerImgs.length)
    }, 4000)
    return () => window.clearInterval(timer)
  }, [bannerImgs.length, current?.id])

  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActive(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active])

  return (
    <>
      <section id="banner" className="scroll-mt-28">
        <div className="uk-public-hero relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 uk-public-pattern" />
          <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-20">
            <div className="uk-public-soft text-white">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#e8d5a3]/90">
                {SITE_TAGLINE}
              </p>
              <h1 className="mt-3 font-brand text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
                {SITE_NAME}
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
                {t('heroLead')}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  className="uk-public-btn-donate px-5 py-3 text-sm sm:text-base"
                  onClick={() =>
                    document.getElementById('bagis')?.scrollIntoView({ behavior: 'smooth' })
                  }
                >
                  {t('bagisYap')}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    document.getElementById('basvuru-bilgi')?.scrollIntoView({ behavior: 'smooth' })
                  }
                  className="inline-flex items-center justify-center rounded-full border border-white/30 bg-white/15 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/22 sm:text-base"
                >
                  {t('muhtacBasvuru')}
                </button>
              </div>
            </div>

            <div className="uk-public-soft-delay">
              {current ? (
                <div className="relative overflow-hidden rounded-[1.5rem] border border-white/20 shadow-2xl">
                  <button
                    type="button"
                    onClick={() => {
                      setActive(current)
                      setActiveImg(0)
                    }}
                    className="relative block w-full text-left text-white"
                  >
                    <DuyuruImageFrame
                      src={bannerImgs[bannerImg] ?? bannerImgs[0] ?? null}
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                      <span className="rounded-full bg-[#e8d5a3]/20 px-3 py-1 text-[11px] font-bold tracking-wide text-[#e8d5a3]">
                        {t('duyurular')}
                      </span>
                      {current.duyuru_tarihi && (
                        <p className="mt-2 text-xs font-semibold text-white/70">
                          {new Intl.DateTimeFormat('tr-TR', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          }).format(new Date(current.duyuru_tarihi))}
                        </p>
                      )}
                      <p className="mt-2 line-clamp-2 font-brand text-xl font-bold leading-snug sm:text-2xl">
                        {current.baslik || current.metin}
                      </p>
                      {current.baslik && (
                        <p className="mt-1 line-clamp-2 text-sm text-white/80">{current.metin}</p>
                      )}
                    </div>
                  </button>
                  {bannerItems.length > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label="Önceki duyuru"
                        className="absolute left-2 top-1/2 z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-lg text-white hover:bg-black/70"
                        onClick={() =>
                          setBannerIndex((i) => (i - 1 + bannerItems.length) % bannerItems.length)
                        }
                      >
                        ‹
                      </button>
                      <button
                        type="button"
                        aria-label="Sonraki duyuru"
                        className="absolute right-2 top-1/2 z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-lg text-white hover:bg-black/70"
                        onClick={() => setBannerIndex((i) => (i + 1) % bannerItems.length)}
                      >
                        ›
                      </button>
                    </>
                  )}
                  {bannerImgs.length > 1 && (
                    <div className="absolute bottom-24 left-0 right-0 flex justify-center gap-1.5 sm:bottom-28">
                      {bannerImgs.map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          aria-label={`Görsel ${i + 1}`}
                          className={[
                            'h-1.5 rounded-full',
                            i === bannerImg ? 'w-5 bg-[#e8d5a3]' : 'w-1.5 bg-white/45',
                          ].join(' ')}
                          onClick={() => setBannerImg(i)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              ) : null}

              {bannerItems.length > 1 && (
                <div className="mt-4 flex items-center justify-center gap-2 px-1">
                  {bannerItems.map((item, i) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={`Duyuru ${i + 1}`}
                      onClick={() => setBannerIndex(i)}
                      className={[
                        'h-2 rounded-full transition-all',
                        i === bannerIndex ? 'w-9 bg-[#e8d5a3]' : 'w-2.5 bg-white/35 hover:bg-white/55',
                      ].join(' ')}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section id="duyurular" className="scroll-mt-28 py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4">
          <Reveal direction="up">
            <div className="uk-public-section-head">
              <h2 className="font-brand text-3xl font-bold text-[var(--uk-green)] sm:text-4xl">
                {t('duyurular')}
              </h2>
              <div className="uk-ornament w-36" />
            </div>
          </Reveal>

          {duyurular.length === 0 ? (
            <p className="text-center text-[var(--uk-muted)]">{t('duyuruYok')}</p>
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2">
                {visibleDuyurular.map((d) => (
                  <article key={d.id} className="uk-public-card overflow-hidden">
                    <div className="relative">
                      <DuyuruMediaCarousel
                        urls={d.gorsel_urls}
                        intervalMs={4500}
                        onOpen={() => {
                          setActive(d)
                          setActiveImg(0)
                        }}
                      />
                      <span className="pointer-events-none absolute left-4 top-4 rounded-full bg-black/45 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white">
                        {t('duyurular')}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActive(d)
                        setActiveImg(0)
                      }}
                      className="block w-full p-5 text-left sm:p-6"
                    >
                      {d.duyuru_tarihi && (
                        <p className="text-xs font-semibold text-[var(--uk-muted)]">
                          {new Intl.DateTimeFormat('tr-TR', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          }).format(new Date(d.duyuru_tarihi))}
                        </p>
                      )}
                      <h3 className="mt-1 font-brand text-xl font-bold text-[var(--uk-ink)]">
                        {d.baslik || d.metin}
                      </h3>
                      {d.baslik && (
                        <p className="mt-2 line-clamp-3 text-[15px] leading-relaxed text-[var(--uk-muted)]">
                          {d.metin}
                        </p>
                      )}
                      <span className="mt-4 inline-flex text-sm font-bold text-[var(--uk-green)]">
                        {t('detayiOku')} →
                      </span>
                    </button>
                  </article>
                ))}
              </div>
              {duyurular.length > DUYURU_PREVIEW_COUNT && (
                <div className="mt-8 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setShowAllDuyuru((v) => !v)}
                    className="inline-flex flex-col items-center gap-1 rounded-full border border-[var(--uk-green)]/25 bg-[var(--uk-surface)] px-5 py-3 text-sm font-bold text-[var(--uk-green)] shadow-sm"
                  >
                    {showAllDuyuru ? 'Daha az göster' : `Diğer duyurular (${duyurular.length - DUYURU_PREVIEW_COUNT})`}
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      className={showAllDuyuru ? 'rotate-180 transition' : 'transition'}
                      aria-hidden
                    >
                      <path
                        d="M6 9l6 6 6-6"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-6" aria-hidden>
        <div className="flex items-center gap-3">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[var(--uk-green)]/30 to-[var(--uk-gold)]/45" />
          <span className="size-1.5 rotate-45 rounded-[1px] bg-[var(--uk-gold)]/70" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[var(--uk-green)]/30 to-[var(--uk-gold)]/45" />
        </div>
      </div>

      <section
        id="basvuru-bilgi"
        className="scroll-mt-28 border-y border-[var(--uk-green)]/10 bg-[color-mix(in_srgb,var(--uk-surface)_70%,transparent)]"
      >
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 lg:grid-cols-2 lg:items-center sm:py-16">
          <Reveal direction="left">
            <div>
              <h2 className="font-brand text-3xl font-bold text-[var(--uk-ink)] sm:text-4xl">
                {t('basvuruBaslik')}
              </h2>
              <div className="uk-ornament my-5 w-32" />
              <p className="text-base leading-relaxed text-[var(--uk-muted)] sm:text-lg">
                {t('basvuruP1')}
              </p>
              <p className="mt-3 text-base leading-relaxed text-[var(--uk-muted)] sm:text-lg">
                {t('basvuruP2')}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to="/basvuru"
                  className="uk-btn-primary rounded-full px-6 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg"
                >
                  {t('basvuruFormunaGit')}
                </Link>
                <button
                  type="button"
                  className="uk-btn-ghost cursor-pointer rounded-full transition duration-200 hover:-translate-y-0.5 hover:bg-[var(--uk-green)]/10"
                  onClick={() =>
                    document.getElementById('iletisim')?.scrollIntoView({ behavior: 'smooth' })
                  }
                >
                  {t('iletisimeGec')}
                </button>
              </div>
            </div>
          </Reveal>
          <Reveal direction="right" delay={120}>
            <div className="uk-public-card p-6 sm:p-8">
              <ul className="space-y-3 text-sm text-[var(--uk-ink)]">
                <li className="flex gap-3 rounded-2xl bg-[var(--uk-sand)]/70 px-4 py-3.5 transition duration-200 hover:translate-x-1">
                  <span className="font-bold text-[var(--uk-green)]">01</span>
                  {t('adim1')}
                </li>
                <li className="flex gap-3 rounded-2xl bg-[var(--uk-sand)]/70 px-4 py-3.5 transition duration-200 hover:translate-x-1">
                  <span className="font-bold text-[var(--uk-green)]">02</span>
                  {t('adim2')}
                </li>
                <li className="flex gap-3 rounded-2xl bg-[var(--uk-sand)]/70 px-4 py-3.5 transition duration-200 hover:translate-x-1">
                  <span className="font-bold text-[var(--uk-green)]">03</span>
                  {t('adim3')}
                </li>
              </ul>
            </div>
          </Reveal>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-6" aria-hidden>
        <div className="flex items-center gap-3">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[var(--uk-green)]/30 to-[var(--uk-gold)]/45" />
          <span className="size-1.5 rotate-45 rounded-[1px] bg-[var(--uk-gold)]/70" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[var(--uk-green)]/30 to-[var(--uk-gold)]/45" />
        </div>
      </div>

      <section id="bagis" className="scroll-mt-28 py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4">
          <Reveal direction="up">
            <div className="uk-public-section-head">
              <h2 className="font-brand text-3xl font-bold text-[var(--uk-green)] sm:text-4xl">
                {t('bagisBaslik')}
              </h2>
              <div className="uk-ornament w-36" />
              <p className="max-w-2xl text-sm text-[var(--uk-muted)] sm:text-base">{t('bagisLead')}</p>
            </div>
          </Reveal>

          <div className="overflow-hidden rounded-[1.75rem] border border-[var(--uk-green)]/15 bg-[var(--uk-surface)] shadow-lg shadow-[var(--uk-green)]/10">
            <div className="grid lg:grid-cols-2">
              <div className="uk-public-hero relative p-7 text-white sm:p-10">
                <div className="pointer-events-none absolute inset-0 uk-public-pattern opacity-40" />
                <div className="relative">
                  <h3 className="font-brand text-2xl font-bold sm:text-3xl">{t('hayraOrtak')}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-white/85 sm:text-base">
                    {t('bagisSide')}
                  </p>
                  <p
                    className="mt-8 font-arabic text-xl text-[#e8d5a3] sm:text-2xl"
                    dir="rtl"
                    lang="ar"
                  >
                    {t('bagisAyetAr')}
                  </p>
                  <p className="mt-2 text-xs text-white/70">{t('bagisAyetTr')}</p>
                </div>
              </div>
              <div className="space-y-5 bg-[var(--uk-surface)] p-7 text-[var(--uk-ink)] sm:p-10">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-[var(--uk-muted)]">
                    {t('hesapAdi')}
                  </p>
                  <p className="mt-1 select-all text-base font-semibold leading-snug text-[var(--uk-ink)]">
                    {BAGIS_PLACEHOLDER.hesapAdi}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-[var(--uk-muted)]">
                    {t('bankaAdi')}
                  </p>
                  <p className="mt-1 text-base font-semibold text-[var(--uk-ink)]">
                    {BAGIS_PLACEHOLDER.bankaAdi}
                  </p>
                </div>
                <div className="rounded-2xl border border-[var(--uk-gold)]/40 bg-[var(--uk-sand)] px-2.5 py-4 sm:px-5 sm:py-6">
                  <p className="text-xs font-bold uppercase tracking-wide text-[var(--uk-gold-text)]">
                    {t('iban')}
                  </p>
                  <p className="mt-2 select-all whitespace-nowrap font-mono text-[clamp(15px,4.4vw,1.25rem)] font-bold leading-snug tracking-tighter text-[var(--uk-green)] sm:tracking-wide">
                    {BAGIS_PLACEHOLDER.iban}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-6" aria-hidden>
        <div className="flex items-center gap-3">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[var(--uk-green)]/30 to-[var(--uk-gold)]/45" />
          <span className="size-1.5 rotate-45 rounded-[1px] bg-[var(--uk-gold)]/70" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[var(--uk-green)]/30 to-[var(--uk-gold)]/45" />
        </div>
      </div>

      <section
        id="iletisim"
        className="scroll-mt-28 border-t border-[var(--uk-green)]/10 bg-[color-mix(in_srgb,var(--uk-surface)_55%,transparent)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-6xl px-4">
          <Reveal direction="up">
            <div className="uk-public-section-head">
              <h2 className="font-brand text-3xl font-bold text-[var(--uk-green)] sm:text-4xl">
                {t('iletisimBaslik')}
              </h2>
              <div className="uk-ornament w-36" />
              <p className="max-w-2xl text-sm text-[var(--uk-muted)] sm:text-base">{t('iletisimLead')}</p>
            </div>
          </Reveal>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="grid gap-4 sm:grid-cols-2">
              <a
                href={`tel:+90${ILETISIM.telefon.replace(/\D/g, '').replace(/^0/, '')}`}
                className="uk-public-card block p-6 hover:no-underline"
              >
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--uk-muted)]">
                  {t('telefon')}
                </p>
                <p className="mt-2 font-brand text-2xl font-bold text-[var(--uk-green)]">
                  {ILETISIM.telefon}
                </p>
              </a>
              <a
                href={`mailto:${ILETISIM.email}`}
                className="uk-public-card block p-6 hover:no-underline"
              >
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--uk-muted)]">
                  {t('eposta')}
                </p>
                <p className="mt-2 break-all font-brand text-lg font-bold text-[var(--uk-green)]">
                  {ILETISIM.email}
                </p>
              </a>
              <div className="grid grid-cols-2 gap-3 sm:col-span-2">
                {ILETISIM.sosyal.map((s) => (
                  <a
                    key={s.id}
                    href={s.href}
                    target="_blank"
                    rel="noreferrer"
                    className="uk-public-card group flex flex-col items-center justify-center gap-2.5 p-5 text-center transition duration-200 hover:-translate-y-1 hover:no-underline sm:p-6"
                  >
                    <span
                      className={[
                        'inline-flex size-12 items-center justify-center rounded-2xl text-white shadow-md transition-transform duration-200 group-hover:scale-110',
                        s.id === 'instagram'
                          ? 'bg-[linear-gradient(135deg,#f58529_0%,#dd2a7b_50%,#8134af_100%)]'
                          : 'bg-[#111418] ring-1 ring-white/15',
                      ].join(' ')}
                      aria-hidden
                    >
                      {s.id === 'instagram' ? (
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                          <rect
                            x="3"
                            y="3"
                            width="18"
                            height="18"
                            rx="5"
                            stroke="currentColor"
                            strokeWidth="2"
                          />
                          <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
                          <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" />
                        </svg>
                      ) : (
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                        </svg>
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-wide text-[var(--uk-muted)]">
                        {s.label}
                      </p>
                      <p className="mt-0.5 truncate text-sm font-bold text-[var(--uk-green)] group-hover:underline sm:text-base">
                        @{s.handle}
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            </div>

            <div className="uk-public-card overflow-hidden p-0">
              <div className="flex items-start justify-between gap-3 px-5 pt-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-[var(--uk-muted)]">
                    {t('konum')}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[var(--uk-ink)]">{ILETISIM.adresSatir}</p>
                </div>
                <a
                  href={ILETISIM.mapsLink}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 rounded-full bg-[var(--uk-green)]/10 px-3 py-1.5 text-xs font-bold text-[var(--uk-green)] hover:bg-[var(--uk-green)]/15"
                >
                  {t('haritadaAc')}
                </a>
              </div>
              <div className="mt-3 aspect-[16/11] w-full sm:aspect-[16/10]">
                <iframe
                  title={t('konum')}
                  src={ILETISIM.mapEmbedUrl}
                  className="size-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {active && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--uk-green-dark)]/55 p-4 backdrop-blur-[2px] sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="duyuru-title"
          onClick={() => setActive(null)}
        >
          <div
            className="max-h-[88vh] w-full max-w-xl overflow-auto rounded-[1.6rem] bg-[var(--uk-surface)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {active.gorsel_urls.length > 0 && (
              <div>
                <DuyuruImageFrame src={active.gorsel_urls[activeImg] ?? active.gorsel_urls[0]} />
                {active.gorsel_urls.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto bg-black/90 px-3 py-2">
                    {active.gorsel_urls.map((url, i) => (
                      <button
                        key={url}
                        type="button"
                        onClick={() => setActiveImg(i)}
                        className={[
                          'h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2',
                          i === activeImg ? 'border-[#e8d5a3]' : 'border-transparent opacity-70',
                        ].join(' ')}
                      >
                        <img src={url} alt="" className="size-full object-contain bg-black" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            <div className="px-6 py-6 sm:px-8">
              <span className="inline-flex rounded-full bg-[var(--uk-green)]/10 px-2.5 py-0.5 text-[11px] font-bold text-[var(--uk-green)]">
                {t('duyurular')}
              </span>
              <h3
                id="duyuru-title"
                className="mt-3 font-brand text-2xl font-bold leading-snug text-[var(--uk-ink)]"
              >
                {active.baslik || active.metin}
              </h3>
              {active.duyuru_tarihi && (
                <p className="mt-2 text-sm font-semibold text-[var(--uk-muted)]">
                  {new Intl.DateTimeFormat('tr-TR', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  }).format(new Date(active.duyuru_tarihi))}
                </p>
              )}
              {active.baslik && (
                <p className="mt-3 text-[15px] leading-relaxed text-[var(--uk-muted)]">{active.metin}</p>
              )}
              <div className="mt-7 flex flex-wrap gap-3">
                {active.link_url && (
                  <a
                    href={active.link_url}
                    target={active.link_url.startsWith('http') ? '_blank' : undefined}
                    rel="noreferrer"
                    className="uk-btn-primary rounded-full"
                  >
                    {t('baglantiyaGit')}
                  </a>
                )}
                <button
                  type="button"
                  className="rounded-full border border-[var(--uk-green)]/25 px-4 py-2.5 text-sm font-semibold text-[var(--uk-green)]"
                  onClick={() => setActive(null)}
                >
                  {t('kapat')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

/*
 * فَاسْتَبِقُوا الْخَيْرَاتِ
 */
