import { supabase } from '../../lib/supabase'
import { mapTespitEvToBasvuru } from './formSync'
import { normalizePhoneForStore } from './phone'
import { PLACEHOLDER_PHONE, PLACEHOLDER_TEXT, splitAdSoyad } from './placeholderBasvuru'

type Input = {
  kayitNo: string
  adiSoyadi: string
  tcKimlik?: string | null
  mahalle?: string | null
  telefon?: string | null
  evMulkiyet?: string | null
  evMulkiyetDiger?: string | null
  kiraTutari?: number | null
}

/** 2. form kaydında 1. form yoksa otomatik vaka + yer tutucu başvuru (ortak alanları aktarır) */
export async function createPlaceholderVakaBasvuru(input: Input): Promise<{
  vakaId: string | null
  kayitNo: string | null
  error: string | null
}> {
  const { adi, soyadi } = splitAdSoyad(input.adiSoyadi || PLACEHOLDER_TEXT)
  const adSoyad = `${adi} ${soyadi}`.trim()
  const kayitNo = input.kayitNo
  const tcRaw = (input.tcKimlik || '').trim()
  const tc = tcRaw || PLACEHOLDER_TEXT
  const telRaw = (input.telefon || '').trim()
  const telefon = telRaw ? normalizePhoneForStore(telRaw) : PLACEHOLDER_PHONE
  const evMapped = mapTespitEvToBasvuru(input.evMulkiyet, input.evMulkiyetDiger)
  const kiraTutari =
    evMapped.oturdugu_ev === 'Kira' && typeof input.kiraTutari === 'number' && input.kiraTutari > 0
      ? input.kiraTutari
      : null

  const { data: vaka, error: vErr } = await supabase
    .from('vakalar')
    .insert({
      kayit_no: kayitNo,
      adi_soyadi: adSoyad,
      tc_kimlik: tc === PLACEHOLDER_TEXT ? '' : tc,
      telefon,
      mahalle: input.mahalle?.trim() || null,
      durum: 'ziyaret_edildi',
    })
    .select('id, kayit_no')
    .single()

  if (vErr || !vaka) {
    return { vakaId: null, kayitNo: null, error: vErr?.message || 'Vaka oluşturulamadı' }
  }

  const vakaId = (vaka as { id: string; kayit_no: string }).id
  const savedKayit = (vaka as { kayit_no: string }).kayit_no

  const { error: bErr } = await supabase.from('basvuru_formlari').insert({
    vaka_id: vakaId,
    dilekce: PLACEHOLDER_TEXT,
    tc_kimlik: tc,
    adi,
    soyadi,
    telefon,
    cep: telefon,
    ulke: 'Türkiye',
    il: 'Balıkesir',
    mahalle: input.mahalle?.trim() || PLACEHOLDER_TEXT,
    sosyal_guvence: [PLACEHOLDER_TEXT],
    oturdugu_ev: evMapped.oturdugu_ev,
    oturdugu_ev_diger: evMapped.oturdugu_ev_diger,
    kira_tutari: kiraTutari,
    beyan_onay: false,
    basvuru_tarihi: new Date().toISOString().slice(0, 10),
  })

  if (bErr) {
    // Vaka açıldı ama 1. form yazılamadıysa vaka'yı geri almayı dene
    await supabase.from('vakalar').delete().eq('id', vakaId)
    return {
      vakaId: null,
      kayitNo: null,
      error: `1. form yazılamadı: ${bErr.message}`,
    }
  }

  try {
    const { persistVakaIhtiyacSkoru } = await import('./persistIhtiyacSkoru')
    await persistVakaIhtiyacSkoru(vakaId)
  } catch {
    /* skor yazılamasa oluşturmayı engelleme */
  }

  return { vakaId, kayitNo: savedKayit, error: null }
}

/*
 * إِنَّ مَعَ الْعُسْرِ يُسْرًا
 */
