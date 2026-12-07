/**
 * Aile Mağduriyet / Acil İhtiyaç Puanı (0–100) — sürüm 2 (sıkı)
 *
 * Form 1 (başvuru) max 35 + Form 2 (tespit) max 65 = 100.
 * Nihai `ihtiyac_skoru` yalnız her iki form doluysa yazılır.
 * Form 1 skoru her zaman `basvuru_ihtiyac_skoru` olarak saklanır.
 *
 * Sıkı eşikler: orta düzey aileler ~20–40 bandında kalır;
 * 55+ ancak birden fazla kritik faktör birikince çıkar.
 */

import type {
  BasvuruFormu,
  BakmaklaYukumluKaydi,
  DigerFertKaydi,
  GelirDurumu,
  GiderDurumu,
  TespitFormu,
} from '../../types/database'
import { asStringArray } from './array'
import { netBakiye, sumRecord } from './money'
import { emptyGelir, emptyGider } from '../../features/tespit/formDefaults'

/** Algoritma sürümü — değişince panel mevcut skorları yeniden hesaplar */
export const IHTIYAC_SKOR_SURUM = 2

export type IhtiyacSeviye =
  | 'kritik'
  | 'yuksek'
  | 'oncelikli'
  | 'orta'
  | 'dusuk'

export type IhtiyacSkorDetay = {
  surum: number
  basvuru: number
  tespit: number | null
  toplam: number | null
  kalemler: Record<string, number>
}

export type IhtiyacSkorSonuc = {
  basvuruSkoru: number
  tespitSkoru: number | null
  /** Her iki form varsa 0–100; yoksa null */
  nihaiSkor: number | null
  detay: IhtiyacSkorDetay
}

type BasvuruLike = Partial<BasvuruFormu> | null | undefined
type TespitLike = Partial<TespitFormu> | null | undefined

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min
  return Math.max(min, Math.min(max, n))
}

function round1(n: number): number {
  return Math.round(n)
}

function hasArr(items: string[] | null | undefined, label: string): boolean {
  return (items ?? []).some(
    (x) => x.trim().toLocaleLowerCase('tr-TR') === label.toLocaleLowerCase('tr-TR'),
  )
}

function bakmaklaCount(list: BakmaklaYukumluKaydi[] | null | undefined): number {
  return (list ?? []).filter((r) => r.adi_soyadi?.trim()).length
}

function aileAylikGelir(b: BasvuruLike): number {
  if (!b) return 0
  let total = 0
  if (b.baba_calisiyor === true) total += Number(b.baba_aylik_gelir) || 0
  if (b.anne_calisiyor === true) total += Number(b.anne_aylik_gelir) || 0
  for (const f of (b.diger_fertler ?? []) as DigerFertKaydi[]) {
    if (f.calisiyor === true) total += Number(f.aylik_gelir) || 0
  }
  return total
}

/**
 * Sınıflandırma bantları (nihai 0–100):
 * 70+ Kritik · 55–69 Yüksek · 40–54 Öncelikli · 25–39 Orta · 0–24 Göreli düşük
 */
export function ihtiyacSeviye(skor: number | null | undefined): IhtiyacSeviye | null {
  if (skor == null || !Number.isFinite(skor)) return null
  if (skor >= 70) return 'kritik'
  if (skor >= 55) return 'yuksek'
  if (skor >= 40) return 'oncelikli'
  if (skor >= 25) return 'orta'
  return 'dusuk'
}

export function ihtiyacSeviyeLabel(skor: number | null | undefined): string {
  const s = ihtiyacSeviye(skor)
  switch (s) {
    case 'kritik':
      return 'Kritik öncelik'
    case 'yuksek':
      return 'Yüksek öncelik'
    case 'oncelikli':
      return 'Öncelikli'
    case 'orta':
      return 'Orta'
    case 'dusuk':
      return 'Göreli düşük'
    default:
      return '—'
  }
}

/** Form 1 — max 35 (sıkı) */
export function scoreBasvuru(b: BasvuruLike): { skor: number; kalemler: Record<string, number> } {
  const kalemler: Record<string, number> = {}
  if (!b) return { skor: 0, kalemler }

  // 1) Aile nüfusu (max 5) — yalnız kalabalık haneler puan alır
  const nufus = Number(b.aile_nufusu) || 0
  if (nufus >= 9) kalemler.aile_nufusu = 5
  else if (nufus >= 7) kalemler.aile_nufusu = 4
  else if (nufus >= 5) kalemler.aile_nufusu = 2
  else if (nufus >= 4) kalemler.aile_nufusu = 1
  else kalemler.aile_nufusu = 0

  // 2) Eş hayatta değil (max 4)
  kalemler.esi_hayatta_degil = b.esi_hayatta === false ? 4 : 0

  // 3) Çalışan fert — çalışmayan hane (max 5)
  const calisan = b.calisan_fert_sayisi
  let calisanSay = calisan
  if (calisanSay == null) {
    let inferred = 0
    if (b.baba_calisiyor === true) inferred++
    if (b.anne_calisiyor === true) inferred++
    inferred += ((b.diger_fertler ?? []) as DigerFertKaydi[]).filter(
      (f) => f.calisiyor === true,
    ).length
    calisanSay = inferred
  }
  if (calisanSay <= 0) kalemler.calisan_fert = 5
  else if (calisanSay === 1) kalemler.calisan_fert = 2
  else kalemler.calisan_fert = 0

  // 4) Anne-baba ayrı (max 3)
  kalemler.anne_baba_ayri = b.anne_baba_birlikte === false ? 3 : 0

  // 5) Aile gelir — eşikler yükseltilmiş (max 6)
  const gelir = aileAylikGelir(b)
  if (calisanSay <= 0 && gelir <= 0) kalemler.aile_gelir = 6
  else if (gelir > 0 && gelir < 4000) kalemler.aile_gelir = 5
  else if (gelir < 8000) kalemler.aile_gelir = 3
  else if (gelir < 12000) kalemler.aile_gelir = 1
  else kalemler.aile_gelir = 0

  // 6) Bakmakla yükümlü (max 4) — 3+ kişi anlamlı
  const bak = bakmaklaCount(b.bakmakla_yukumlu)
  if (bak >= 5) kalemler.bakmakla_yukumlu = 4
  else if (bak >= 3) kalemler.bakmakla_yukumlu = 2
  else if (bak >= 1) kalemler.bakmakla_yukumlu = 1
  else kalemler.bakmakla_yukumlu = 0

  const skor = clamp(
    Object.values(kalemler).reduce((a, x) => a + x, 0),
    0,
    35,
  )
  return { skor: round1(skor), kalemler }
}

/** Form 2 — max 65 (sıkı) */
export function scoreTespit(t: TespitLike): { skor: number; kalemler: Record<string, number> } {
  const kalemler: Record<string, number> = {}
  if (!t) return { skor: 0, kalemler }

  // 1) Mağduriyet (max 8) — tek seçenek tek başına tavan yapmaz
  const magWeights: Record<string, number> = {
    Yetim: 4,
    Dul: 3,
    Engelli: 3,
    Sığınmacı: 3,
    Afetzede: 2,
    'Tutuklu ailesi': 2,
    'Terk edilen': 2,
    Muhtaç: 1,
    'Gelir yetmezliği': 1,
    Öğrenci: 1,
    Diğer: 1,
  }
  let mag = 0
  for (const m of t.magduriyet ?? []) mag += magWeights[m] ?? 1
  if (t.magduriyet_diger?.trim()) mag += 1
  kalemler.magduriyet = clamp(mag, 0, 8)

  // 2) Acil ihtiyaç (max 6) — temel ihtiyaçlar
  const acilWeights: Record<string, number> = {
    Barınma: 2,
    Gıda: 2,
    Sağlık: 2,
    Nakit: 1,
    Yakacak: 1,
    'Sıcak yemek': 1,
    Giyim: 1,
    'Ev eşyası': 1,
    Eğitim: 0,
    Hukuk: 0,
    Diğer: 1,
  }
  let acil = 0
  for (const a of t.acil_ihtiyac ?? []) acil += acilWeights[a] ?? 0
  if (asStringArray(t.acil_ihtiyac_diger).length) acil += 1
  kalemler.acil_ihtiyac = clamp(acil, 0, 6)

  // 3) Yardım kurumları (max 3)
  const kurumlar = t.yardim_kurumlari ?? []
  if (kurumlar.length === 0 || hasArr(kurumlar, 'Yok')) kalemler.yardim_kurum = 3
  else if (kurumlar.length === 1) kalemler.yardim_kurum = 1
  else kalemler.yardim_kurum = 0

  // 4) Yardım türleri (max 2)
  const turler = t.yardim_turleri ?? []
  if (turler.length === 0 || hasArr(turler, 'Yok')) kalemler.yardim_tur = 2
  else kalemler.yardim_tur = 0

  // 5) Mal varlığı (max 4)
  const mallar = t.mal_varligi ?? []
  if (mallar.length === 0 || hasArr(mallar, 'Yok')) kalemler.mal_varligi = 4
  else if (hasArr(mallar, 'Araba') || hasArr(mallar, 'Yazlık') || hasArr(mallar, 'Daire')) {
    kalemler.mal_varligi = 0
  } else kalemler.mal_varligi = 1

  // 6) Eksik eşya — temel ihtiyaçlar (max 6)
  const esyaWeights: Record<string, number> = {
    Yatak: 2,
    'Fırın / Ocak': 2,
    Buzdolabı: 2,
    'Çamaşır makinesi': 1,
    'Koltuk takımı': 1,
    Çekyat: 1,
    Dolap: 1,
    Halı: 0,
    Şofben: 1,
    Ütü: 0,
    Televizyon: 0,
    'Elektrikli süpürge': 0,
    'Bulaşık makinesi': 0,
    Bilgisayar: 0,
    Klima: 0,
    Diğer: 1,
  }
  let esya = 0
  const esyalar = t.ev_esyalari ?? []
  if (hasArr(esyalar, 'Yok')) {
    kalemler.eksik_esya = 0
  } else {
    for (const e of esyalar) esya += esyaWeights[e] ?? 0
    if (asStringArray(t.ev_esyalari_diger).length) esya += 1
    kalemler.eksik_esya = clamp(esya, 0, 6)
  }

  // 7) Mülkiyet + kira + problem (max 7)
  const mulk = (t.ev_mulkiyet ?? '').trim()
  let mulkSkor = 0
  if (mulk === 'Sığınma') mulkSkor = 4
  else if (mulk === 'Kira') mulkSkor = 3
  else if (mulk === 'Tahsis edilmiş') mulkSkor = 2
  else if (mulk === 'Lojman' || mulk === 'Diğer') mulkSkor = 1
  else mulkSkor = 0
  const kira = Number(t.kira_tutari) || 0
  if (mulk === 'Kira') {
    if (kira >= 15000) mulkSkor += 2
    else if (kira >= 10000) mulkSkor += 1
  }
  if (t.kira_ev_problemi) mulkSkor += 2
  kalemler.ev_mulkiyet = clamp(mulkSkor, 0, 7)

  // 8) Ev tipi (max 3)
  const tip = (t.ev_tipi ?? '').trim()
  if (tip === 'Harabe' || tip === 'Baraka') kalemler.ev_tipi = 3
  else if (tip === 'Gecekondu') kalemler.ev_tipi = 2
  else if (tip === 'Dükkan') kalemler.ev_tipi = 1
  else kalemler.ev_tipi = 0

  // 9) Fiziki durum (max 3)
  const durum = t.ev_durum ?? []
  if (hasArr(durum, 'Hasarlı')) kalemler.ev_durum = 3
  else if (hasArr(durum, 'Orta hasarlı') || hasArr(durum, 'Geçici')) kalemler.ev_durum = 2
  else if (hasArr(durum, 'Diğer')) kalemler.ev_durum = 1
  else kalemler.ev_durum = 0

  // 10) Özellikler (max 3)
  const oz = t.ev_ozellik ?? []
  let ozSkor = 0
  if (hasArr(oz, 'Nemli') || hasArr(oz, 'Rutubetli')) ozSkor += 1
  if (hasArr(oz, 'Bakımsız') || hasArr(oz, 'Mutfaksız')) ozSkor += 1
  if (hasArr(oz, 'Sobalı') || hasArr(oz, 'Eski yapı')) ozSkor += 1
  kalemler.ev_ozellik = clamp(ozSkor, 0, 3)

  // 11) Net bakiye (max 6) — yalnız ciddi açık
  const gelirRec = { ...emptyGelir(), ...(t.gelir as GelirDurumu | undefined) }
  const giderRec = { ...emptyGider(), ...(t.gider as GiderDurumu | undefined) }
  const net = netBakiye(gelirRec, giderRec, t.kira_tutari)
  const toplamGelir = sumRecord(gelirRec)
  if (net < -15000) kalemler.net_bakiye = 6
  else if (net < -8000) kalemler.net_bakiye = 4
  else if (net < -3000) kalemler.net_bakiye = 2
  else if (toplamGelir <= 0 && net <= 0) kalemler.net_bakiye = 3
  else kalemler.net_bakiye = 0

  // 12) Sağlık (max 5) — ağır hastalık / müdahale
  const saglikWeights: Record<string, number> = {
    Kanser: 3,
    'Böbrek yetmezliği': 3,
    Diyaliz: 3,
    Yatalak: 3,
    Engelli: 2,
    Kalp: 2,
    Tüberküloz: 2,
    Şeker: 1,
    Astım: 1,
    'Hepatit B': 1,
    'Hepatit C': 1,
    'Hepatit D': 1,
    Diğer: 1,
  }
  let sag = 0
  for (const s of t.saglik_durumlari ?? []) sag += saglikWeights[s] ?? 0
  const hastaSayisi = Number(t.devamli_hasta_sayisi ?? t.kronik_hasta_sayisi ?? 0) || 0
  if (hastaSayisi >= 3) sag += 2
  else if (hastaSayisi >= 1) sag += 1
  if (t.tibbi_cihaz_gerekli) sag += 1
  if (t.tibbi_mudahale_gerekli) sag += 2
  if ((t.hastalar ?? []).some((h) => h.engelli)) sag += 1
  kalemler.saglik = clamp(sag, 0, 5)

  const skor = clamp(
    Object.values(kalemler).reduce((a, x) => a + x, 0),
    0,
    65,
  )
  return { skor: round1(skor), kalemler }
}

export function computeIhtiyacSkoru(
  basvuru: BasvuruLike,
  tespit: TespitLike,
): IhtiyacSkorSonuc {
  const b = scoreBasvuru(basvuru)
  const hasTespit = Boolean(tespit)
  const t = hasTespit ? scoreTespit(tespit) : null

  const basvuruSkoru = b.skor
  const tespitSkoru = t ? t.skor : null
  const nihaiSkor =
    tespitSkoru != null ? clamp(basvuruSkoru + tespitSkoru, 0, 100) : null

  return {
    basvuruSkoru,
    tespitSkoru,
    nihaiSkor,
    detay: {
      surum: IHTIYAC_SKOR_SURUM,
      basvuru: basvuruSkoru,
      tespit: tespitSkoru,
      toplam: nihaiSkor,
      kalemler: {
        ...Object.fromEntries(Object.entries(b.kalemler).map(([k, v]) => [`b_${k}`, v])),
        ...(t
          ? Object.fromEntries(Object.entries(t.kalemler).map(([k, v]) => [`t_${k}`, v]))
          : {}),
      },
    },
  }
}

/*
 * وَفِي أَمْوَالِهِمْ حَقٌّ لِّلسَّائِلِ وَالْمَحْرُومِ
 * "Onların mallarında muhtaç ve yoksul için bir hak vardır." (Zâriyât 51/19)
 */
