/** Supabase tabloları için TypeScript tipleri */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type VakaDurum = 'incelenecek' | 'ziyaret_edilecek' | 'ziyaret_edildi' | 'ret'

/** Ana sayfa — aile / ihtiyaç sahibi kutusu */
export interface Vaka {
  id: string
  kayit_no: string | null
  adi_soyadi: string
  tc_kimlik: string
  telefon: string | null
  mahalle: string | null
  durum: VakaDurum
  durum_notu: string | null
  /** 1. formdan hesaplanan ihtiyaç puanı (0–35); panel içi */
  basvuru_ihtiyac_skoru?: number | null
  /** 1.+2. form birleşik nihai puan (0–100); yalnız her iki form doluysa */
  ihtiyac_skoru?: number | null
  ihtiyac_skoru_detay?: Json | null
  created_at: string
  updated_at: string
}

export type VakaUpdate = Partial<Pick<Vaka, 'durum' | 'durum_notu' | 'adi_soyadi' | 'telefon' | 'mahalle'>>

/** 1. form — bakmakla yükümlü satırı */
export interface BakmaklaYukumluKaydi {
  adi_soyadi: string
  yakinlik: string
  cinsiyet: string
  yas: string
  medeni_hali: string
  tahsili: string
  saglik_durumu: string
}

/** 1. form — diğer çalışan fert (anne/baba dışı) */
export interface DigerFertKaydi {
  calisiyor: boolean | null
  isi: string
  aylik_gelir: number | null
}

/** 1. form — Muhtaç Başvuru Formu */
export interface BasvuruFormu {
  id: string
  vaka_id: string
  dilekce: string | null
  tc_kimlik: string
  adi: string
  soyadi: string
  cinsiyet: string | null
  dogum_yeri: string | null
  dogum_tarihi: string | null
  medeni_hali: string | null
  esinin_adi: string | null
  esinin_tc: string | null
  uyrugu: string | null
  aile_nufusu: number | null
  kan_grubu: string | null
  esi_hayatta: boolean | null
  es_olum_tarihi: string | null
  es_olum_nedeni: string | null
  ulke: string | null
  il: string | null
  ilce: string | null
  mahalle: string | null
  cadde: string | null
  sokak: string | null
  blok_apt: string | null
  dis_kapi: string | null
  daire_no: string | null
  telefon: string | null
  cep: string | null
  email: string | null
  sosyal_guvence: string[]
  oturdugu_ev: string | null
  oturdugu_ev_diger: string | null
  kira_tutari: number | null
  calisan_fert_sayisi: number | null
  anne_baba_birlikte: boolean | null
  baba_calisiyor: boolean | null
  baba_isi: string | null
  baba_aylik_gelir: number | null
  anne_calisiyor: boolean | null
  anne_isi: string | null
  anne_aylik_gelir: number | null
  diger_fertler: DigerFertKaydi[]
  bakmakla_yukumlu: BakmaklaYukumluKaydi[]
  beyan_onay: boolean
  basvuru_tarihi: string | null
  created_at: string
  updated_at: string
}

/** RPC submit_muhtac_basvuru payload (id/tarihler olmadan) */
export type BasvuruSubmitPayload = {
  dilekce?: string
  tc_kimlik?: string
  adi: string
  soyadi: string
  cinsiyet?: string
  dogum_yeri?: string
  dogum_tarihi?: string
  medeni_hali?: string
  esinin_adi?: string
  esinin_tc?: string
  uyrugu?: string
  aile_nufusu?: number | null
  kan_grubu?: string
  esi_hayatta?: boolean | null
  es_olum_tarihi?: string
  es_olum_nedeni?: string
  ulke?: string
  il?: string
  ilce?: string
  mahalle?: string
  cadde?: string
  sokak?: string
  blok_apt?: string
  dis_kapi?: string
  daire_no?: string
  telefon?: string
  cep?: string
  email?: string
  sosyal_guvence?: string[]
  oturdugu_ev?: string
  oturdugu_ev_diger?: string
  kira_tutari?: number | null
  calisan_fert_sayisi?: number | null
  anne_baba_birlikte?: boolean | null
  baba_calisiyor?: boolean | null
  baba_isi?: string
  baba_aylik_gelir?: number | null
  anne_calisiyor?: boolean | null
  anne_isi?: string
  anne_aylik_gelir?: number | null
  diger_fertler?: DigerFertKaydi[]
  bakmakla_yukumlu?: BakmaklaYukumluKaydi[]
  beyan_onay: boolean
  basvuru_tarihi?: string
}

export interface GelirDurumu {
  dul_maasi: number
  yasli_maasi: number
  engelli_maasi: number
  ozurlu_maasi: number
  issizlik_maasi: number
  cocuk_yardimi: number
  bakici_ucreti: number
  emekli_maasi: number
  nafaka: number
  kira_geliri: number
  maas_ucret: number
  diger_gelir: number
}

export interface GiderDurumu {
  kira: number
  faturalar: number
  okul_gideri: number
  gida: number
  giyim: number
  saglik_gideri: number
  diger_gider: number
}

export interface HastaKaydi {
  adi: string
  aciklama: string
  engelli: boolean
  engel_yuzdesi: number | null
}

export interface GiyimBedenKaydi {
  ayakkabi_no: string
  beden: string
}

/** 2. form — ev ziyareti / ekip tespiti */
export interface TespitFormu {
  id: string
  vaka_id: string | null
  kayit_no: string | null
  tc_kimlik: string
  adi_soyadi: string
  mahalle: string | null
  gorusulen_kisi: string | null
  gorusulen_yakinlik: string | null
  telefon: string | null
  adres_durumu: string | null
  magduriyet: string[]
  magduriyet_diger: string | null
  acil_ihtiyac: string[]
  acil_ihtiyac_diger: string[]
  giyim_bedenleri: GiyimBedenKaydi[]
  yardim_kurumlari: string[]
  yardim_stk_adi: string | null
  yardim_kurumlari_diger: string[]
  yardim_turleri: string[]
  yardim_turleri_diger: string[]
  mal_varligi: string[]
  mal_varligi_diger: string[]
  ev_esyalari: string[]
  ev_esyalari_diger: string[]
  ev_mulkiyet: string | null
  ev_mulkiyet_diger: string | null
  kira_tutari: number | null
  kira_ev_problemi: boolean
  ev_durum: string[]
  ev_durum_diger: string | null
  ev_tipi: string | null
  ev_tipi_diger: string | null
  ev_ozellik: string[]
  ev_ozellik_diger: string[]
  oda_sayisi: string | null
  gelir: GelirDurumu
  gider: GiderDurumu
  saglik_durumlari: string[]
  saglik_diger: string[]
  hastalar: HastaKaydi[]
  devamli_hasta_sayisi: number | null
  hasta_adi: string | null
  saglik_aciklama: string | null
  tibbi_cihaz_gerekli: boolean
  tibbi_mudahale_gerekli: boolean
  engel_yuzdesi: number | null
  kronik_hasta_sayisi: number | null
  dusunceler: string | null
  aciliyet: number
  vakif_gorevlisi: string | null
  tespit_tarihi: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export type TespitFormuInsert = Omit<TespitFormu, 'id' | 'created_at' | 'updated_at'> & {
  id?: string
  created_at?: string
  updated_at?: string
}

export type TespitFormuUpdate = Partial<TespitFormuInsert>

export type Database = {
  public: {
    Tables: {
      vakalar: {
        Row: Vaka
        Insert: Partial<Vaka> & { adi_soyadi?: string }
        Update: VakaUpdate
        Relationships: []
      }
      basvuru_formlari: {
        Row: BasvuruFormu
        Insert: Partial<BasvuruFormu>
        Update: Partial<BasvuruFormu>
        Relationships: []
      }
      tespit_formlari: {
        Row: TespitFormu
        Insert: TespitFormuInsert
        Update: TespitFormuUpdate
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      submit_muhtac_basvuru: {
        Args: { p: Json }
        Returns: Json
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}

export type StokBirim =
  | 'adet'
  | 'kg'
  | 'litre'
  | 'paket'
  | 'koli'
  | 'cuval'
  | 'takim'
  | 'tl'

export type StokUrunu = {
  id: string
  urun_adi: string
  adet: number
  birim: StokBirim
  ek_bilgi: string | null
  created_at: string
  updated_at: string
}

export type BagisSiklik =
  | 'haftalik'
  | 'iki_haftada_bir'
  | 'uc_haftada_bir'
  | 'ayda_bir'
  | 'iki_ayda_bir'
  | 'uc_ayda_bir'
  | 'alti_ayda_bir'
  | 'yilda_bir'
  | 'karisik'

export type BagisOdemeKaydi = {
  tarih: string
  tutar: number
}

export type Bagisci = {
  id: string
  isim: string
  soyisim: string
  telefon: string | null
  vekalet_isim: string
  vekalet_telefon: string
  tutar: number
  siklik: BagisSiklik
  ek_not: string | null
  odeme_tarihleri: BagisOdemeKaydi[]
  toplam_bagis: number
  created_at: string
  updated_at: string
}

/*
 * وَفِي أَمْوَالِهِمْ حَقٌّ لِّلسَّائِلِ وَالْمَحْرُومِ
 * "Onların mallarında isteyen ve yoksul için bir hak vardır." (Zâriyât 51/19)
 */
