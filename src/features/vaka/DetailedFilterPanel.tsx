import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  ACIL_IHTIYAC_OPTIONS,
  EV_DURUM_OPTIONS,
  EV_ESYALARI_OPTIONS,
  EV_MULKIYET_OPTIONS,
  EV_TIP_OPTIONS,
  MAGDURIYET_OPTIONS,
} from '../tespit/constants'
import {
  countActiveDetailedFilters,
  type DetailedFilterState,
} from './vakaFilterTypes'

interface DetailedFilterPanelProps {
  open: boolean
  onClose: () => void
  value: DetailedFilterState
  onChange: (next: DetailedFilterState) => void
  onReset: () => void
  onApply: () => void
  matchCount: number
}

type SectionKey = 'kisi' | 'magduriyet' | 'acil' | 'esya' | 'ev' | 'ozel'

function toggleInList(list: string[], item: string): string[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item]
}

function AccordionRow({
  title,
  subtitle,
  badge,
  open,
  onToggle,
  children,
}: {
  title: string
  subtitle: string
  badge?: string | null
  open: boolean
  onToggle: () => void
  children: ReactNode
}) {
  return (
    <div className="border-b border-[var(--uk-input-border)]/70 last:border-b-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-[var(--uk-sand)]/55"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-[var(--uk-ink)]">{title}</span>
            {badge && (
              <span className="max-w-[200px] truncate rounded-full bg-[var(--uk-green)]/14 px-2.5 py-0.5 text-[11px] font-bold text-[var(--uk-green)]">
                {badge}
              </span>
            )}
          </div>
          {!open && (
            <p className="mt-0.5 truncate text-xs text-[var(--uk-muted)]">{subtitle}</p>
          )}
        </div>
        <span
          className={[
            'inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-[var(--uk-input-border)] bg-[var(--uk-surface)] text-xs font-bold text-[var(--uk-muted)] transition-transform duration-200',
            open ? 'rotate-180 border-[var(--uk-green)]/40 text-[var(--uk-green)]' : '',
          ].join(' ')}
          aria-hidden
        >
          ▾
        </span>
      </button>

      {open && (
        <div className="bg-[var(--uk-sand)]/35 px-4 pb-4 pt-3">{children}</div>
      )}
    </div>
  )
}

export default function DetailedFilterPanel({
  open,
  onClose,
  value,
  onChange,
  onReset,
  onApply,
  matchCount,
}: DetailedFilterPanelProps) {
  const [openKey, setOpenKey] = useState<SectionKey | null>('magduriyet')
  const activeCount = countActiveDetailedFilters(value)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!open) return null

  function patch(partial: Partial<DetailedFilterState>) {
    onChange({ ...value, ...partial })
  }

  function toggleSection(key: SectionKey) {
    setOpenKey((prev) => (prev === key ? null : key))
  }

  const kisiSummary = [
    value.kayitNo.trim() && `No: ${value.kayitNo.trim()}`,
    value.adSoyad.trim(),
    value.telefon.trim(),
    value.mahalle.trim(),
  ]
    .filter(Boolean)
    .join(' · ')

  const magSummary = value.magduriyet.length > 0 ? value.magduriyet.join(', ') : null
  const acilSummary = value.acilIhtiyac.length > 0 ? value.acilIhtiyac.join(', ') : null
  const esyaSummary = [
    ...value.evEsyalari,
    value.evEsyalariDigerAra.trim() ? `“${value.evEsyalariDigerAra.trim()}”` : '',
  ]
    .filter(Boolean)
    .join(', ')

  const evSummary = [
    value.evMulkiyet,
    value.evTipi,
    ...value.evDurum,
    value.kiraMin.trim() || value.kiraMax.trim()
      ? `Kira: ${value.kiraMin || '0'}–${value.kiraMax || '∞'} ₺`
      : '',
  ]
    .filter(Boolean)
    .join(' · ')

  const ozelCount =
    Number(value.kiraEvProblemi) +
    Number(value.tibbiCihaz) +
    Number(value.tibbiMudahale) +
    Number(value.anneBabaBirlikte)
  const ozelSummary = ozelCount > 0 ? `${ozelCount} seçili` : null

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/45 backdrop-blur-sm sm:items-stretch sm:justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Detaylı Filtrele"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="flex max-h-[86dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-[var(--uk-green)]/20 bg-[var(--uk-surface)] shadow-2xl sm:h-[100dvh] sm:max-h-none sm:max-w-md sm:rounded-l-3xl sm:rounded-tr-none sm:border-l sm:border-t-0">
        {/* Mobilde tutma çizgisi */}
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden>
          <span className="h-1 w-10 rounded-full bg-[var(--uk-input-border)]" />
        </div>

        {/* Drawer üst başlık */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--uk-input-border)] bg-gradient-to-r from-[var(--uk-green)]/12 via-[var(--uk-green)]/5 to-transparent px-5 py-3.5 sm:py-4">
          <h3 className="font-brand text-lg font-bold text-[var(--uk-green)]">
            Detaylı Filtrele
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex size-9 min-h-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--uk-input-border)] bg-[var(--uk-surface)] text-sm font-bold text-[var(--uk-ink)] transition hover:border-[var(--uk-green)]/40 hover:bg-[var(--uk-sand)]"
            aria-label="Kapat"
          >
            ✕
          </button>
        </div>

        {/* Kaydırılabilir akordeon içeriği */}
        <div className="flex-1 overflow-y-auto">
          {/* 1. Kişi & Konum */}
          <AccordionRow
            title="Kişi & Konum"
            subtitle="Kayıt no, ad soyad, telefon, mahalle"
            badge={kisiSummary || null}
            open={openKey === 'kisi'}
            onToggle={() => toggleSection('kisi')}
          >
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[var(--uk-muted)]">Kayıt No</span>
                <input
                  value={value.kayitNo}
                  onChange={(e) => patch({ kayitNo: e.target.value })}
                  placeholder="Örn: 20261201-100001"
                  className="uk-input !h-10 !min-h-0 text-sm"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[var(--uk-muted)]">Ad Soyad</span>
                <input
                  value={value.adSoyad}
                  onChange={(e) => patch({ adSoyad: e.target.value })}
                  placeholder="İsim veya soyisim…"
                  className="uk-input !h-10 !min-h-0 text-sm"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[var(--uk-muted)]">Telefon No</span>
                <input
                  value={value.telefon}
                  onChange={(e) => patch({ telefon: e.target.value })}
                  placeholder="5XX…"
                  inputMode="numeric"
                  className="uk-input !h-10 !min-h-0 text-sm"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[var(--uk-muted)]">Mahalle</span>
                <input
                  value={value.mahalle}
                  onChange={(e) => patch({ mahalle: e.target.value })}
                  placeholder="Mahalle adı…"
                  className="uk-input !h-10 !min-h-0 text-sm"
                />
              </label>
            </div>
          </AccordionRow>

          {/* 2. Mağduriyet Türü */}
          <AccordionRow
            title="Mağduriyet Türü"
            subtitle="Yetim, Dul, Engelli, Öğrenci, Afetzede…"
            badge={magSummary}
            open={openKey === 'magduriyet'}
            onToggle={() => toggleSection('magduriyet')}
          >
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {MAGDURIYET_OPTIONS.map((opt) => {
                  const active = value.magduriyet.includes(opt)
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => patch({ magduriyet: toggleInList(value.magduriyet, opt) })}
                      className={[
                        'cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold transition',
                        active
                          ? 'border-[var(--uk-green)] bg-[var(--uk-green)] text-white shadow-sm'
                          : 'border-[var(--uk-input-border)] bg-[var(--uk-surface)] text-[var(--uk-ink)] hover:border-[var(--uk-green)]',
                      ].join(' ')}
                    >
                      {opt}
                    </button>
                  )
                })}
              </div>
              {value.magduriyet.includes('Yetim') && (
                <p className="text-xs font-semibold text-[var(--uk-green)]">
                  ✓ Yetim seçili · Sonuçlarda PDF liste indirme açılır.
                </p>
              )}
            </div>
          </AccordionRow>

          {/* 3. Acil İhtiyaç */}
          <AccordionRow
            title="Acil İhtiyaç"
            subtitle="Nakit, Gıda, Giyim, Eğitim, Ev eşyası, Sağlık…"
            badge={acilSummary}
            open={openKey === 'acil'}
            onToggle={() => toggleSection('acil')}
          >
            <div className="flex flex-wrap gap-1.5">
              {ACIL_IHTIYAC_OPTIONS.map((opt) => {
                const active = value.acilIhtiyac.includes(opt)
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => patch({ acilIhtiyac: toggleInList(value.acilIhtiyac, opt) })}
                    className={[
                      'cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold transition',
                      active
                        ? 'border-[var(--uk-green)] bg-[var(--uk-green)] text-white shadow-sm'
                        : 'border-[var(--uk-input-border)] bg-[var(--uk-surface)] text-[var(--uk-ink)] hover:border-[var(--uk-green)]',
                    ].join(' ')}
                  >
                    {opt}
                  </button>
                )
              })}
            </div>
          </AccordionRow>

          {/* 4. Evdeki Eksik Eşyalar */}
          <AccordionRow
            title="Evdeki Eksik Eşyalar"
            subtitle="Buzdolabı, çamaşır makinası, fırın, diğer…"
            badge={esyaSummary || null}
            open={openKey === 'esya'}
            onToggle={() => toggleSection('esya')}
          >
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {EV_ESYALARI_OPTIONS.filter((o) => o !== 'Yok').map((opt) => {
                  const active = value.evEsyalari.includes(opt)
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        const nextList = toggleInList(value.evEsyalari, opt)
                        if (opt === 'Diğer' && !nextList.includes('Diğer')) {
                          patch({ evEsyalari: nextList, evEsyalariDigerAra: '' })
                        } else {
                          patch({ evEsyalari: nextList })
                        }
                      }}
                      className={[
                        'cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold transition',
                        active
                          ? 'border-[var(--uk-green)] bg-[var(--uk-green)] text-white shadow-sm'
                          : 'border-[var(--uk-input-border)] bg-[var(--uk-surface)] text-[var(--uk-ink)] hover:border-[var(--uk-green)]',
                      ].join(' ')}
                    >
                      {opt}
                    </button>
                  )
                })}
              </div>
              {value.evEsyalari.includes('Diğer') && (
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[var(--uk-muted)]">
                    Diğer eksik eşya ara
                  </span>
                  <input
                    value={value.evEsyalariDigerAra}
                    onChange={(e) => patch({ evEsyalariDigerAra: e.target.value })}
                    placeholder="Örn: süpürge, beşik, perde…"
                    className="uk-input !h-10 !min-h-0 text-sm"
                    autoFocus
                  />
                </label>
              )}
            </div>
          </AccordionRow>

          {/* 5. Oturduğu Ev & Kira */}
          <AccordionRow
            title="Oturduğu Ev & Kira"
            subtitle="Mülkiyet, ev tipi, fiziki durum, kira aralığı"
            badge={evSummary || null}
            open={openKey === 'ev'}
            onToggle={() => toggleSection('ev')}
          >
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[var(--uk-muted)]">Mülkiyet</span>
                  <select
                    value={value.evMulkiyet}
                    onChange={(e) => {
                      const nextMulkiyet = e.target.value
                      if (nextMulkiyet !== 'Kira') {
                        patch({
                          evMulkiyet: nextMulkiyet,
                          kiraMin: '',
                          kiraMax: '',
                          sortBy:
                            value.sortBy === 'kira_desc' || value.sortBy === 'kira_asc'
                              ? 'aciliyet_asc'
                              : value.sortBy,
                        })
                      } else {
                        patch({ evMulkiyet: nextMulkiyet })
                      }
                    }}
                    className="uk-input !h-10 !min-h-0 !py-1 text-sm"
                  >
                    <option value="">Tümü</option>
                    {EV_MULKIYET_OPTIONS.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[var(--uk-muted)]">Ev Tipi</span>
                  <select
                    value={value.evTipi}
                    onChange={(e) => patch({ evTipi: e.target.value })}
                    className="uk-input !h-10 !min-h-0 !py-1 text-sm"
                  >
                    <option value="">Tümü</option>
                    {EV_TIP_OPTIONS.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </label>
                {value.evMulkiyet === 'Kira' && (
                  <>
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-[var(--uk-muted)]">
                        Kira En Az (₺)
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={value.kiraMin}
                        onChange={(e) => patch({ kiraMin: e.target.value })}
                        placeholder="5000"
                        className="uk-input !h-10 !min-h-0 text-sm"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-[var(--uk-muted)]">
                        Kira En Çok (₺)
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={value.kiraMax}
                        onChange={(e) => patch({ kiraMax: e.target.value })}
                        placeholder="15000"
                        className="uk-input !h-10 !min-h-0 text-sm"
                      />
                    </label>
                  </>
                )}
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-[var(--uk-muted)]">Fiziki durum</span>
                <div className="flex flex-wrap gap-1.5">
                  {EV_DURUM_OPTIONS.map((opt) => {
                    const active = value.evDurum.includes(opt)
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => patch({ evDurum: toggleInList(value.evDurum, opt) })}
                        className={[
                          'cursor-pointer rounded-xl border px-3 py-1 text-xs font-semibold transition',
                          active
                            ? 'border-[var(--uk-green)] bg-[var(--uk-green)] text-white shadow-sm'
                            : 'border-[var(--uk-input-border)] bg-[var(--uk-surface)] text-[var(--uk-ink)] hover:border-[var(--uk-green)]',
                        ].join(' ')}
                      >
                        {opt}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </AccordionRow>

          {/* 6. Özel Durumlar */}
          <AccordionRow
            title="Özel Durumlar"
            subtitle="Kira/ev problemi, tıbbi cihaz, tıbbi müdahale, anne-baba birlikte"
            badge={ozelSummary}
            open={openKey === 'ozel'}
            onToggle={() => toggleSection('ozel')}
          >
            <div className="space-y-2">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--uk-input-border)] bg-[var(--uk-surface)] px-3 py-2.5 text-xs font-semibold text-[var(--uk-ink)] transition hover:border-[var(--uk-green)]">
                <input
                  type="checkbox"
                  checked={value.kiraEvProblemi}
                  onChange={(e) => patch({ kiraEvProblemi: e.target.checked })}
                  className="size-4 accent-[var(--uk-green)]"
                />
                <span>Kira fiyatı ve ev ile ilgili problemi olanlar</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--uk-input-border)] bg-[var(--uk-surface)] px-3 py-2.5 text-xs font-semibold text-[var(--uk-ink)] transition hover:border-[var(--uk-green)]">
                <input
                  type="checkbox"
                  checked={value.tibbiCihaz}
                  onChange={(e) => patch({ tibbiCihaz: e.target.checked })}
                  className="size-4 accent-[var(--uk-green)]"
                />
                <span>Tıbbi cihaz gerekli mi?</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--uk-input-border)] bg-[var(--uk-surface)] px-3 py-2.5 text-xs font-semibold text-[var(--uk-ink)] transition hover:border-[var(--uk-green)]">
                <input
                  type="checkbox"
                  checked={value.tibbiMudahale}
                  onChange={(e) => patch({ tibbiMudahale: e.target.checked })}
                  className="size-4 accent-[var(--uk-green)]"
                />
                <span>Tıbbi müdahale gerekli mi?</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--uk-input-border)] bg-[var(--uk-surface)] px-3 py-2.5 text-xs font-semibold text-[var(--uk-ink)] transition hover:border-[var(--uk-green)]">
                <input
                  type="checkbox"
                  checked={value.anneBabaBirlikte}
                  onChange={(e) => patch({ anneBabaBirlikte: e.target.checked })}
                  className="size-4 accent-[var(--uk-green)]"
                />
                <span>Anne ve baba birlikte</span>
              </label>
            </div>
          </AccordionRow>
        </div>

        {/* Drawer alt sabit çubuk */}
        <div className="grid grid-cols-2 gap-2.5 border-t border-[var(--uk-input-border)] bg-[var(--uk-surface)] p-4 pb-[max(1rem,var(--safe-bottom))]">
          <button
            type="button"
            onClick={onReset}
            className="uk-btn-ghost h-11 min-h-0 rounded-xl text-xs font-bold"
          >
            Temizle{activeCount > 0 ? ` (${activeCount})` : ''}
          </button>
          <button
            type="button"
            onClick={onApply}
            className="uk-btn-primary h-11 min-h-0 rounded-xl text-xs font-bold"
          >
            Sonuçları gör ({matchCount})
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
