import type { VakaDurum } from '../../types/database'

/** Liste / filtre chip stilleri (durum) */
export const DURUM_CHIP: Record<VakaDurum, string> = {
  incelenecek:
    'border-[var(--uk-u0-border)] bg-[var(--uk-u0-bg)] text-[var(--uk-u0-text)]',
  ziyaret_edilecek:
    'border-[var(--uk-u2-border)] bg-[var(--uk-u2-bg)] text-[var(--uk-u2-text)]',
  ziyaret_edildi:
    'border-[var(--uk-u4-border)] bg-[var(--uk-u4-bg)] text-[var(--uk-u4-text)]',
  ret: 'border-[var(--uk-u6-border)] bg-[var(--uk-u6-bg)] text-[var(--uk-u6-text)]',
}

/** Kart gövde rengi (durum) */
export const DURUM_CARD: Record<VakaDurum, string> = {
  incelenecek:
    'border-[var(--uk-u0-border)] bg-[color-mix(in_srgb,var(--uk-u0-bg)_55%,var(--uk-surface))] text-[var(--uk-ink)]',
  ziyaret_edilecek:
    'border-[var(--uk-u2-border)] bg-[color-mix(in_srgb,var(--uk-u2-bg)_50%,var(--uk-surface))] text-[var(--uk-ink)]',
  ziyaret_edildi:
    'border-[var(--uk-u4-border)] bg-[color-mix(in_srgb,var(--uk-u4-bg)_50%,var(--uk-surface))] text-[var(--uk-ink)]',
  ret: 'border-[var(--uk-u6-border)] bg-[color-mix(in_srgb,var(--uk-u6-bg)_45%,var(--uk-surface))] text-[var(--uk-ink)]',
}

/*
 * إِنَّ اللَّهَ يَأْمُرُ بِالْعَدْلِ وَالْإِحْسَانِ
 * "Allah adaleti ve iyiliği emreder." (Nahl 16/90)
 */
