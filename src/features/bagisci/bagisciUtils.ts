import type { BagisOdemeKaydi, BagisSiklik } from '../../types/database'

export const BAGIS_SIKLIK_OPTIONS: Array<{ value: BagisSiklik; label: string }> = [
  { value: 'haftalik', label: '1 haftada bir' },
  { value: 'iki_haftada_bir', label: '2 haftada bir' },
  { value: 'uc_haftada_bir', label: '3 haftada bir' },
  { value: 'ayda_bir', label: '1 ayda bir' },
  { value: 'iki_ayda_bir', label: '2 ayda bir' },
  { value: 'uc_ayda_bir', label: '3 ayda bir' },
  { value: 'alti_ayda_bir', label: '6 ayda bir' },
  { value: 'yilda_bir', label: '1 senede bir' },
  { value: 'karisik', label: 'Karışık (düzensiz)' },
]

export function siklikLabel(s: BagisSiklik): string {
  return BAGIS_SIKLIK_OPTIONS.find((o) => o.value === s)?.label ?? s
}

/** Hem eski string[] hem yeni { tarih, tutar }[] kayıtlarını okur */
export function normalizeOdemeKayitlari(
  raw: unknown,
  fallbackTutar = 0,
): BagisOdemeKaydi[] {
  if (!Array.isArray(raw)) return []
  const list: BagisOdemeKaydi[] = []
  for (const entry of raw) {
    if (typeof entry === 'string' && entry.trim()) {
      list.push({ tarih: entry.trim(), tutar: Number(fallbackTutar) || 0 })
    } else if (entry && typeof entry === 'object') {
      const obj = entry as { tarih?: unknown; tutar?: unknown }
      if (typeof obj.tarih === 'string' && obj.tarih.trim()) {
        const t = Number(obj.tutar)
        list.push({
          tarih: obj.tarih.trim(),
          tutar: Number.isFinite(t) && t >= 0 ? t : Number(fallbackTutar) || 0,
        })
      }
    }
  }
  return list.sort((a, b) => parseDateMs(b.tarih) - parseDateMs(a.tarih))
}

function parseDateMs(iso: string): number {
  if (iso.includes('T')) {
    const ms = Date.parse(iso)
    return Number.isNaN(ms) ? 0 : ms
  }
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1).getTime()
}

export function formatTrShortDate(iso: string, includeTime = false): string {
  if (!iso) return '—'
  const dt = new Date(parseDateMs(iso))
  if (includeTime) {
    return new Intl.DateTimeFormat('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(dt)
  }
  return new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(dt)
}

export function calcNextDueDateMs(lastIso: string, siklik: BagisSiklik): number | null {
  if (siklik === 'karisik') return null
  const ms = parseDateMs(lastIso)
  if (!ms) return null
  const dt = new Date(ms)
  switch (siklik) {
    case 'haftalik':
      dt.setDate(dt.getDate() + 7)
      break
    case 'iki_haftada_bir':
      dt.setDate(dt.getDate() + 14)
      break
    case 'uc_haftada_bir':
      dt.setDate(dt.getDate() + 21)
      break
    case 'ayda_bir':
      dt.setMonth(dt.getMonth() + 1)
      break
    case 'iki_ayda_bir':
      dt.setMonth(dt.getMonth() + 2)
      break
    case 'uc_ayda_bir':
      dt.setMonth(dt.getMonth() + 3)
      break
    case 'alti_ayda_bir':
      dt.setMonth(dt.getMonth() + 6)
      break
    case 'yilda_bir':
      dt.setFullYear(dt.getFullYear() + 1)
      break
  }
  return dt.getTime()
}

export type BagisDurum = {
  paidCurrent: boolean
  overdue: boolean
  canTick: boolean
  lastDate: string | null
  nextDueDate: string | null
  overdueLabel: string
}

export function evaluateBagisDurum(
  odemeKayitlari: BagisOdemeKaydi[] | null | undefined,
  siklik: BagisSiklik,
  nowMs = Date.now(),
): BagisDurum {
  const list = [...(odemeKayitlari ?? [])].sort(
    (a, b) => parseDateMs(b.tarih) - parseDateMs(a.tarih),
  )
  const lastDate = list[0]?.tarih ?? null

  if (siklik === 'karisik') {
    return {
      paidCurrent: Boolean(lastDate),
      overdue: false,
      canTick: true,
      lastDate,
      nextDueDate: null,
      overdueLabel: '',
    }
  }

  if (!lastDate) {
    return {
      paidCurrent: false,
      overdue: false,
      canTick: true,
      lastDate: null,
      nextDueDate: null,
      overdueLabel: '',
    }
  }

  const nextMs = calcNextDueDateMs(lastDate, siklik)
  if (!nextMs) {
    return {
      paidCurrent: true,
      overdue: false,
      canTick: true,
      lastDate,
      nextDueDate: null,
      overdueLabel: '',
    }
  }

  const nextDueDate = new Date(nextMs).toISOString()

  // Gün bazlı karşılaştırma
  const todayStart = new Date(nowMs)
  todayStart.setHours(0, 0, 0, 0)
  const dueStart = new Date(nextMs)
  dueStart.setHours(0, 0, 0, 0)
  const diffDays = Math.floor((todayStart.getTime() - dueStart.getTime()) / (1000 * 60 * 60 * 24))

  if (diffDays < 0) {
    return {
      paidCurrent: true,
      overdue: false,
      canTick: false,
      lastDate,
      nextDueDate,
      overdueLabel: '',
    }
  }

  return {
    paidCurrent: false,
    overdue: diffDays >= 1,
    canTick: true,
    lastDate,
    nextDueDate,
    overdueLabel: diffDays >= 1 ? formatOverdueDays(diffDays) : '',
  }
}

function formatOverdueDays(days: number): string {
  if (days < 30) return `${days} gün`
  if (days < 365) {
    const months = Math.floor(days / 30)
    const remDays = days % 30
    return remDays >= 1 ? `${months} ay ${remDays} gün` : `${months} ay`
  }
  const years = Math.floor(days / 365)
  const remMonths = Math.floor((days % 365) / 30)
  return remMonths >= 1 ? `${years} yıl ${remMonths} ay` : `${years} yıl`
}
