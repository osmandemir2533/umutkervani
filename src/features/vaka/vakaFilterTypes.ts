import { asStringArray } from '../../shared/utils/array'
import { formatKayitNo } from '../../shared/utils/kayitNo'
import type { Vaka } from '../../types/database'

export type TespitListExtra = {
  id: string
  kayit_no: string | null
  adi_soyadi: string | null
  telefon: string | null
  mahalle: string | null
  aciliyet: number | null
  acil_ihtiyac: string[] | null
  acil_ihtiyac_diger: string[] | null
  magduriyet: string[] | null
  magduriyet_diger: string | null
  ev_esyalari: string[] | null
  ev_esyalari_diger: string[] | null
  ev_mulkiyet: string | null
  ev_tipi: string | null
  ev_durum: string[] | null
  kira_tutari: number | null
  kira_ev_problemi: boolean | null
  tibbi_cihaz_gerekli: boolean | null
  tibbi_mudahale_gerekli: boolean | null
  dusunceler: string | null
  created_at: string
}

export type BasvuruListExtra = {
  id: string
  dilekce: string | null
  anne_baba_birlikte: boolean | null
}

export type VakaListItem = Vaka & {
  basvuru_formlari?: BasvuruListExtra[] | null
  tespit_formlari?: TespitListExtra[] | null
}

export type DetailedSortKey =
  | 'aciliyet_asc'
  | 'aciliyet_desc'
  | 'ihtiyac_desc'
  | 'ihtiyac_asc'
  | 'newest'
  | 'oldest'
  | 'kira_desc'
  | 'kira_asc'

export type DetailedFilterState = {
  kayitNo: string
  adSoyad: string
  telefon: string
  mahalle: string
  magduriyet: string[]
  acilIhtiyac: string[]
  evEsyalari: string[]
  evEsyalariDigerAra: string
  evMulkiyet: string
  evTipi: string
  evDurum: string[]
  kiraMin: string
  kiraMax: string
  kiraEvProblemi: boolean
  tibbiCihaz: boolean
  tibbiMudahale: boolean
  anneBabaBirlikte: boolean
  sortBy: DetailedSortKey
}

export function emptyDetailedFilter(): DetailedFilterState {
  return {
    kayitNo: '',
    adSoyad: '',
    telefon: '',
    mahalle: '',
    magduriyet: [],
    acilIhtiyac: [],
    evEsyalari: [],
    evEsyalariDigerAra: '',
    evMulkiyet: '',
    evTipi: '',
    evDurum: [],
    kiraMin: '',
    kiraMax: '',
    kiraEvProblemi: false,
    tibbiCihaz: false,
    tibbiMudahale: false,
    anneBabaBirlikte: false,
    sortBy: 'aciliyet_asc',
  }
}

export function countActiveDetailedFilters(f: DetailedFilterState): number {
  let n = 0
  if (f.kayitNo.trim()) n++
  if (f.adSoyad.trim()) n++
  if (f.telefon.trim()) n++
  if (f.mahalle.trim()) n++
  if (f.magduriyet.length > 0) n++
  if (f.acilIhtiyac.length > 0) n++
  if (f.evEsyalari.length > 0) n++
  if (f.evEsyalariDigerAra.trim()) n++
  if (f.evMulkiyet) n++
  if (f.evTipi) n++
  if (f.evDurum.length > 0) n++
  if (f.kiraMin.trim() || f.kiraMax.trim()) n++
  if (f.kiraEvProblemi) n++
  if (f.tibbiCihaz) n++
  if (f.tibbiMudahale) n++
  if (f.anneBabaBirlikte) n++
  return n
}

function normTr(s: string | null | undefined): string {
  return (s ?? '').toLocaleLowerCase('tr-TR').normalize('NFC').trim()
}

function digitsOnly(s: string | null | undefined): string {
  return (s ?? '').replace(/\D/g, '')
}

/** Aciliyet sıralama ağırlığı: 1. derece en üstte (1..7), belirlenecek (0) en altta */
function aciliyetRank(a: number | null | undefined): number {
  if (a == null || a <= 0) return 99
  return a
}

export function applyDetailedFilterAndSort(
  rows: VakaListItem[],
  f: DetailedFilterState,
): VakaListItem[] {
  const kayitQ = normTr(f.kayitNo)
  const adQ = normTr(f.adSoyad)
  const telQ = digitsOnly(f.telefon)
  const mahQ = normTr(f.mahalle)
  const esyaDigerQ = normTr(f.evEsyalariDigerAra)
  const kiraMin = f.kiraMin.trim() ? Number(f.kiraMin.replace(',', '.')) : null
  const kiraMax = f.kiraMax.trim() ? Number(f.kiraMax.replace(',', '.')) : null

  const matched = rows.filter((row) => {
    const t = row.tespit_formlari?.[0]
    // Detaylı filtreleme 2. forma (tespit_formlari) göre çalışır
    if (!t) return false

    if (kayitQ) {
      const k1 = normTr(formatKayitNo(t.kayit_no || row.kayit_no))
      const k2 = normTr(t.kayit_no || row.kayit_no)
      if (!k1.includes(kayitQ) && !k2.includes(kayitQ)) return false
    }

    if (adQ) {
      const name = normTr(t.adi_soyadi || row.adi_soyadi)
      if (!name.includes(adQ)) return false
    }

    if (telQ) {
      const tel = digitsOnly(t.telefon || row.telefon)
      if (!tel.includes(telQ)) return false
    }

    if (mahQ) {
      const mah = normTr(t.mahalle || row.mahalle)
      if (!mah.includes(mahQ)) return false
    }

    if (f.magduriyet.length > 0) {
      const rowMag = t.magduriyet ?? []
      if (!f.magduriyet.every((m) => rowMag.includes(m))) return false
    }

    if (f.acilIhtiyac.length > 0) {
      const rowAcil = t.acil_ihtiyac ?? []
      if (!f.acilIhtiyac.every((a) => rowAcil.includes(a))) return false
    }

    if (f.evEsyalari.length > 0) {
      const rowEsya = t.ev_esyalari ?? []
      if (!f.evEsyalari.every((e) => rowEsya.includes(e))) return false
    }

    if (esyaDigerQ) {
      const digerList = asStringArray(t.ev_esyalari_diger)
      const allEsya = [...(t.ev_esyalari ?? []), ...digerList]
      const found = allEsya.some((item) => normTr(item).includes(esyaDigerQ))
      if (!found) return false
    }

    if (f.evMulkiyet) {
      if (normTr(t.ev_mulkiyet) !== normTr(f.evMulkiyet)) return false
    }

    if (f.evTipi) {
      if (normTr(t.ev_tipi) !== normTr(f.evTipi)) return false
    }

    if (f.evDurum.length > 0) {
      const rowDurum = asStringArray(t.ev_durum)
      if (!f.evDurum.some((d) => rowDurum.includes(d))) return false
    }

    if (kiraMin != null && Number.isFinite(kiraMin)) {
      const k = Number(t.kira_tutari ?? 0)
      if (!t.kira_tutari || k < kiraMin) return false
    }

    if (kiraMax != null && Number.isFinite(kiraMax)) {
      const k = Number(t.kira_tutari ?? 0)
      if (!t.kira_tutari || k > kiraMax) return false
    }

    if (f.kiraEvProblemi && !t.kira_ev_problemi) return false
    if (f.tibbiCihaz && !t.tibbi_cihaz_gerekli) return false
    if (f.tibbiMudahale && !t.tibbi_mudahale_gerekli) return false

    if (f.anneBabaBirlikte) {
      const b = row.basvuru_formlari?.[0]
      if (!b?.anne_baba_birlikte) return false
    }

    return true
  })

  return matched.sort((a, b) => {
    const ta = a.tespit_formlari?.[0]
    const tb = b.tespit_formlari?.[0]
    const timeA = new Date(ta?.created_at || a.created_at).getTime()
    const timeB = new Date(tb?.created_at || b.created_at).getTime()

    switch (f.sortBy) {
      case 'aciliyet_asc': {
        const ra = aciliyetRank(ta?.aciliyet)
        const rb = aciliyetRank(tb?.aciliyet)
        if (ra !== rb) return ra - rb
        return timeB - timeA
      }
      case 'aciliyet_desc': {
        const ra = aciliyetRank(ta?.aciliyet)
        const rb = aciliyetRank(tb?.aciliyet)
        // 0/belirlenecek (99) yine en sonda kalsın, 7 → 1 sıralansın
        if (ra === 99 && rb !== 99) return 1
        if (rb === 99 && ra !== 99) return -1
        if (ra !== rb) return rb - ra
        return timeB - timeA
      }
      case 'oldest':
        return timeA - timeB
      case 'kira_desc': {
        const ka = Number(ta?.kira_tutari ?? 0)
        const kb = Number(tb?.kira_tutari ?? 0)
        if (kb !== ka) return kb - ka
        return timeB - timeA
      }
      case 'kira_asc': {
        const ka = Number(ta?.kira_tutari ?? 0)
        const kb = Number(tb?.kira_tutari ?? 0)
        if (ka !== kb) return ka - kb
        return timeB - timeA
      }
      case 'ihtiyac_desc': {
        // Skoru olmayanlar (yalnız 1. form) en sonda
        const sa = a.ihtiyac_skoru
        const sb = b.ihtiyac_skoru
        if (sa == null && sb == null) return timeB - timeA
        if (sa == null) return 1
        if (sb == null) return -1
        if (sb !== sa) return sb - sa
        return timeB - timeA
      }
      case 'ihtiyac_asc': {
        const sa = a.ihtiyac_skoru
        const sb = b.ihtiyac_skoru
        if (sa == null && sb == null) return timeB - timeA
        if (sa == null) return 1
        if (sb == null) return -1
        if (sa !== sb) return sa - sb
        return timeB - timeA
      }
      case 'newest':
      default:
        return timeB - timeA
    }
  })
}
