import type {
  BakmaklaYukumluKaydi,
  BasvuruSubmitPayload,
  DigerFertKaydi,
} from '../../types/database'

export function emptyBakmakla(): BakmaklaYukumluKaydi {
  return {
    adi_soyadi: '',
    yakinlik: '',
    cinsiyet: '',
    yas: '',
    medeni_hali: '',
    tahsili: '',
    saglik_durumu: '',
  }
}

export function emptyDigerFert(): DigerFertKaydi {
  return {
    calisiyor: null,
    isi: '',
    aylik_gelir: null,
  }
}

/** Herkese açık 1. form boş şablon */
export function emptyBasvuruForm(): BasvuruSubmitPayload {
  return {
    dilekce: '',
    tc_kimlik: '',
    adi: '',
    soyadi: '',
    cinsiyet: '',
    dogum_yeri: '',
    dogum_tarihi: '',
    medeni_hali: '',
    esinin_adi: '',
    esinin_tc: '',
    uyrugu: '',
    aile_nufusu: null,
    kan_grubu: '',
    esi_hayatta: null,
    es_olum_tarihi: '',
    es_olum_nedeni: '',
    ulke: 'Türkiye',
    il: 'Balıkesir',
    ilce: '',
    mahalle: '',
    cadde: '',
    sokak: '',
    blok_apt: '',
    dis_kapi: '',
    daire_no: '',
    telefon: '',
    cep: '',
    email: '',
    sosyal_guvence: [],
    oturdugu_ev: '',
    oturdugu_ev_diger: '',
    kira_tutari: null,
    calisan_fert_sayisi: null,
    anne_baba_birlikte: null,
    baba_calisiyor: null,
    baba_isi: '',
    baba_aylik_gelir: null,
    anne_calisiyor: null,
    anne_isi: '',
    anne_aylik_gelir: null,
    diger_fertler: [],
    bakmakla_yukumlu: [],
    beyan_onay: false,
    basvuru_tarihi: new Date().toISOString().slice(0, 10),
  }
}

/*
 * وَأَحْسِنُوا ۛ إِنَّ اللَّهَ يُحِبُّ الْمُحْسِنِينَ
 * "İyilik edin. Şüphesiz Allah iyilik edenleri sever." (Bakara 2/195)
 */
