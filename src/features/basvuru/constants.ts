/** 1. form (Muhtaç Başvuru) sabit seçenekleri */

export const CINSIYET_OPTIONS = ['Bay', 'Bayan'] as const

export const SOSYAL_GUVENCE_OPTIONS = [
  'Yeşilkart',
  'SGK',
  'Bağkur',
  'M.Emekli',
  'Emekli Sandığı',
  'Yok',
  'Diğer',
] as const

/**
 * Form doldurulduktan sonra belgelerin gönderileceği dernek hattı.
 * Gerçek numarayı buraya yazın (başvuru formunda görünür).
 */
export const BELGE_ILETISIM_TELEFON = '0551 170 25 88'

export const ISTENEN_BELGELER = [
  {
    title: 'Başvuru Sahibinin Kimlik Fotokopisi',
    hint: 'Yabancı ise tüm aile bireylerinin kimlik fotokopisi',
  },
  {
    title: 'İkametgah + Aile Tablosu',
    hint: null,
  },
  {
    title: 'Özel Belge (Özürlü, Öğrenci, Tutuklu Ailesi, Rapor) Vb.',
    hint: null,
  },
] as const

export const BEYAN_METNI =
  'Balıkesir Umut Kervanı İnsani Yardım ve Eğitim Kültür Derneğine yaptığım iş bu başvuruda fakir ve yardıma muhtaç olduğumuzu beyan eder, beyan edilen tüm bilgilerin doğru olduğunu, bunların doğruluğunun tespiti için Dernek hakkımda her türlü araştırmayı yapmasına, gerekirse bize ait yerlere girmesine, Dernek Amacı doğrultusunda bizlere ait çekilen fotoğraf ve videoların derneğin sitesinde, yazılı ve görsel medyada kullanılmasına muvafakat ettiğimi, bilgilerin yanlış çıkması halinde tüm sorumluluğun tarafıma ait olacağını peşinen kabul ve beyan ederim.'

export const OTURDUGU_EV_OPTIONS = [
  'Kendisinin',
  'Kira',
  'Lojman',
  'Sığınma',
  'Tahsis Edilmiş',
  'Diğer',
] as const

/** Ana sayfa kayıt kutusu durumları */
export const VAKA_DURUM_OPTIONS = [
  {
    value: 'incelenecek',
    title: 'İncelenecek',
    hint: '1. form geldi — ekip karar verir',
  },
  {
    value: 'ziyaret_edilecek',
    title: 'Ziyaret edilecek',
    hint: 'Ev ziyareti planlandı',
  },
  {
    value: 'ziyaret_edildi',
    title: 'Ziyaret edildi',
    hint: '2. form kaydıyla otomatik',
  },
  {
    value: 'ret',
    title: 'Ret',
    hint: 'Başvuru reddedildi',
  },
] as const

export type VakaDurum = (typeof VAKA_DURUM_OPTIONS)[number]['value']
