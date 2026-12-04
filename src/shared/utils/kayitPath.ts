import { formatKayitNo } from './kayitNo'

/** Yönetim paneli kök yolu */
export const PANEL_BASE = '/panel'

function slugFromKayitNo(kayitNo: string | null | undefined): string {
  const raw = formatKayitNo(kayitNo)
  return encodeURIComponent(raw === '—' ? 'yok' : raw)
}

/** Panel ana liste */
export function panelPath(): string {
  return PANEL_BASE
}

/** Aile / kayıt kutusu detayı */
export function kayitPath(kayitNo: string | null | undefined): string {
  return `${PANEL_BASE}/kayit/${slugFromKayitNo(kayitNo)}`
}

/** 1. form (başvuru) tam detay / düzenle */
export function basvuruPath(kayitNo: string | null | undefined, edit = false): string {
  const base = `${PANEL_BASE}/kayit/${slugFromKayitNo(kayitNo)}/basvuru`
  return edit ? `${base}/duzenle` : base
}

/** 2. form (tespit) detay / düzenle */
export function tespitPath(kayitNo: string | null | undefined, edit = false): string {
  const base = `${PANEL_BASE}/kayit/${slugFromKayitNo(kayitNo)}/tespit`
  return edit ? `${base}/duzenle` : base
}

/** Yeni 2. form (mevcut bir kayıt no altında) */
export function tespitYeniForKayitPath(kayitNo: string | null | undefined): string {
  return `${PANEL_BASE}/kayit/${slugFromKayitNo(kayitNo)}/tespit/yeni`
}

/** Yeni 2. form (sıfırdan) */
export function tespitYeniPath(vakaId?: string | null): string {
  const base = `${PANEL_BASE}/kayit/yeni`
  if (!vakaId) return base
  return `${base}?vaka=${encodeURIComponent(vakaId)}`
}

export function decodeKayitParam(param: string | undefined): string {
  if (!param) return ''
  try {
    return decodeURIComponent(param)
  } catch {
    return param
  }
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function looksLikeUuid(value: string): boolean {
  return UUID_RE.test(value.trim())
}

/*
 * وَكُلُّ شَيْءٍ عِندَهُ بِمِقْدَارٍ
 * "Her şey O'nun katında bir ölçü iledir." (Ra'd 13/8)
 */
