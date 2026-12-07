/** Public site sabitleri */

export const SITE_NAME = 'Balıkesir Umut Kervanı'
export const SITE_LEGAL_NAME =
  'Umut Kervanı İnsani Yardım ve Eğitim Kültür Derneği · Balıkesir'
export const SITE_TAGLINE = 'İnsani yardım · Dayanışma · Balıkesir'

/** Logolar: `public/logo.png` (açık mod + favicon) ve `public/logo-dark.png` (koyu mod). */
export const SITE_LOGO_SRC = `${import.meta.env.BASE_URL}logo.png`
export const SITE_LOGO_DARK_SRC = `${import.meta.env.BASE_URL}logo-dark.png`

/** Duyuru görsel alanı: 16:10 — önerilen hazırlık boyutu */
export const DUYURU_IMAGE_ASPECT = '16 / 10'
export const DUYURU_IMAGE_HINT = 'Önerilen: 1600×1000 px (16:10). JPG/PNG/WEBP · en fazla 10 MB'
export const DUYURU_MAX_COUNT = 10
export const DUYURU_PREVIEW_COUNT = 4
export const DUYURU_MAX_IMAGES = 8

export type SiteDuyuru = {
  id: string
  baslik: string
  metin: string
  gorsel_urls: string[]
  link_url: string | null
  /** Gösterilecek tarih (ISO yyyy-mm-dd); null = gösterme */
  duyuru_tarihi: string | null
  sira: number
  yayinda: boolean
  created_at?: string
}

/** Tablo yokken / boşken örnek duyurular */
export const SAMPLE_DUYURULAR: SiteDuyuru[] = [
  {
    id: 'sample-1',
    baslik: 'Kış yardımı kampanyası başladı',
    metin:
      'Soğuk günlerde ihtiyaç sahibi ailelere yakacak, gıda ve giysi desteği sunmaya devam ediyoruz.',
    gorsel_urls: [],
    link_url: null,
    duyuru_tarihi: '2026-11-28',
    sira: 3,
    yayinda: true,
    created_at: '2026-11-28T10:00:00Z',
  },
  {
    id: 'sample-2',
    baslik: 'Haftalık istişare toplantısı',
    metin:
      'Balıkesir ekibi yardım süreçlerini istişare etmek üzere haftalık toplantısını gerçekleştirecektir.',
    gorsel_urls: [],
    link_url: null,
    duyuru_tarihi: null,
    sira: 2,
    yayinda: true,
    created_at: '2026-11-20T10:00:00Z',
  },
  {
    id: 'sample-3',
    baslik: 'Muhtaç başvuru formu açık',
    metin: 'Yardım talebinizi çevrimiçi form ile iletebilirsiniz; ekibimiz inceler.',
    gorsel_urls: [],
    link_url: '/#/basvuru',
    duyuru_tarihi: '2026-11-10',
    sira: 1,
    yayinda: true,
    created_at: '2026-11-10T10:00:00Z',
  },
]

export const BAGIS_PLACEHOLDER = {
  hesapAdi: 'BALIKESİR UMUT KERVANI EĞİTİM KÜLTÜR YARDIMLAŞMA VE DAYANIŞMA DERNEĞİ',
  bankaAdi: 'Vakıf Katılım Bankası',
  iban: 'TR59 0021 0000 0010 7748 3000 01',
}

export const ILETISIM = {
  telefon: '0551 170 25 88',
  email: 'balikesirumutkervani@gmail.com',
  adresSatir: 'Ali Hikmet Paşa, İmam Hatip Cd. 11A, 10020 Karesi / Balıkesir',
  mapsLink: 'https://maps.app.goo.gl/vMzAnnygfGk2XpZv5',
  mapEmbedUrl: 'https://www.google.com/maps?q=39.6565015,27.8888255&z=17&hl=tr&output=embed',
  sosyal: [
    {
      id: 'instagram' as const,
      label: 'Instagram',
      handle: 'balikesirumutkervani',
      href: 'https://www.instagram.com/balikesirumutkervani',
    },
    {
      id: 'x' as const,
      label: 'X (Twitter)',
      handle: 'balikesirumutkervani',
      href: 'https://x.com/balikesirumutkervani',
    },
  ],
}

/*
 * فَاسْتَبِقُوا الْخَيْرَاتِ
 */
