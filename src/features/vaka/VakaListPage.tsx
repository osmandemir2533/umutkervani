import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { isSupabaseConfigured, supabase } from '../../lib/supabase'
import { UrgencyBadge, URGENCY_CARD, URGENCY_CHIP } from '../../shared/components/UrgencyBadge'
import { useToast } from '../../shared/toast/ToastContext'
import { asStringArray } from '../../shared/utils/array'
import { formatKayitNo } from '../../shared/utils/kayitNo'
import { kayitPath } from '../../shared/utils/kayitPath'
import { rowMatchesSearch } from '../../shared/utils/listSearch'
import { explainSupabaseError } from '../../shared/utils/supabaseError'
import type { VakaDurum } from '../../types/database'
import { VAKA_DURUM_OPTIONS } from '../basvuru/constants'
import { ACILIYET_OPTIONS } from '../tespit/constants'
import DetailedFilterPanel from './DetailedFilterPanel'
import { DURUM_CARD, DURUM_CHIP } from './durumStyles'
import { downloadYetimListPdf } from './printYetimListPdf'
import { downloadKiraProblemiListPdf } from './printKiraProblemiListPdf'
import { IHTIYAC_SKOR_SURUM, ihtiyacSeviyeLabel } from '../../shared/utils/ihtiyacSkoru'
import {
  applyDetailedFilterAndSort,
  countActiveDetailedFilters,
  emptyDetailedFilter,
  type DetailedFilterState,
  type DetailedSortKey,
  type TespitListExtra,
  type VakaListItem,
} from './vakaFilterTypes'

const PANEL_LIST_STATE_KEY = 'uk-panel-list-state-v1'

type PanelListState = {
  q: string
  durumFilter: string
  aciliyetFilter: string
  detailedMode: boolean
  detailedFilter: DetailedFilterState
  page: number
  scrollY: number
}

function filtersFingerprint(
  q: string,
  durumFilter: string,
  aciliyetFilter: string,
  detailedMode: boolean,
  detailedFilter: DetailedFilterState,
) {
  return `${q}\0${durumFilter}\0${aciliyetFilter}\0${detailedMode ? 1 : 0}\0${JSON.stringify(detailedFilter)}`
}

function loadPanelListState(): PanelListState | null {
  try {
    const raw = sessionStorage.getItem(PANEL_LIST_STATE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as PanelListState
    if (!parsed || typeof parsed !== 'object') return null
    return {
      q: typeof parsed.q === 'string' ? parsed.q : '',
      durumFilter: typeof parsed.durumFilter === 'string' ? parsed.durumFilter : 'all',
      aciliyetFilter: typeof parsed.aciliyetFilter === 'string' ? parsed.aciliyetFilter : 'all',
      detailedMode: Boolean(parsed.detailedMode),
      detailedFilter: {
        ...emptyDetailedFilter(),
        ...(parsed.detailedFilter ?? {}),
      },
      page: Number(parsed.page) > 0 ? Number(parsed.page) : 1,
      scrollY: Number(parsed.scrollY) >= 0 ? Number(parsed.scrollY) : 0,
    }
  } catch {
    return null
  }
}

/** Kart rengi: ret → ret; 2. form varsa aciliyet; yoksa durum (incelenecek mor vb.) */
function cardToneClass(row: VakaListItem): string {
  if (row.durum === 'ret') return DURUM_CARD.ret
  const aciliyet = rowAciliyet(row)
  if (aciliyet != null) return URGENCY_CARD[aciliyet] ?? URGENCY_CARD[0]
  return DURUM_CARD[row.durum] ?? DURUM_CARD.incelenecek
}

function truncateText(raw: string | null | undefined, max = 110): string {
  const s = (raw ?? '').trim()
  if (!s) return '—'
  if (s.length <= max) return s
  return `${s.slice(0, max).trimEnd()}…`
}

const PAGE_SIZE = 9
const DURUM_ORDER: VakaDurum[] = [
  'incelenecek',
  'ziyaret_edilecek',
  'ziyaret_edildi',
  'ret',
]

function durumTitle(value: VakaDurum) {
  return VAKA_DURUM_OPTIONS.find((o) => o.value === value)?.title ?? value
}

function rowAciliyet(row: VakaListItem): number | null {
  const t = row.tespit_formlari?.[0]
  return t?.aciliyet ?? null
}

/** Fazla maddeyi “…” ile kısalt */
function shortJoin(items: string[], max = 3): string {
  const cleaned = items.map((x) => x.trim()).filter(Boolean)
  if (!cleaned.length) return '—'
  if (cleaned.length <= max) return cleaned.join(', ')
  return `${cleaned.slice(0, max).join(', ')}…`
}

function tespitHighlights(t: TespitListExtra | undefined) {
  if (!t) return null
  const acil = [...(t.acil_ihtiyac ?? []), ...asStringArray(t.acil_ihtiyac_diger)]
  const mag = [
    ...(t.magduriyet ?? []),
    ...(t.magduriyet_diger?.trim() ? [`Diğer: ${t.magduriyet_diger.trim()}`] : []),
  ]
  const esya = [...(t.ev_esyalari ?? []), ...asStringArray(t.ev_esyalari_diger)]
  return {
    acil: shortJoin(acil),
    mag: shortJoin(mag),
    esya: shortJoin(esya),
    dusunceler: truncateText(t.dusunceler, 120),
  }
}

export default function VakaListPage() {
  const { notify } = useToast()
  const location = useLocation()
  const navigate = useNavigate()
  const searchRef = useRef<HTMLInputElement>(null)
  const savedList = useRef(loadPanelListState()).current
  const [rows, setRows] = useState<VakaListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<{ title: string; detail: string; setupHint: boolean } | null>(
    null,
  )
  const [q, setQ] = useState(() => savedList?.q ?? '')
  const [durumFilter, setDurumFilter] = useState(() => savedList?.durumFilter ?? 'all')
  const [aciliyetFilter, setAciliyetFilter] = useState(() => savedList?.aciliyetFilter ?? 'all')
  const [durumOpen, setDurumOpen] = useState(false)
  const [aciliyetOpen, setAciliyetOpen] = useState(false)
  const [detailedOpen, setDetailedOpen] = useState(false)
  const [detailedMode, setDetailedMode] = useState(() => savedList?.detailedMode ?? false)
  const [detailedFilter, setDetailedFilter] = useState<DetailedFilterState>(
    () => savedList?.detailedFilter ?? emptyDetailedFilter(),
  )
  const [yetimMaskPdf, setYetimMaskPdf] = useState(false)
  const [exportingYetimPdf, setExportingYetimPdf] = useState(false)
  const [kiraMaskPdf, setKiraMaskPdf] = useState(false)
  const [exportingKiraPdf, setExportingKiraPdf] = useState(false)
  const [page, setPage] = useState(() => savedList?.page ?? 1)
  const listTopRef = useRef<HTMLUListElement | null>(null)
  const shouldScrollOnPageChange = useRef(false)
  const restoreScrollY = useRef(savedList?.scrollY ?? 0)
  const didRestoreScroll = useRef(false)
  const prevFiltersKey = useRef(
    filtersFingerprint(
      savedList?.q ?? '',
      savedList?.durumFilter ?? 'all',
      savedList?.aciliyetFilter ?? 'all',
      savedList?.detailedMode ?? false,
      savedList?.detailedFilter ?? emptyDetailedFilter(),
    ),
  )

  function persistListState(nextScrollY = window.scrollY) {
    try {
      const payload: PanelListState = {
        q,
        durumFilter,
        aciliyetFilter,
        detailedMode,
        detailedFilter,
        page,
        scrollY: Math.max(0, Math.round(nextScrollY)),
      }
      sessionStorage.setItem(PANEL_LIST_STATE_KEY, JSON.stringify(payload))
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    persistListState()
  }, [q, durumFilter, aciliyetFilter, detailedMode, detailedFilter, page])

  useEffect(() => {
    const onScroll = () => {
      restoreScrollY.current = window.scrollY
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      try {
        const raw = sessionStorage.getItem(PANEL_LIST_STATE_KEY)
        if (!raw) return
        const parsed = JSON.parse(raw) as PanelListState
        parsed.scrollY = Math.max(0, Math.round(restoreScrollY.current))
        sessionStorage.setItem(PANEL_LIST_STATE_KEY, JSON.stringify(parsed))
      } catch {
        /* ignore */
      }
    }
  }, [])

  function goToPage(next: number) {
    if (next === page) return
    shouldScrollOnPageChange.current = true
    setPage(next)
  }

  useEffect(() => {
    if (!shouldScrollOnPageChange.current) return
    shouldScrollOnPageChange.current = false
    window.setTimeout(() => {
      const el = listTopRef.current
      if (el) {
        const y = el.getBoundingClientRect().top + window.scrollY - 96
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' })
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    }, 30)
  }, [page])

  useEffect(() => {
    if (loading || didRestoreScroll.current) return
    didRestoreScroll.current = true
    const y = restoreScrollY.current
    if (y <= 0) return
    requestAnimationFrame(() => {
      window.scrollTo({ top: y, left: 0, behavior: 'auto' })
    })
  }, [loading])

  function focusSearchInput() {
    const el = searchRef.current
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    window.setTimeout(() => el.focus({ preventScroll: true }), 280)
  }

  useEffect(() => {
    const onFocusSearch = () => focusSearchInput()
    window.addEventListener('uk:focus-search', onFocusSearch)
    return () => window.removeEventListener('uk:focus-search', onFocusSearch)
  }, [])

  useEffect(() => {
    const state = location.state as { focusSearch?: boolean } | null
    if (!state?.focusSearch) return
    focusSearchInput()
    navigate('.', { replace: true, state: {} })
  }, [location.state, navigate])

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)

      if (!isSupabaseConfigured) {
        setError({
          title: 'Supabase ayarları eksik',
          detail: '.env dosyasına Project URL ve anon key yazın, ardından sunucuyu yeniden başlatın.',
          setupHint: true,
        })
        setRows([])
        setLoading(false)
        return
      }

      const { data, error: err } = await supabase
        .from('vakalar')
        .select(
          'id, kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum, durum_notu, basvuru_ihtiyac_skoru, ihtiyac_skoru, ihtiyac_skoru_detay, created_at, updated_at, basvuru_formlari(id, dilekce, anne_baba_birlikte), tespit_formlari(id, kayit_no, adi_soyadi, telefon, mahalle, aciliyet, acil_ihtiyac, acil_ihtiyac_diger, magduriyet, magduriyet_diger, ev_esyalari, ev_esyalari_diger, ev_mulkiyet, ev_tipi, ev_durum, kira_tutari, kira_ev_problemi, tibbi_cihaz_gerekli, tibbi_mudahale_gerekli, dusunceler, created_at)',
        )
        .order('created_at', { ascending: false })
        .limit(1000)

      if (cancelled) return
      if (err) {
        const explained = explainSupabaseError(err.message)
        setError(explained)
        setRows([])
        notify(explained.title, 'error')
      } else {
        const list = (data as VakaListItem[]) ?? []
        setRows(list)

        // 2. formu dolu + skor yok veya eski algoritma sürümü → yeniden hesapla
        const needsRecompute = list
          .filter((r) => {
            if (!r.tespit_formlari?.[0]) return false
            if (r.ihtiyac_skoru == null) return true
            const detay = r.ihtiyac_skoru_detay as { surum?: number } | null
            return detay?.surum !== IHTIYAC_SKOR_SURUM
          })
          .map((r) => r.id)
        if (needsRecompute.length > 0 && !cancelled) {
          void (async () => {
            try {
              const { backfillMissingIhtiyacSkorlari } = await import(
                '../../shared/utils/persistIhtiyacSkoru'
              )
              await backfillMissingIhtiyacSkorlari(needsRecompute)
              if (cancelled) return
              const { data: refreshed } = await supabase
                .from('vakalar')
                .select(
                  'id, kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum, durum_notu, basvuru_ihtiyac_skoru, ihtiyac_skoru, ihtiyac_skoru_detay, created_at, updated_at, basvuru_formlari(id, dilekce, anne_baba_birlikte), tespit_formlari(id, kayit_no, adi_soyadi, telefon, mahalle, aciliyet, acil_ihtiyac, acil_ihtiyac_diger, magduriyet, magduriyet_diger, ev_esyalari, ev_esyalari_diger, ev_mulkiyet, ev_tipi, ev_durum, kira_tutari, kira_ev_problemi, tibbi_cihaz_gerekli, tibbi_mudahale_gerekli, dusunceler, created_at)',
                )
                .order('created_at', { ascending: false })
                .limit(1000)
              if (!cancelled && refreshed) setRows(refreshed as VakaListItem[])
            } catch {
              /* backfill sessizce geç */
            }
          })()
        }
      }
      setLoading(false)
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [notify])

  const activeDetailedCount = useMemo(
    () => countActiveDetailedFilters(detailedFilter),
    [detailedFilter],
  )

  const detailedMatches = useMemo(
    () => applyDetailedFilterAndSort(rows, detailedFilter),
    [rows, detailedFilter],
  )

  const filtered = useMemo(() => {
    if (detailedMode) {
      return detailedMatches
    }
    const list = rows.filter((row) => {
      if (durumFilter !== 'all' && row.durum !== durumFilter) return false
      if (aciliyetFilter !== 'all') {
        const a = rowAciliyet(row)
        if (a == null || String(a) !== aciliyetFilter) return false
      }
      return rowMatchesSearch(q, row)
    })
    return list.sort((a, b) => {
      const ai = DURUM_ORDER.indexOf(a.durum)
      const bi = DURUM_ORDER.indexOf(b.durum)
      if (ai !== bi) return ai - bi
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    })
  }, [rows, q, durumFilter, aciliyetFilter, detailedMode, detailedMatches])

  const quickFilterActive =
    q.trim().length > 0 || durumFilter !== 'all' || aciliyetFilter !== 'all'

  // Yalnızca Mağduriyet türünden sadece "Yetim" seçiliyse Yetim Listesi PDF çubuğu açılır
  const isYetimFiltered =
    detailedMode &&
    activeDetailedCount === 1 &&
    detailedFilter.magduriyet.length === 1 &&
    detailedFilter.magduriyet[0] === 'Yetim' &&
    filtered.length > 0

  // Yalnızca Özel Durumlar → "Kira fiyatı ve ev ile ilgili problemi olanlar" seçiliyse PDF çubuğu açılır
  const isKiraProblemiFiltered =
    detailedMode &&
    activeDetailedCount === 1 &&
    detailedFilter.kiraEvProblemi &&
    filtered.length > 0

  async function handleDownloadYetimPdf() {
    if (!filtered.length) return
    setExportingYetimPdf(true)
    try {
      await downloadYetimListPdf(filtered, yetimMaskPdf)
      notify('Yetim listesi PDF olarak indirildi.', 'success')
    } catch {
      notify('PDF oluşturulurken bir hata oluştu.', 'error')
    } finally {
      setExportingYetimPdf(false)
    }
  }

  async function handleDownloadKiraPdf() {
    if (!filtered.length) return
    setExportingKiraPdf(true)
    try {
      await downloadKiraProblemiListPdf(filtered, kiraMaskPdf)
      notify('Kira ve ev problemi listesi PDF olarak indirildi.', 'success')
    } catch {
      notify('PDF oluşturulurken bir hata oluştu.', 'error')
    } finally {
      setExportingKiraPdf(false)
    }
  }

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))

  useEffect(() => {
    const key = filtersFingerprint(q, durumFilter, aciliyetFilter, detailedMode, detailedFilter)
    if (prevFiltersKey.current === key) return
    prevFiltersKey.current = key
    setPage(1)
    restoreScrollY.current = 0
  }, [q, durumFilter, aciliyetFilter, detailedMode, detailedFilter])

  useEffect(() => {
    // Veri yüklenmeden totalPages=1 olur; o sırada sayfayı 1'e düşürme (geri dönüşte sayfa kaybı)
    if (loading) return
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages, loading])

  const pageRows = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE
    return filtered.slice(start, start + PAGE_SIZE)
  }, [filtered, page])

  const pageButtons = useMemo(() => {
    const maxButtons = 5
    if (totalPages <= maxButtons) {
      return Array.from({ length: totalPages }, (_, i) => i + 1)
    }
    const start = Math.max(1, Math.min(page - 2, totalPages - maxButtons + 1))
    return Array.from({ length: maxButtons }, (_, i) => start + i)
  }, [page, totalPages])

  return (
    <div className="space-y-5">
      <div className="uk-fade-up">
        <h2 className="font-brand text-2xl font-bold text-[var(--uk-ink)] sm:text-3xl">Kayıtlar</h2>
        <div className="uk-ornament mt-3 w-28" />
      </div>

      <div className="uk-fade-up-delay space-y-3">
        {/* 1. KUTU: Genel Arama + 1. Form Durum + Aciliyet Filtresi (detaylı filtre aktifse gizlenir) */}
        {!detailedMode && (
          <div
            id="uk-search"
            className="uk-card divide-y divide-[var(--uk-input-border)]/70 overflow-hidden p-0"
          >
            <div className="p-3 sm:p-3.5">
              <input
                ref={searchRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Genel arama: İsim, telefon, TC veya kayıt no ara…"
                className="uk-input !h-11 !min-h-0 text-sm sm:text-base"
                enterKeyHint="search"
                autoComplete="off"
                inputMode="search"
              />
            </div>

            {/* 1. Form Durum (açılır/kapanır) */}
            <div>
              <button
                type="button"
                onClick={() => setDurumOpen((v) => !v)}
                aria-expanded={durumOpen}
                className="flex w-full cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-left transition hover:bg-[var(--uk-sand)]/50"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--uk-green)]">
                    1. Form Durum
                  </span>
                  {durumFilter !== 'all' && (
                    <span className="rounded-full bg-[var(--uk-green)]/14 px-2 py-0.5 text-[11px] font-bold text-[var(--uk-green)]">
                      {durumTitle(durumFilter as VakaDurum)}
                    </span>
                  )}
                </div>
                <span
                  className={[
                    'inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-[var(--uk-input-border)] text-xs font-bold text-[var(--uk-muted)] transition-transform duration-200',
                    durumOpen ? 'rotate-180 border-[var(--uk-green)]/40 text-[var(--uk-green)]' : '',
                  ].join(' ')}
                  aria-hidden
                >
                  ▾
                </span>
              </button>
              {durumOpen && (
                <div className="grid grid-cols-2 gap-1.5 px-3.5 pb-3 pt-1 sm:flex sm:flex-wrap">
                  <button
                    type="button"
                    onClick={() => setDurumFilter('all')}
                    className={[
                      'uk-press inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition',
                      durumFilter === 'all'
                        ? 'border-[var(--uk-green)] bg-[var(--uk-green)] text-white shadow-sm'
                        : 'border-[var(--uk-input-border)] bg-[var(--uk-surface)] text-[var(--uk-ink)] hover:border-[var(--uk-green)]/50',
                    ].join(' ')}
                  >
                    <span>Tümü</span>
                    <span className="text-[10px] opacity-75">({rows.length})</span>
                  </button>
                  {VAKA_DURUM_OPTIONS.map((o) => {
                    const active = durumFilter === o.value
                    const count = rows.filter((r) => r.durum === o.value).length
                    return (
                      <button
                        key={o.value}
                        type="button"
                        onClick={() => setDurumFilter(o.value)}
                        className={[
                          'uk-press inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition',
                          active
                            ? `${DURUM_CHIP[o.value]} ring-2 ring-[color-mix(in_srgb,currentColor_35%,transparent)]`
                            : 'border-[var(--uk-input-border)] bg-[var(--uk-surface)] text-[var(--uk-ink)] hover:border-[var(--uk-green)]/50',
                        ].join(' ')}
                      >
                        <span>{o.title}</span>
                        <span className="text-[10px] opacity-75">({count})</span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Aciliyet Filtresi (açılır/kapanır) */}
            <div>
              <button
                type="button"
                onClick={() => setAciliyetOpen((v) => !v)}
                aria-expanded={aciliyetOpen}
                className="flex w-full cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-left transition hover:bg-[var(--uk-sand)]/50"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--uk-green)]">
                    Aciliyet Filtresi
                  </span>
                  {aciliyetFilter !== 'all' && (
                    <span className="rounded-full bg-[var(--uk-green)]/14 px-2 py-0.5 text-[11px] font-bold text-[var(--uk-green)]">
                      {ACILIYET_OPTIONS.find((o) => String(o.value) === aciliyetFilter)?.title ??
                        aciliyetFilter}
                    </span>
                  )}
                </div>
                <span
                  className={[
                    'inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-[var(--uk-input-border)] text-xs font-bold text-[var(--uk-muted)] transition-transform duration-200',
                    aciliyetOpen
                      ? 'rotate-180 border-[var(--uk-green)]/40 text-[var(--uk-green)]'
                      : '',
                  ].join(' ')}
                  aria-hidden
                >
                  ▾
                </span>
              </button>
              {aciliyetOpen && (
                <div className="grid grid-cols-2 gap-1.5 px-3.5 pb-3 pt-1 sm:flex sm:flex-wrap">
                  <button
                    type="button"
                    onClick={() => setAciliyetFilter('all')}
                    className={[
                      'uk-press inline-flex cursor-pointer items-center justify-center rounded-xl border px-3 py-1.5 text-xs font-bold transition',
                      aciliyetFilter === 'all'
                        ? 'border-[var(--uk-green)] bg-[var(--uk-green)] text-white shadow-sm'
                        : 'border-[var(--uk-input-border)] bg-[var(--uk-surface)] text-[var(--uk-ink)] hover:border-[var(--uk-green)]/50',
                    ].join(' ')}
                  >
                    Tümü
                  </button>
                  {ACILIYET_OPTIONS.map((o) => {
                    const active = aciliyetFilter === String(o.value)
                    return (
                      <button
                        key={o.value}
                        type="button"
                        onClick={() => setAciliyetFilter(String(o.value))}
                        title={`${o.title} (${o.period})`}
                        className={[
                          'uk-press inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition',
                          URGENCY_CHIP[o.value],
                          active
                            ? 'ring-2 ring-[color-mix(in_srgb,currentColor_40%,transparent)]'
                            : 'opacity-90 hover:opacity-100',
                        ].join(' ')}
                      >
                        <span className="truncate">{o.title}</span>
                        <span className="hidden text-[10px] opacity-75 xl:inline">· {o.period}</span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 2. KUTU: Detaylı Filtrele & Sırala (1. kutudan arama/seçim yapılınca gizlenir) */}
        {!quickFilterActive && (
          <div className="uk-card space-y-2.5 p-3">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                <button
                  type="button"
                  onClick={() => setDetailedOpen(true)}
                  className={[
                    'inline-flex h-11 min-h-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-4 text-xs font-bold transition sm:text-sm',
                    detailedMode
                      ? 'bg-[var(--uk-green)] text-white shadow-sm hover:brightness-110'
                      : 'border border-[var(--uk-green)]/35 bg-[var(--uk-surface)] text-[var(--uk-green)] hover:bg-[var(--uk-green)]/10',
                  ].join(' ')}
                >
                  <span>⚙ Filtrele</span>
                  {activeDetailedCount > 0 && (
                    <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-white/25 px-1.5 py-0.5 text-[11px] font-extrabold">
                      {activeDetailedCount}
                    </span>
                  )}
                </button>

                <select
                  aria-label="Sırala"
                  value={detailedFilter.sortBy}
                  onChange={(e) => {
                    const nextSort = e.target.value as DetailedSortKey
                    setDetailedFilter((prev) => ({ ...prev, sortBy: nextSort }))
                    setDetailedMode(true)
                  }}
                  className="uk-input !h-11 !min-h-0 !w-full cursor-pointer !py-1.5 text-xs font-bold sm:!w-56 sm:text-sm"
                >
                  <option value="ihtiyac_desc">⇅ İhtiyaç puanı (yüksek → düşük)</option>
                  <option value="ihtiyac_asc">⇅ İhtiyaç puanı (düşük → yüksek)</option>
                  <option value="aciliyet_asc">⇅ Aciliyet (1 → 7)</option>
                  <option value="aciliyet_desc">⇅ Aciliyet (7 → 1)</option>
                  <option value="newest">⇅ Yeni kayıt</option>
                  <option value="oldest">⇅ Eski kayıt</option>
                  {detailedFilter.evMulkiyet === 'Kira' && (
                    <>
                      <option value="kira_desc">⇅ Kira (yüksek → düşük)</option>
                      <option value="kira_asc">⇅ Kira (düşük → yüksek)</option>
                    </>
                  )}
                </select>
              </div>
            </div>

            {detailedMode && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--uk-input-border)]/50 pt-2">
                <p className="text-xs font-medium text-[var(--uk-muted)]">
                  Detaylı filtre ·{' '}
                  <strong className="text-[var(--uk-green)]">{filtered.length}</strong> kayıt
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setDetailedFilter(emptyDetailedFilter())
                    setDetailedMode(false)
                  }}
                  className="inline-flex h-7 min-h-0 cursor-pointer items-center gap-1 rounded-full border border-[var(--uk-danger)]/35 bg-[var(--uk-danger)]/10 px-2.5 text-[11px] font-bold text-[var(--uk-danger)] transition hover:bg-[var(--uk-danger)] hover:text-white"
                >
                  <span aria-hidden>✕</span>
                  <span>Filtreleri temizle</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Sağdan / Alttan açılan Detaylı Filtre Çekmecesi */}
        <DetailedFilterPanel
          open={detailedOpen}
          onClose={() => setDetailedOpen(false)}
          value={detailedFilter}
          onChange={(next) => {
            setDetailedFilter(next)
            setDetailedMode(countActiveDetailedFilters(next) > 0)
          }}
          onReset={() => {
            setDetailedFilter(emptyDetailedFilter())
            setDetailedMode(false)
          }}
          onApply={() => {
            setDetailedMode(activeDetailedCount > 0 || detailedMode)
            setDetailedOpen(false)
            window.setTimeout(() => {
              const el = listTopRef.current
              if (el) {
                const y = el.getBoundingClientRect().top + window.scrollY - 96
                window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' })
              }
            }, 40)
          }}
          matchCount={detailedMatches.length}
        />

        {/* Yetim Listesi PDF İndirme Çubuğu (sadece Mağduriyet → Yetim seçiliyse) */}
        {isYetimFiltered && (
          <div className="flex flex-col gap-3 rounded-2xl border border-[color-mix(in_srgb,var(--uk-gold)_45%,transparent)] bg-[color-mix(in_srgb,var(--uk-gold)_12%,var(--uk-surface))] p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-[var(--uk-ink)]">
                Yetim Listesi ({filtered.length} kayıt)
              </p>
              <p className="text-xs text-[var(--uk-muted)]">
                Bağışçılarla paylaşmak için listeyi açık veya kişisel bilgileri gizli olarak PDF
                indirebilirsiniz.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--uk-input-border)] bg-[var(--uk-surface)] px-3 py-2 text-xs font-semibold text-[var(--uk-ink)]">
                <input
                  type="checkbox"
                  checked={yetimMaskPdf}
                  onChange={(e) => setYetimMaskPdf(e.target.checked)}
                  className="size-4 accent-[var(--uk-green)]"
                />
                <span>Kişisel bilgileri gizle</span>
              </label>
              <button
                type="button"
                disabled={exportingYetimPdf}
                onClick={() => void handleDownloadYetimPdf()}
                className="uk-btn-primary h-10 min-h-0 px-4 text-xs font-bold"
              >
                {exportingYetimPdf ? 'PDF hazırlanıyor…' : 'PDF İndir'}
              </button>
            </div>
          </div>
        )}

        {/* Kira & Ev Problemi Listesi PDF İndirme Çubuğu (sadece bu tik seçiliyse) */}
        {isKiraProblemiFiltered && (
          <div className="flex flex-col gap-3 rounded-2xl border border-[color-mix(in_srgb,var(--uk-gold)_45%,transparent)] bg-[color-mix(in_srgb,var(--uk-gold)_12%,var(--uk-surface))] p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-[var(--uk-ink)]">
                Kira ve Ev Problemi Listesi ({filtered.length} kayıt)
              </p>
              <p className="text-xs text-[var(--uk-muted)]">
                Kayıt no, ad soyad, telefon ve kira fiyatı bilgilerini açık veya kişisel bilgileri
                gizli olarak PDF indirebilirsiniz.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--uk-input-border)] bg-[var(--uk-surface)] px-3 py-2 text-xs font-semibold text-[var(--uk-ink)]">
                <input
                  type="checkbox"
                  checked={kiraMaskPdf}
                  onChange={(e) => setKiraMaskPdf(e.target.checked)}
                  className="size-4 accent-[var(--uk-green)]"
                />
                <span>Kişisel bilgileri gizle</span>
              </label>
              <button
                type="button"
                disabled={exportingKiraPdf}
                onClick={() => void handleDownloadKiraPdf()}
                className="uk-btn-primary h-10 min-h-0 px-4 text-xs font-bold"
              >
                {exportingKiraPdf ? 'PDF hazırlanıyor…' : 'PDF İndir'}
              </button>
            </div>
          </div>
        )}
      </div>

      {loading && (
        <p className="py-8 text-center text-sm text-[var(--uk-muted)]">Kayıtlar yükleniyor…</p>
      )}

      {error && (
        <div className="uk-card border-[color-mix(in_srgb,var(--uk-danger)_25%,transparent)] px-4 py-4 text-sm">
          <p className="font-semibold text-[var(--uk-danger)]">{error.title}</p>
          <p className="mt-1.5 text-[var(--uk-ink)] opacity-90">{error.detail}</p>
          {error.setupHint && (
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-[var(--uk-muted)]">
              <li>
                Supabase SQL Editor’de <code className="font-mono">SETUP.sql</code> çalıştırın
              </li>
              <li>.env içine URL + anon key yazın</li>
              <li>Authentication → Users’tan kullanıcı ekleyin</li>
              <li>Sayfayı yenileyin</li>
            </ol>
          )}
          <button
            type="button"
            className="mt-4 rounded-xl border border-[var(--uk-input-border)] bg-[var(--uk-surface)] px-3 py-2 text-xs font-bold text-[var(--uk-ink)]"
            onClick={() => window.location.reload()}
          >
            Yenile
          </button>
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="uk-card border-dashed px-6 py-10 text-center">
          <p className="text-sm font-semibold text-[var(--uk-muted)]">Kayıt bulunamadı.</p>
        </div>
      )}

      <ul
        ref={listTopRef}
        className="grid scroll-mt-24 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
      >
        {pageRows.map((row, index) => {
          const basvuru = row.basvuru_formlari?.[0]
          const hasBasvuru = Boolean(basvuru)
          const tespit = row.tespit_formlari?.[0]
          const hasTespit = Boolean(tespit)
          const aciliyet = rowAciliyet(row)
          const highlights = hasTespit ? tespitHighlights(tespit) : null
          const dilekcePreview = truncateText(basvuru?.dilekce)
          const hasDilekce = Boolean(basvuru?.dilekce?.trim())
          return (
            <li
              key={row.id}
              className="uk-fade-up h-full"
              style={{ animationDelay: `${Math.min(index, 8) * 30}ms` }}
            >
              <Link
                to={kayitPath(row.kayit_no)}
                className={[
                  'uk-urgency-card relative flex h-full flex-col overflow-hidden border-2 p-4 outline-none transition hover:brightness-[0.98]',
                  cardToneClass(row),
                ].join(' ')}
              >
                {!hasTespit && (
                  <span
                    className="pointer-events-none absolute right-0 top-0 z-[1] h-0 w-0 border-l-[2.75rem] border-t-[2.75rem] border-l-transparent border-t-[#c45c4a] drop-shadow-sm"
                    title="2. form / ev ziyareti yok"
                    aria-label="2. form henüz yok"
                  />
                )}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-brand truncate text-lg font-bold leading-tight">
                      {row.adi_soyadi?.trim() || 'İsimsiz kayıt'}
                    </p>
                    {row.telefon?.trim() && (
                      <p className="mt-0.5 truncate text-xs opacity-90">Tel: {row.telefon}</p>
                    )}
                    <p className="mt-1 truncate text-xs opacity-80">
                      <span className="font-semibold">Kayıt no:</span> {formatKayitNo(row.kayit_no)}
                    </p>
                    {row.mahalle?.trim() && (
                      <p className="mt-0.5 truncate text-xs opacity-80">{row.mahalle}</p>
                    )}
                  </div>
                  <div className={['flex shrink-0 flex-col items-end gap-1', !hasTespit ? 'pr-5' : ''].join(' ')}>
                    <span
                      className={[
                        'rounded-xl border px-2 py-1 text-[10px] font-bold',
                        DURUM_CHIP[row.durum],
                      ].join(' ')}
                    >
                      {durumTitle(row.durum)}
                    </span>
                    {aciliyet != null && <UrgencyBadge value={aciliyet} />}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-semibold">
                  <span
                    className={
                      hasBasvuru
                        ? 'rounded-lg bg-[color-mix(in_srgb,var(--uk-green)_15%,transparent)] px-2 py-1 text-[var(--uk-green)]'
                        : 'rounded-lg bg-[color-mix(in_srgb,var(--uk-muted)_12%,transparent)] px-2 py-1 text-[var(--uk-muted)]'
                    }
                  >
                    1. form {hasBasvuru ? '✓' : '—'}
                  </span>
                  <span
                    className={
                      hasTespit
                        ? 'rounded-lg bg-[color-mix(in_srgb,var(--uk-green)_15%,transparent)] px-2 py-1 text-[var(--uk-green)]'
                        : 'rounded-lg bg-[color-mix(in_srgb,var(--uk-muted)_12%,transparent)] px-2 py-1 text-[var(--uk-muted)]'
                    }
                  >
                    2. form {hasTespit ? '✓' : '—'}
                  </span>
                </div>

                {highlights ? (
                  <div className="mt-3 space-y-2 border-t border-[color-mix(in_srgb,currentColor_12%,transparent)] pt-2 text-[11px] leading-snug">
                    {typeof row.ihtiyac_skoru === 'number' ? (
                      <div className="flex items-center gap-3 rounded-lg border border-[color-mix(in_srgb,#1a3d32_35%,transparent)] bg-[color-mix(in_srgb,#1a3d32_8%,var(--uk-surface))] px-2.5 py-2">
                        <div
                          className="flex size-12 shrink-0 flex-col items-center justify-center rounded-md bg-[#16352c] text-[#f4faf7]"
                          aria-hidden
                        >
                          <span className="text-base font-extrabold leading-none tabular-nums">
                            {row.ihtiyac_skoru}
                          </span>
                          <span className="mt-0.5 text-[9px] font-semibold leading-none text-[#c5ddd2]">
                            /100
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--uk-muted)]">
                            Aile Mağduriyet / Acil İhtiyaç Puanı
                          </p>
                          <p className="mt-0.5 text-xs font-semibold text-[var(--uk-ink)]">
                            {ihtiyacSeviyeLabel(row.ihtiyac_skoru)}
                          </p>
                        </div>
                      </div>
                    ) : null}
                    {hasDilekce ? (
                      <div className="rounded-lg border border-[color-mix(in_srgb,var(--uk-green)_40%,transparent)] border-l-4 border-l-[var(--uk-green)] bg-[color-mix(in_srgb,var(--uk-green)_8%,var(--uk-surface))] px-2.5 py-2">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--uk-green)]">
                          Dilekçe (1. form)
                        </p>
                        <p className="mt-0.5 line-clamp-3 text-[var(--uk-ink)]">{dilekcePreview}</p>
                      </div>
                    ) : null}
                    <div className="rounded-lg border border-[color-mix(in_srgb,var(--uk-gold)_45%,transparent)] border-l-4 border-l-[var(--uk-gold)] bg-[color-mix(in_srgb,var(--uk-gold)_12%,var(--uk-surface))] px-2.5 py-2">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--uk-gold-text)]">
                        Düşünceler (2. form)
                      </p>
                      <p className="mt-0.5 line-clamp-3 text-[var(--uk-ink)]">{highlights.dusunceler}</p>
                    </div>
                    <p className="opacity-90">
                      <span className="font-semibold">Acil ihtiyaç:</span> {highlights.acil}
                    </p>
                    <p className="opacity-90">
                      <span className="font-semibold">Mağduriyet:</span> {highlights.mag}
                    </p>
                    <p className="opacity-90">
                      <span className="font-semibold">Eksik eşya:</span> {highlights.esya}
                    </p>
                  </div>
                ) : (
                  <div className="mt-3 border-t border-[color-mix(in_srgb,currentColor_12%,transparent)] pt-2">
                    <div className="rounded-lg border border-[color-mix(in_srgb,var(--uk-green)_40%,transparent)] border-l-4 border-l-[var(--uk-green)] bg-[color-mix(in_srgb,var(--uk-green)_8%,var(--uk-surface))] px-2.5 py-2 text-[11px] leading-snug">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--uk-green)]">
                        Dilekçe (1. form)
                      </p>
                      <p className="mt-0.5 line-clamp-3 text-[var(--uk-ink)]">{dilekcePreview}</p>
                    </div>
                  </div>
                )}
              </Link>
            </li>
          )
        })}
      </ul>

      {!loading && filtered.length > 0 && (
        <div className="flex flex-col items-center gap-3 pb-2">
          <p className="text-xs text-[var(--uk-muted)]">
            {filtered.length} kayıt · Sayfa {page}/{totalPages}
          </p>

          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => goToPage(Math.max(1, page - 1))}
                className="rounded-xl border border-[var(--uk-input-border)] bg-[var(--uk-surface)] px-3 py-2 text-sm font-semibold text-[var(--uk-ink)] disabled:opacity-40"
              >
                ‹
              </button>
              {pageButtons.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => goToPage(n)}
                  className={[
                    'min-w-10 rounded-xl px-3 py-2 text-sm font-bold transition',
                    n === page
                      ? 'bg-[var(--uk-green)] text-white'
                      : 'border border-[var(--uk-input-border)] bg-[var(--uk-surface)] text-[var(--uk-ink)]',
                  ].join(' ')}
                >
                  {n}
                </button>
              ))}
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => goToPage(Math.min(totalPages, page + 1))}
                className="rounded-xl border border-[var(--uk-input-border)] bg-[var(--uk-surface)] px-3 py-2 text-sm font-semibold text-[var(--uk-ink)] disabled:opacity-40"
              >
                ›
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/*
 * وَيُؤْثِرُونَ عَلَىٰ أَنفُسِهِمْ وَلَوْ كَانَ بِهِمْ خَصَاصَةٌ
 * "Kendileri ihtiyaç içinde olsalar bile onları kendilerine tercih ederler." (Haşr 59/9)
 */
