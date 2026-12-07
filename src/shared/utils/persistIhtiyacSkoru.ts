import { supabase } from '../../lib/supabase'
import type { BasvuruFormu, TespitFormu } from '../../types/database'
import { computeIhtiyacSkoru } from './ihtiyacSkoru'

/**
 * Vakanın 1. ve (varsa) 2. formunu okuyup ihtiyaç skorlarını vakalar tablosuna yazar.
 * - Yalnız 1. form varsa: basvuru_ihtiyac_skoru dolar, ihtiyac_skoru null kalır
 * - Her iki form varsa: nihai ihtiyac_skoru (0–100) yazılır
 */
export async function persistVakaIhtiyacSkoru(vakaId: string): Promise<{
  ok: boolean
  nihaiSkor: number | null
  basvuruSkoru: number
  error?: string
}> {
  if (!vakaId) return { ok: false, nihaiSkor: null, basvuruSkoru: 0, error: 'vakaId yok' }

  const [{ data: basvuru, error: bErr }, { data: tespit, error: tErr }] = await Promise.all([
    supabase.from('basvuru_formlari').select('*').eq('vaka_id', vakaId).maybeSingle(),
    supabase
      .from('tespit_formlari')
      .select('*')
      .eq('vaka_id', vakaId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ])

  if (bErr) return { ok: false, nihaiSkor: null, basvuruSkoru: 0, error: bErr.message }
  if (tErr) return { ok: false, nihaiSkor: null, basvuruSkoru: 0, error: tErr.message }

  const sonuc = computeIhtiyacSkoru(
    (basvuru as BasvuruFormu | null) ?? null,
    (tespit as TespitFormu | null) ?? null,
  )

  const { error: uErr } = await supabase
    .from('vakalar')
    .update({
      basvuru_ihtiyac_skoru: sonuc.basvuruSkoru,
      ihtiyac_skoru: sonuc.nihaiSkor,
      ihtiyac_skoru_detay: sonuc.detay,
      updated_at: new Date().toISOString(),
    })
    .eq('id', vakaId)

  if (uErr) {
    return {
      ok: false,
      nihaiSkor: sonuc.nihaiSkor,
      basvuruSkoru: sonuc.basvuruSkoru,
      error: uErr.message,
    }
  }

  return { ok: true, nihaiSkor: sonuc.nihaiSkor, basvuruSkoru: sonuc.basvuruSkoru }
}

/** Verilen vaka id listesini toplu yeniden hesaplar (eksik veya sürüm güncellemesi) */
export async function backfillMissingIhtiyacSkorlari(
  vakaIds: string[],
): Promise<{ ok: number; fail: number }> {
  let ok = 0
  let fail = 0
  for (const id of vakaIds) {
    const res = await persistVakaIhtiyacSkoru(id)
    if (res.ok) ok++
    else fail++
  }
  return { ok, fail }
}
