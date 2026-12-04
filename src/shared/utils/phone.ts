/** Beklenen format: 5XXXXXXXXX (tam 10 hane, başta 0 yok) */

export const PHONE_FORMAT_HINT =
  'Telefonu 5XXXXXXXXX şeklinde yazın (10 hane, başında 0 olmasın). Örn: 5395555555'

export const PHONE_MAX_DIGITS = 10

/** Sadece rakam */
export function digitsOnlyPhone(raw: string): string {
  return (raw ?? '').replace(/\D/g, '')
}

/**
 * Input’ta yazılabilecek rakamlar (en fazla 10).
 * Baştaki 0 / 90 otomatik temizlenmez — kullanıcı doğru formatı girmeli.
 */
export function clampPhoneInput(raw: string): string {
  return digitsOnlyPhone(raw).slice(0, PHONE_MAX_DIGITS)
}

/**
 * Saklama: yalnızca rakamlar.
 * Form kaydından önce `isValidMobilePhone` zorunlu — 0 ile başlayan kabul edilmez.
 */
export function normalizePhoneForStore(raw: string): string {
  return digitsOnlyPhone(raw)
}

/**
 * Geçerli mi: girilen rakamlar tam 10 hane ve 5 ile başlar.
 * `0539…` veya `90539…` geçerli sayılmaz (normalize ile “düzeltme” yok).
 */
export function isValidMobilePhone(raw: string): boolean {
  return /^5\d{9}$/.test(digitsOnlyPhone(raw))
}

/** Input altında gösterilecek uyarı (yoksa null) */
export function phoneInputWarning(raw: string): string | null {
  const trimmed = (raw ?? '').trim()
  if (!trimmed) return null
  const digits = digitsOnlyPhone(trimmed)
  if (digits.startsWith('0')) {
    return 'Başında 0 kullanmayın. Örn: 5395555555'
  }
  if (digits.startsWith('90') && digits.length >= 11) {
    return 'Ülke kodu (90) yazmayın. Örn: 5395555555'
  }
  if (digits.length > 0 && digits.length < 10) {
    return 'Telefon 10 hane olmalı (5XXXXXXXXX).'
  }
  if (digits.length === 10 && !digits.startsWith('5')) {
    return 'Cep telefonu 5 ile başlamalı.'
  }
  if (digits.length > 10) {
    return 'Telefon en fazla 10 hane olmalı (5XXXXXXXXX).'
  }
  return null
}

/*
 * وَكُلُّ شَيْءٍ عِندَهُ بِمِقْدَارٍ
 * "Her şey O'nun katında bir ölçü iledir." (Ra'd 13/8)
 */
