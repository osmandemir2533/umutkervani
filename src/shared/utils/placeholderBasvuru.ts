/** Panelden 2. form ile açılan kayıtlar için yer tutucu telefon — mükerrer serbest */
export const PLACEHOLDER_PHONE = '5555555555'
export const PLACEHOLDER_TEXT = 'boş'

export function splitAdSoyad(full: string): { adi: string; soyadi: string } {
  const parts = full.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return { adi: PLACEHOLDER_TEXT, soyadi: PLACEHOLDER_TEXT }
  if (parts.length === 1) return { adi: parts[0], soyadi: PLACEHOLDER_TEXT }
  return { adi: parts.slice(0, -1).join(' '), soyadi: parts[parts.length - 1] }
}

/*
 * وَمَا جَعَلَ عَلَيْكُمْ فِي الدِّينِ مِنْ حَرَجٍ
 */
