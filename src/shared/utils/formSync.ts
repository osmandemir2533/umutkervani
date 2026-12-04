import { PLACEHOLDER_TEXT } from './placeholderBasvuru'

/** 1. form (`basvuru_formlari.oturdugu_ev`) → 2. form (`tespit_formlari.ev_mulkiyet`) */
export function mapBasvuruEvToTespit(
  oturduguEv: string | null | undefined,
  oturduguEvDiger?: string | null,
): { ev_mulkiyet: string; ev_mulkiyet_diger: string } {
  const raw = (oturduguEv ?? '').trim()
  if (!raw || raw === PLACEHOLDER_TEXT) {
    return { ev_mulkiyet: '', ev_mulkiyet_diger: '' }
  }
  const lower = raw.toLocaleLowerCase('tr-TR')
  if (lower === 'kendisinin' || lower === 'kendi evi') {
    return { ev_mulkiyet: 'Kendisinin', ev_mulkiyet_diger: '' }
  }
  if (lower === 'kira') {
    return { ev_mulkiyet: 'Kira', ev_mulkiyet_diger: '' }
  }
  if (lower === 'lojman') {
    return { ev_mulkiyet: 'Lojman', ev_mulkiyet_diger: '' }
  }
  if (lower === 'sığınma' || lower === 'siginma') {
    return { ev_mulkiyet: 'Sığınma', ev_mulkiyet_diger: '' }
  }
  if (lower === 'tahsis edilmiş' || lower === 'tahsis edilmis') {
    return { ev_mulkiyet: 'Tahsis edilmiş', ev_mulkiyet_diger: '' }
  }
  if (lower === 'diğer' || lower === 'diger') {
    return {
      ev_mulkiyet: 'Diğer',
      ev_mulkiyet_diger: (oturduguEvDiger ?? '').trim(),
    }
  }
  return { ev_mulkiyet: 'Diğer', ev_mulkiyet_diger: raw }
}

/** 2. form (`tespit_formlari.ev_mulkiyet`) → 1. form (`basvuru_formlari.oturdugu_ev`) */
export function mapTespitEvToBasvuru(
  evMulkiyet: string | null | undefined,
  evMulkiyetDiger?: string | null,
): { oturdugu_ev: string; oturdugu_ev_diger: string | null } {
  const raw = (evMulkiyet ?? '').trim()
  if (!raw) {
    return { oturdugu_ev: PLACEHOLDER_TEXT, oturdugu_ev_diger: null }
  }
  const lower = raw.toLocaleLowerCase('tr-TR')
  if (lower === 'kendisinin' || lower === 'kendi evi') {
    return { oturdugu_ev: 'Kendisinin', oturdugu_ev_diger: null }
  }
  if (lower === 'kira') {
    return { oturdugu_ev: 'Kira', oturdugu_ev_diger: null }
  }
  if (lower === 'lojman') {
    return { oturdugu_ev: 'Lojman', oturdugu_ev_diger: null }
  }
  if (lower === 'sığınma' || lower === 'siginma') {
    return { oturdugu_ev: 'Sığınma', oturdugu_ev_diger: null }
  }
  if (lower === 'tahsis edilmiş' || lower === 'tahsis edilmis') {
    return { oturdugu_ev: 'Tahsis Edilmiş', oturdugu_ev_diger: null }
  }
  if (lower === 'diğer' || lower === 'diger') {
    return {
      oturdugu_ev: 'Diğer',
      oturdugu_ev_diger: (evMulkiyetDiger ?? '').trim() || null,
    }
  }
  return { oturdugu_ev: 'Diğer', oturdugu_ev_diger: raw }
}
