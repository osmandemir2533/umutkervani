import type { VakaDurum } from '../../types/database'

const ALL: VakaDurum[] = ['incelenecek', 'ziyaret_edilecek', 'ziyaret_edildi', 'ret']

/**
 * Elle seçilebilir durumlar — hepsi (ziyaret edildi dahil).
 * 2. form ilk kaydedilince otomatik ziyaret_edildi olur; sonra elle değiştirilebilir.
 */
export function allowedManualDurum(current: VakaDurum): VakaDurum[] {
  return ALL.filter((d) => d !== current)
}

export function canSetDurum(from: VakaDurum, to: VakaDurum): boolean {
  if (from === to) return false
  return ALL.includes(to)
}

export function isManualDurum(d: VakaDurum): boolean {
  return ALL.includes(d)
}

export const DURUM_AKIS_NOTU =
  'Tüm durumlar elle değiştirilebilir. 2. form ilk kez kaydedilince durum otomatik “Ziyaret edildi” olur; sonrasında istediğiniz gibi değiştirilebilir.'

/*
 * إِنَّ اللَّهَ يَأْمُرُ بِالْعَدْلِ وَالْإِحْسَانِ
 * "Allah adaleti ve iyiliği emreder." (Nahl 16/90)
 */
