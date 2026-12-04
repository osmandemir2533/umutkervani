import type { TespitFormuInsert } from '../../types/database'

/** Eski tek anahtar (acil) — geriye uyum */
const LEGACY_DRAFT_KEY = 'uk-tespit-form-draft-v1'
const DRAFT_PREFIX = 'uk-tespit-form-draft-v2:'

export interface FormDraft {
  form: TespitFormuInsert
  yakinlikSecim: string
  yakinlikDiger: string
  savedAt: string
}

export type DraftScope =
  | { kind: 'acil' }
  | { kind: 'vaka'; vakaId: string }
  | { kind: 'edit'; kayitKey: string }

export function resolveDraftScope(opts: {
  isEdit: boolean
  kayitNoKey: string | null
  vakaId: string | null
}): DraftScope {
  if (opts.isEdit && opts.kayitNoKey) {
    return { kind: 'edit', kayitKey: opts.kayitNoKey }
  }
  if (opts.vakaId) {
    return { kind: 'vaka', vakaId: opts.vakaId }
  }
  return { kind: 'acil' }
}

function storageKey(scope: DraftScope): string {
  if (scope.kind === 'acil') return `${DRAFT_PREFIX}acil`
  if (scope.kind === 'vaka') return `${DRAFT_PREFIX}vaka:${scope.vakaId}`
  return `${DRAFT_PREFIX}edit:${scope.kayitKey}`
}

export function loadFormDraft(scope: DraftScope): FormDraft | null {
  try {
    const key = storageKey(scope)
    let raw = localStorage.getItem(key)
    // Eski acil taslağını yeni anahtara taşı
    if (!raw && scope.kind === 'acil') {
      raw = localStorage.getItem(LEGACY_DRAFT_KEY)
      if (raw) {
        localStorage.setItem(key, raw)
        localStorage.removeItem(LEGACY_DRAFT_KEY)
      }
    }
    if (!raw) return null
    const parsed = JSON.parse(raw) as FormDraft
    if (!parsed?.form || typeof parsed.form !== 'object') return null
    return parsed
  } catch {
    return null
  }
}

export function saveFormDraft(
  scope: DraftScope,
  form: TespitFormuInsert,
  yakinlikSecim: string,
  yakinlikDiger: string,
): void {
  try {
    const payload: FormDraft = {
      form,
      yakinlikSecim,
      yakinlikDiger,
      savedAt: new Date().toISOString(),
    }
    localStorage.setItem(storageKey(scope), JSON.stringify(payload))
  } catch {
    // kota / gizli mod
  }
}

export function clearFormDraft(scope: DraftScope): void {
  try {
    localStorage.removeItem(storageKey(scope))
    if (scope.kind === 'acil') localStorage.removeItem(LEGACY_DRAFT_KEY)
  } catch {
    // ignore
  }
}

/** @deprecated — yeni kod clearFormDraft kullanır */
export function clearNewFormDraft(): void {
  clearFormDraft({ kind: 'acil' })
}

export function loadNewFormDraft(): FormDraft | null {
  return loadFormDraft({ kind: 'acil' })
}

export function saveNewFormDraft(
  form: TespitFormuInsert,
  yakinlikSecim: string,
  yakinlikDiger: string,
): void {
  saveFormDraft({ kind: 'acil' }, form, yakinlikSecim, yakinlikDiger)
}

/*
 * وَعَسَىٰ أَن تَكْرَهُوا شَيْئًا وَهُوَ خَيْرٌ لَّكُمْ
 */
