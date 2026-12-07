<div align="center">
  <!-- TODO: Logo — Imgur linkini güncelle -->
  <img src="https://i.imgur.com/UK_LOGO_REPLACE.png" alt="Umut Kervanı Logo" width="200"/>
</div>

# Umut Kervanı Panel
## _Balıkesir Umut Kervanı — Muhtaç Tespit ve Kayıt Yönetimi_

Umut Kervanı Panel, **iki formlu** yardım sürecini yönetir: ihtiyaç sahibinin doldurduğu herkese açık **Muhtaç Başvuru** (1. form) ve ekibin ev ziyaretinde doldurduğu **tespit formu** (2. form). Her aile ana sayfada bir **kayıt kutusu** olarak görünür; durum ve (varsa) aciliyet ile filtrelenir.

[![Frontend](https://img.shields.io/badge/Frontend-React%20%2B%20TypeScript-61dafb?style=for-the-badge&logo=react&logoColor=white)](#teknoloji-yığını)
[![Backend](https://img.shields.io/badge/Backend-Supabase%20(BaaS)-3ecf8e?style=for-the-badge&logo=supabase&logoColor=white)](#neden-ayrı-backend-yok--supabase-nasıl-çalışır)
[![Database](https://img.shields.io/badge/Database-PostgreSQL-4169e1?style=for-the-badge&logo=postgresql&logoColor=white)](#neden-ayrı-backend-yok--supabase-nasıl-çalışır)
[![Build](https://img.shields.io/badge/Build-Vite-646cff?style=for-the-badge&logo=vite&logoColor=white)](#teknoloji-yığını)

> İsteğe bağlı derin geliştirici turu (dosya dosya): [`GELISTIRICI.md`](./GELISTIRICI.md) — GitHub’a koymak zorunda değilsiniz; bu README tek başına yeterlidir.

---

## Ekran görüntüleri

> Imgur’a yükledikten sonra aşağıdaki `src` linklerini güncellemeniz yeterli.

### Giriş

<img src="https://i.imgur.com/UK_SHOT_LOGIN.png" alt="Giriş ekranı" width="600"/>

### Anasayfa (kayıt listesi)

<img src="https://i.imgur.com/UK_SHOT_LIST.png" alt="Anasayfa — kayıt listesi" width="600"/>

### Kayıt detayı

<img src="https://i.imgur.com/UK_SHOT_DETAIL.png" alt="Kayıt detayı" width="600"/>

### Yeni / düzenle formu

<img src="https://i.imgur.com/UK_SHOT_FORM.png" alt="Form" width="600"/>

### Mobil

<img src="https://i.imgur.com/UK_SHOT_MOBILE.png" alt="Mobil görünüm" width="320"/>

---

## İçindekiler

1. [Ne yapar?](#ne-yapar)
2. [Neden ayrı backend yok? / Supabase nasıl çalışır?](#neden-ayrı-backend-yok--supabase-nasıl-çalışır)
3. [Mimari (büyük resim)](#mimari-büyük-resim)
4. [Teknoloji yığını](#teknoloji-yığını)
5. [Gereksinimler](#gereksinimler)
6. [Kurulum (sıfırdan)](#kurulum-sıfırdan)
7. [Scriptler](#scriptler)
8. [Klasör yapısı](#klasör-yapısı)
9. [Rotalar ve sayfa akışları](#rotalar-ve-sayfa-akışları)
10. [Liste: arama ve sıralama](#liste-arama-ve-sıralama)
11. [PDF, form taslağı, oturum](#pdf-form-taslağı-oturum)
12. [Kim hangi veriyi görür? (RLS)](#kim-hangi-veriyi-görür-rls)
13. [Domain kuralları](#domain-kuralları)
14. [Supabase’e nasıl istek atılır?](#supabasee-nasıl-istek-atılır)
15. [Güvenlik](#güvenlik)
16. [Örnek veri](#örnek-veri)
17. [GitHub’a yükleme](#githuba-yükleme)
18. [GitHub + canlı site (Pages)](#github--canlı-site-pages)  
    *(push → Actions → Pages; `git status` sadece değişenleri listeler)*
19. [Sık hatalar](#sık-hatalar)
20. [Nereye bakarak geliştiririm?](#nereye-bakarak-geliştiririm)
21. [İletişim](#iletişim)

---

## Ne yapar?

| Özellik | Açıklama |
|--------|---------|
| **Genel site** | `/#/` — banner, duyurular (çoklu görsel + carousel), bağış (hesap adı, banka adı, IBAN), iletişim & sosyal medya, başvuru bilgisi; dil TR/EN/AR/FA/UZ; SEO + JSON-LD + `robots.txt` + `sitemap.xml`; footer’dan **SSS** (`/#/sss`) |
| **1. form (herkese açık)** | Muhtaç Başvuru — `/#/basvuru`, giriş yok, zorunlu alan kontrolü + taslak |
| **2. form (ekip)** | Ev ziyareti tespiti — `/panel/kayit/yeni`, `/panel/kayit/:no/tespit/yeni`, `/panel/kayit/:no/tespit/duzenle`; oturum kullanıcısından otomatik **Vakıf Görevlisi** (düzeltilebilir); 1. form ↔ 2. form 6 ortak alan senkronu |
| **Panel** | `/#/panel` — kayıt kutuları, 2 kutulu filtreleme (hızlı arama/durum/aciliyet + detaylı çekmece filtreleme & sıralama) |
| **Stok Takip** | `/#/panel/stok` — yardım kalemleri, birimler (`adet`, `kg`, `litre`, `paket`, `koli`, `cuval`, `takim`, `tl`), giriş/çıkış hareketleri |
| **Bağışçılarımız** | `/#/panel/bagiscilar` — düzenli/düzensiz bağışçı takibi; zorunlu **vekalet kişi** isim + telefon; son 5 ödeme geçmişi, `toplam_bagis`, geciken/ödeyen/hiç ödemeyen filtreleri |
| **Duyurular** | `/#/panel/duyurular` — CRUD, sıra, isteğe bağlı tarih, Storage `site-media`, görsel sıkıştırma |
| **SSS** | `/#/sss` — PWA olarak yükleme rehberi + geliştirici iletişim bağlantısı |
| **Acil 2. form** | Mobil **+** / PC **Yeni Kayıt** → kayınca aynı kayıt no ile boş 1. form (`boş` + tel `5555555555`) |
| Durum akışı | 1. form detayında **tüm durumlar elle**; 2. form **ilk kayıtta** otomatik Ziyaret edildi (düzenlemede durum değişmez) |
| Filtreler & Liste PDF | Hızlı filtre (arama, 1. form durum, aciliyet) + Detaylı filtre (mağduriyet, acil ihtiyaç, giyim, eksik eşya, mülkiyet/kira, sağlık, özel durumlar); **Yetim Listesi PDF** ve **Kira & Ev Problemi Listesi PDF** (kişisel bilgileri gizle seçenekli); **İhtiyaç puanı (0–100)** ile sıralama |
| **İhtiyaç puanı** | `SETUP.sql` sütunları: `basvuru_ihtiyac_skoru` (0–35), `ihtiyac_skoru` (0–100), `ihtiyac_skoru_detay` (jsonb). 1. form max 35 + 2. form max 65; nihai skor yalnız her iki form doluysa; panel kartında ayrı rozet tasarımı; başvuran görmez |
| Liste kutusu | Renk: ret / durum veya aciliyet · **2. form yoksa sağ üst turuncu üçgen** · puan rozeti · dilekçe (yeşil) · düşünceler (altın) |
| Telefon | Tam `5XXXXXXXXX`; mükerrer engeli arşivde; yer tutucu `5555555555` mükerrer serbest |
| Form taslağı | Acil / `?vaka=` / düzenleme: `localStorage`; İptal/Sil 1. basış temizler, 2. basış çıkar + toast |
| Kayıt silme | `/panel/kayit/:no` **Kaydı sil** → cascade; 2. form detayında sil yok |
| Giriş / çıkış | Site: **Yönetici Giriş** → `/#/giris` → panel; çıkış **ana siteye** (`/#/`); girişliyken site header’da Panel + Çıkış |
| PDF / gizle | Saha matbu A4 form taslağında kutucuklu 1. form ve 2. form PDF; maske → isim kısmi, TC/tel/adres vb. `****` |
| Tema | Açık / koyu (site sticky bar + panel + giriş ekranı) |

### İki form akışı

```
/#/basvuru → ihtiyaç sahibi 1. formu doldurur (telefon 5XXXXXXXXX)
        ↓
Panel kayıt kutusu açılır (durum: İncelenecek) — otomatik
        ↓
Ekip elle durum değiştirir → İncelenecek ↔ Ziyaret edilecek ↔ Ret
        ↓
Ziyarette 2. form (/#/panel/kayit/yeni?vaka=…)  VEYA  acil: Yeni Kayıt / + (1. form otomatik boş)
        ↓
Kaydedilince durum otomatik → Ziyaret edildi
        ↓
/#/panel/kayit/:no → özet + rozetler · /basvuru · /tespit
```

**Canlı başvuru linki (önerilen):**  
`https://osmandemir2533.github.io/umutkervani/#/basvuru`  
Lokal: `http://localhost:5173/#/basvuru`

---

## Neden ayrı backend yok? / Supabase nasıl çalışır?

Bu repo **yalnızca frontend** (React + Vite) içerir. Klasik bir Express / .NET API klasörü **yok**. Veri ve kimlik işleri **Supabase** (BaaS — Backend as a Service) üzerinden yürür.

```
GitHub / Vercel / Netlify  →  sadece statik frontend (HTML/JS/CSS)
                │
                │  HTTPS + JWT
                ▼
           Supabase Cloud
           ├─ Auth (giriş / oturum)
           └─ PostgreSQL + RLS
                ├─ vakalar
                ├─ basvuru_formlari   (1. form)
                └─ tespit_formlari    (2. form)
```

| Soru | Kısa cevap |
|------|------------|
| GitHub neden “sadece front”a uygun? | Repoda API sunucusu yok; `npm run build` → `dist/` statik dosya. |
| Backend olmadan veri? | `@supabase/supabase-js` → Supabase HTTPS. |
| Herkese açık form nasıl? | `submit_muhtac_basvuru` RPC — anon çalıştırır; tabloları doğrudan okuyamaz. |
| Ekip paneli? | Auth + RLS; tüm vakaları görür. |

Özet: **GitHub’daki kod = arayüz.** Veritabanı ve auth **Supabase bulutunda** yaşar; yerel backend process’i çalıştırmanız gerekmez.

---

## Mimari (büyük resim)

```
Herkese açık:  /#/basvuru  →  rpc submit_muhtac_basvuru  →  vaka + 1.form
Ekip paneli:   /#/giris    →  JWT  →  vakalar / basvuru / tespit CRUD
```

| Tablo | Rol |
|-------|-----|
| `vakalar` | Ana sayfa kutusu + durum |
| `basvuru_formlari` | 1. form (kâğıt Muhtaç Başvuru) |
| `tespit_formlari` | 2. form (ev ziyareti) — `vaka_id` ile bağlı |

Tek şema dosyası: [`supabase/SETUP.sql`](./supabase/SETUP.sql) (DROP + yeniden kurar).

Uygulama girişi (`src/main.tsx`):

```
ThemeProvider → ToastProvider → AuthProvider → App (rotalar)
```

### Geliştirme durumu

- [x] Veritabanı şeması + RPC + RLS (`SETUP.sql`) — telefon normalize + `duplicate_phone`
- [x] TypeScript tipleri / durum sabitleri
- [x] Herkese açık başvuru (`/#/basvuru`) — zorunlu alanlar, beyan, belgeler, telefon formatı
- [x] Genel site `/#/` + panel öneki `/panel` + duyuru paneli (`SITE_DUYURULAR.sql`)
- [x] Panel kayıt kutuları + durum / aciliyet filtreleri; 2. form yoksa köşe üçgen
- [x] Kayıt detayı + 1./2. form detay / düzenle + PDF maske
- [x] Acil 2. form → otomatik boş 1. form (`createPlaceholderVaka.ts`, tel `5555555555`)
- [x] 2. form taslağı (acil / vaka / düzenle) + İptal/Sil iki basış + toast
- [x] Duyuru: çoklu görsel, sıra, tarih, sıkıştırma, Storage silme
- [x] Site i18n + tema; girişliyken Panel/Çıkış; çıkış → ana site
- [x] Örnek veri (`ORNEK_VERI.sql`)

---

## Teknoloji yığını

| Katman | Teknoloji | Rol |
|--------|-----------|-----|
| UI | React 19 + TypeScript | Sayfalar ve bileşenler |
| Build | Vite 8 | `dev` / `build` / `preview` |
| Stil | Tailwind CSS 4 | Utility + `src/index.css` (`--uk-*` değişkenleri) |
| Routing | React Router 7 | URL → sayfa |
| Backend | Supabase | Auth + PostgreSQL + RLS |
| İstemci | `@supabase/supabase-js` | REST / Auth |
| PDF | `jspdf` + `html2canvas` | İstemci tarafı PDF indirme |

---

## Gereksinimler

- **Node.js 20+** (LTS)
- **npm**
- Ücretsiz [Supabase](https://supabase.com) hesabı

---

## Kurulum (sıfırdan)

### 1) Bağımlılıklar

```bash
git clone https://github.com/osmandemir2533/umutKervani.git
cd umutKervani
npm install
```

### 2) Supabase projesi

1. [supabase.com](https://supabase.com) → **New project**
2. Bölge: **Frankfurt (eu-central-1)** (Türkiye’ye yakın)
3. Database şifresini güvenli yerde saklayın

### 3) Veritabanı — SQL sırası (sıfırdan)

Dashboard → **SQL Editor** → her dosyayı **ayrı query** olarak **tamamını** yapıştır → **Run**.  
**Sıra önemli:**

| Sıra | Dosya | Ne yapar? | Not |
|------|--------|-----------|-----|
| **1** | `supabase/SETUP.sql` | `vakalar`, `basvuru_formlari`, `tespit_formlari`, `basvuru_telefonlari`, RPC `submit_muhtac_basvuru` (tel `5555555555` istisnası dahil), tetikleyiciler, RLS | **DROP** edip yeniden kurar — canlıda veri varken körlemesine çalıştırmayın |
| **2** | `supabase/SITE_DUYURULAR.sql` | `site_duyurular` (+ `duyuru_tarihi`, `gorsel_urls`), Storage bucket **`site-media`**, public okuma / auth yazma | Güvenle tekrar çalıştırılabilir (`IF NOT EXISTS` / `ADD COLUMN IF NOT EXISTS`) |
| **3** (isteğe bağlı) | `supabase/ORNEK_VERI.sql` | Örnek kayıt kutuları (`ORNEK-…`, telefon `5XXXXXXXXX`) | Panelden denemek için; tekrar çalışınca örnekler yenilenir |

```text
SETUP.sql  →  SITE_DUYURULAR.sql  →  (isteğe bağlı) ORNEK_VERI.sql
```

**Auth kullanıcısı** (adım 4) olmadan panel duyuru yüklemesi / kayıt yazma çalışmaz; şemayı bu sırayla kurduktan sonra kullanıcı ekleyin.

**Sadece duyuru / Storage güncellemesi** (şema zaten kuruluysa): yalnızca `SITE_DUYURULAR.sql` yeterli.  
**Sadece acil telefon istisnası / RPC yenileme:** güncel `SETUP.sql` içindeki `submit_muhtac_basvuru` bölümünü canlıda dikkatle uygulayın (tam `SETUP` DROP’lar — canlıda tercih etmeyin; gerekirse sadece fonksiyon kısmını çalıştırın).

### 4) Kullanıcı oluşturma

1. **Authentication → Users → Add user**
2. E-posta: `kullaniciadi@gmail.com` (ör. `osmandemir@gmail.com`)
3. Şifre · **Auto Confirm** açık olsun

Panelde girişte sadece `osmandemir` yazılır; uygulama `@gmail.com` ekler (`src/features/auth/username.ts`).

### 5) Ortam değişkenleri

```bash
# Windows
copy .env.example .env

# macOS / Linux
cp .env.example .env
```

`.env` içeriği (Supabase → **Project Settings → API**):

```env
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

| Supabase alanı | `.env` |
|----------------|--------|
| Project URL | `VITE_SUPABASE_URL` |
| `anon` `public` | `VITE_SUPABASE_ANON_KEY` |

**`service_role` key’i asla frontend’e, `.env` örneğine veya GitHub’a koymayın** — RLS’i bypass eder.

`.env` değişince `npm run dev` sürecini durdurup yeniden başlatın (Vite env’i açılışta okur).

### 6) Çalıştırma

```bash
npm run dev
```

Tarayıcı: [http://localhost:5173](http://localhost:5173)

---

## Scriptler

| Komut | Ne yapar? |
|-------|-----------|
| `npm install` | Bağımlılıkları kurar |
| `npm run dev` | Geliştirme sunucusu (hot reload) |
| `npm run build` | `tsc --noEmit` + production bundle → `dist/` |
| `npm run preview` | `dist/` lokal önizleme (`build` sonrası) |

---

## Klasör yapısı

```
umutKervani/
├── public/
├── src/
│   ├── main.tsx / index.css / app/App.tsx
│   ├── features/
│   │   ├── auth/       # Login, AuthContext, ProtectedRoute
│   │   ├── site/       # Genel site + duyuru paneli + i18n
│   │   ├── basvuru/    # 1. form (public + detay + düzenle + PDF)
│   │   ├── vaka/       # Panel kutuları + kayıt detay + durum
│   │   └── tespit/     # 2. form (form, detay, PDF, taslak)
│   ├── shared/         # Layout, utils, tema, toast
│   ├── lib/supabase.ts
│   └── types/database.ts
├── supabase/
│   ├── SETUP.sql           # vakalar + basvuru + tespit + RPC + RLS
│   ├── SITE_DUYURULAR.sql  # duyurular + Storage site-media
│   └── ORNEK_VERI.sql
├── GELISTIRICI.md
└── README.md
```

| Klasör / dosya | Görev |
|----------------|--------|
| `site/*` | Genel site, i18n, duyuru API/CRUD, carousel |
| `public/logo.png` (+ `favicon-48.png`, `favicon-192.png`, `favicon.svg`) | Site logosu + Google/arama için kare favicon’lar |
| `vaka/VakaListPage.tsx` | Kutular + filtre; 2. form yoksa köşe üçgen |
| `tespit/TespitFormPage.tsx` | 2. form yeni/düzenle/acil + taslak + İptal/Sil |
| `tespit/formDraft.ts` | Scoped `localStorage` taslak |
| `shared/utils/createPlaceholderVaka.ts` | Acil kayıtta boş 1. form |
| `shared/utils/compressImage.ts` | Duyuru görseli yüklemeden küçültme |
| `shared/utils/phone.ts` / `kayitPath.ts` | Telefon + URL yardımcıları |
| `supabase/SITE_DUYURULAR.sql` | Duyuru tablosu + Storage politikaları |

---

## Rotalar ve sayfa akışları

| URL | Sayfa | Not |
|-----|--------|-----|
| `/` | Genel site ana sayfa | Banner, duyurular, bağış, iletişim |
| `/sss` | Sıkça sorulan sorular | PWA yükleme + geliştirici linki |
| `/basvuru` | **1. form** Muhtaç Başvuru | Herkese açık, giriş yok |
| `/giris` | Yönetici girişi | → `/panel` |
| `/panel` | Kayıt kutuları (aile listesi) | Durum + aciliyet + ihtiyaç puanı sıralama |
| `/panel/kayit/:kayitNo` | Kayıt detay — özet + rozetler | Durum değiştirme yok (1. forma git) |
| `/panel/kayit/:kayitNo/basvuru` | `1. form — Ad` + durum + PDF | Dört durum elle seçilebilir |
| `/panel/kayit/:kayitNo/basvuru/duzenle` | 1. form düzenle | Korumalı |
| `/panel/kayit/:kayitNo/tespit` | 2. form detayı + PDF | Korumalı |
| `/panel/kayit/:kayitNo/tespit/duzenle` | 2. form düzenle | Korumalı |
| `/panel/kayit/yeni` | 2. form yeni (`?vaka=` veya acil) | Acilde boş 1. form; durum→ziyaret edildi |
| `/panel/duyurular` | Duyurular yönetimi | Korumalı |
| `/panel/stok` | Stok takip | Korumalı |
| `/panel/bagiscilar` | Bağışçılar (+ vekalet kişi) | Korumalı |
| `*` | 404 | |

Eski `/kayit/...`, `/vaka/...`, `/tespit/...` yolları `/panel/...` altına yönlendirilir.

### Panel ana sayfa (kayıt kutuları)

1. `vakalar` + bağlı 1./2. form özeti çekilir  
2. Arama (isim / telefon / TC)  
3. **Başvuru durumu** filtresi (ayrı kart)  
4. **2. form aciliyeti** filtresi (ayrı kart; sadece 2. formu olanlarda anlamlı)  
5. Kutu: isim · tel · kayıt no · mahalle · 1./2. form tik · (varsa) acil ihtiyaç / mağduriyet / eksik eşya  
6. Kutuda durum değiştirme **yok** — tık → `/kayit/:kayitNo` → 1. form detayında durum  

### Durum kuralları (elle / otomatik)

| Durum | Elle (1. form detay) | Otomatik |
|--------|----------------------|----------|
| İncelenecek | Diğer üçüne geçilebilir | 1. form submit |
| Ziyaret edilecek | Diğer üçüne geçilebilir | — |
| Ret | Diğer üçüne geçilebilir | — |
| Ziyaret edildi | Elle seçilebilir | 2. form **ilk** kaydı |

### 1. form (public)

Zorunlu örnekler: ad/soyad, doğum yeri, medeni hali, il/ilçe/mahalle, telefon (`5XXXXXXXXX`), sosyal güvence, oturduğu ev, çalışan fert sayısı, beyan.  
Aynı telefonla ikinci başvuru → RPC `duplicate_phone` (ekrana mesaj).  
Belgeler + `BELGE_ILETISIM_TELEFON` (`basvuru/constants.ts`).  
Panelde: detay (tüm alanlar, boşsa `-`) · düzenle · PDF (kişisel bilgi maskesi).

### 2. form

1. Yeni: `/kayit/yeni?vaka=<uuid>` (kayıttan “2. formu doldur”)  
2. Kaydet → `vaka_id` varsa durum **Ziyaret edildi**  
3. Detay `/kayit/:no/tespit` · PDF (maske) · düzenle  

---

## Liste: arama ve sıralama

### Arama (`listSearch.ts`)

| Alan | Davranış |
|------|----------|
| İsim | Büyük/küçük harf ve boşluk fark etmez |
| Telefon | `+90`, `05…`, boşluk/tire temizlenir; en az 3 hane |
| TC | En az **7** hane |

### Sıralama (ana sayfa)

1. Durum sırası: incelenecek → ziyaret_edilecek → ziyaret_edildi → ret  
2. Aynı durumda `created_at` azalan (en yeni önce)  

2. form aciliyet filtresi seçilirse yalnızca o aciliyete sahip (2. formu olan) kutular kalır.

---

## PDF, form taslağı, oturum

### PDF (Storage yok)

1. ve 2. form detayındaki **PDF indir**, kaydın güncel verisinden tarayıcıda A4 belge üretir (`html2canvas` + `jsPDF`) ve indirir. Sunucuya yazılmaz.

| Form | Dosya | Maske |
|------|--------|--------|
| 1. form | `printBasvuruPdf.ts` | Kişisel bilgi tikı → TC / telefon / adres maskelenir |
| 2. form | `printTespitPdf.ts` | Aynı `maskPersonal` seçeneği |

```
Detay → build…PrintBody({ maskPersonal }) → gizli DOM → canvas → .pdf indir
```

### 2. form taslağı

Kapsam: **acil yeni**, **`?vaka=` ile yeni**, **düzenleme** — hepsi `formDraft.ts` (ayrı anahtarlar).

| Durum | Sonuç |
|-------|--------|
| Yazarken / sekme kapanınca | Taslak `localStorage`’da kalır |
| Geri gelince | Taslak + toast: “Son değişiklikler geri yüklendi…” |
| **Kaydet / Güncelle** | Taslak silinir |
| **İptal / Sil** | 1. basış: temizler · 2. basış: detay / listeye çıkar |

Anahtar öneki: `uk-tespit-form-draft-v2:…` (cihaz / tarayıcı lokal).

### Oturum

- Panel / site **Çıkış**: önce `/#/` sonra `signOut` (giriş ekranına düşmez)  
- Panel header: **Ana web site** + duyurular  
- Site (girişli): masaüstü hesap kutusu; mobilde hamburger’de Panel + Çıkış  
- `persistSession` + `autoRefreshToken`  

---

## Kim hangi veriyi görür? (RLS)

| Rol | Erişim |
|-----|--------|
| **anon** | Tablolara doğrudan yok; sadece `rpc('submit_muhtac_basvuru')` |
| **authenticated** | `vakalar` / `basvuru_formlari` / `tespit_formlari` — tam CRUD (ekip defteri) |

`created_by` 2. formda kim eklediğini tutar; “sadece sahibi görsün” kuralı yoktur.

---

## Domain kuralları

| Konu | Kural |
|------|--------|
| Durum | `incelenecek` \| `ziyaret_edilecek` \| `ziyaret_edildi` \| `ret` — UI: `durumFlow.ts` |
| Elle durum | 1. form detayında dört durum da seçilebilir |
| Ziyaret edildi | 2. form **ilk insert** ile otomatik; sonra elle değiştirilebilir; düzenlemede otomatik yok |
| Kişisel gizle | İsim `Ad S****`; TC/tel/adres/doğum/kan grubu/eş/bakmakla → `****` (`maskPersonal.ts`) |
| Telefon | `5XXXXXXXXX`; arşiv tablosu `basvuru_telefonlari` (silinse de kalır) → `duplicate_phone` |
| Kayıt silme | Vaka sil → basvuru + tespit cascade; telefon BEFORE DELETE ile arşivlenir |
| Aciliyet (2. form) | `0` Belirlenecek … `7` Tek seferlik |
| Kayıt no | `YYYYMMDD-HHMMSS`; URL slug olarak kullanılır |
| 1. form telefon | Tek alan; DB’de `telefon` (+ uyumluluk için `cep`) |
| Diğer fertler | `diger_fertler` jsonb: `[{ calisiyor, isi, aylik_gelir }]` |
| Bakmakla yükümlü | `bakmakla_yukumlu` jsonb; boş dizi = yok |
| Belge hattı | `BELGE_ILETISIM_TELEFON` in `basvuru/constants.ts` |
| Tema | `data-theme` + `--uk-*` |

---

## Supabase’e nasıl istek atılır?

```ts
// Herkese açık 1. form
supabase.rpc('submit_muhtac_basvuru', { p: payload })

// Ana sayfa kutuları
supabase.from('vakalar').select('*, basvuru_formlari(id), tespit_formlari(id, kayit_no, aciliyet)')

// Durum güncelle (panel)
supabase.from('vakalar').update({ durum }).eq('id', id)

// 2. form
supabase.from('tespit_formlari').insert(payload).select('kayit_no').single()

// Giriş
supabase.auth.signInWithPassword({ email, password })
```

---

## Güvenlik

| Konu | Uygulama |
|------|----------|
| Kimlik | Supabase Auth (e-posta/şifre) |
| Frontend anahtarı | Sadece `anon` |
| Veri | RLS; tablolar girişli; public sadece RPC |
| `.env` | `.gitignore`’da |
| `created_by` | Insert trigger → `auth.uid()` |
| PDF | İstemci; Storage’a yazılmaz |

---

## Örnek veri

SQL Editor’da `supabase/ORNEK_VERI.sql` (önce `SETUP.sql` — telefon + `duplicate_phone` dahil):

| Kayıt | Durum | Telefon | Not |
|-------|--------|---------|-----|
| ORNEK-…-100001 | İncelenecek | `5321112233` | Sadece 1. form |
| ORNEK-…-100002 | Ziyaret edilecek | `5332223344` | 1. form |
| ORNEK-…-100003 | Ziyaret edildi | `5343334455` | 1. + 2. form |
| ORNEK-…-100004 | Ret | `5354445566` | 1. form |

Telefonlar uygulama ile aynı formatta (`5XXXXXXXXX`, başında 0 yok). Tekrar çalıştırınca eski `ORNEK-%` vakalar (cascade) silinip yenilenir:

```sql
delete from public.vakalar where kayit_no like 'ORNEK-%';
```

---

## GitHub + canlı site (Pages)

### Neden “sadece Pages açayım, push yeter” yetmez?

GitHub Pages **hazır HTML/CSS/JS** sunar. Bu proje **React + Vite** — yayınlanmadan önce `npm run build` ile derlenmesi gerekir. Pages tek başına TypeScript/React derlemez.

Bu yüzden: **`main`’e push → GitHub Actions otomatik `npm run build` yapar → Pages yayınlar.**  
Sen günlük işte sadece kodu push’larsın; site kendiliğinden güncellenir.

| Ne? | Nerede? |
|-----|---------|
| Kaynak kod (`src`…) | `main` — bunu push’larsın |
| Canlı site | Actions’ın ürettiği `dist` → Pages |
| `.env` | PC’nde; GitHub’a **gitmez** |
| Canlı env | Settings → Secrets → Actions |

`git status` sadece **değişen** dosyaları gösterir; diğerleri zaten commit’li.

Canlı: **https://osmandemir2533.github.io/umutkervani/** (`/#/giris` …)

---

### A) İlk kurulum (bir kez)

**1) Kodu gönder:**

```powershell
cd C:\Users\smndm\Desktop\umutKervani
git add .
git status
git commit -m "Pages: otomatik deploy + HashRouter"
git push
```

**2) Secrets** (Settings → Secrets and variables → Actions):

| Name | Value |
|------|--------|
| `VITE_SUPABASE_URL` | `.env` URL |
| `VITE_SUPABASE_ANON_KEY` | `.env` anon key |

**3) Pages** (Settings → Pages): Source → **GitHub Actions**

**4) Actions** → **Deploy GitHub Pages** yeşil olsun.

**5) Supabase** URL Configuration → Site URL: `https://osmandemir2533.github.io/umutkervani` (+ localhost redirect)

---

### B) Sonraki güncellemeler (siteyi yayınla)

```powershell
cd C:\Users\smndm\Desktop\umutKervani
git status
git add .
git commit -m "Site ve panel güncellemeleri"
git push
```

Actions build+deploy eder (~1–2 dk). Canlı: `https://osmandemir2533.github.io/umutkervani/`  
Lokal: `npm run dev` → `http://localhost:5173/#/`

---

## Sık hatalar

| Belirti | Çözüm |
|---------|--------|
| Tablo / kolon yok | `SETUP.sql` yeniden çalıştır (DROP+kurar) |
| Public başvuru hata | RPC `submit_muhtac_basvuru` var mı? Anon execute grant? |
| “Bu telefonla başvuru var” | Bilinçli — arşivde veya aktif kayıtta var; silinse bile engellenir |
| Telefon reddediliyor | Format `5XXXXXXXXX` (10 hane, başında 0 yok) |
| Giriş olmuyor | User e-postası `ad@gmail.com` mi? Auto Confirm? |
| Env değişmedi | `npm run dev` yeniden başlat |
| Boş liste | Kayıt yok / filtre; `ORNEK_VERI.sql` veya `/#/basvuru` |
| Ziyaret edildi seçilemiyor | Artık seçilebilir (1. form detay); ilk 2. form kaydı da otomatik atar |
| Belge telefonu yanlış | `basvuru/constants.ts` → `BELGE_ILETISIM_TELEFON` |

Debug: Network → `/rest/v1/vakalar`, `/rpc/submit_muhtac_basvuru`, Auth.

---

## Nereye bakarak geliştiririm?

| İstek | Dosya(lar) |
|-------|------------|
| 1. form alanı / zorunluluk | `basvuru/*` · `database.ts` · `SETUP.sql` RPC |
| 1. form PDF / düzenle | `printBasvuruPdf.ts` · `BasvuruEditPage.tsx` |
| Belge iletişim no | `basvuru/constants.ts` → `BELGE_ILETISIM_TELEFON` |
| Telefon formatı / çift başvuru | `shared/utils/phone.ts` · `SETUP.sql` RPC |
| Durum kuralları | `vaka/durumFlow.ts` · liste/detay UI |
| Ana sayfa filtre / kart | `VakaListPage.tsx` · `durumStyles.ts` |
| 2. form / PDF / aciliyet | `tespit/*` · `UrgencyBadge` |
| URL yardımcıları | `shared/utils/kayitPath.ts` |
| Giriş | `features/auth/*` |
| Tema / üst bar / yukarı çık | `index.css` · `PublicTopBar.tsx` · `ScrollToTopButton.tsx` |

### Son güncellemeler (canlı öncesi final sürüm)

- **Site üst barı & tema/dil:**
  - Dil seçici koyu modda yüksek kontrastlı açılır menüyle okunaklı hale getirildi.
  - Koyu/açık tema anahtarı artık butonun neresine tıklanırsa tıklansın tek tıkla geçiş yapar (`PublicTopBar.tsx`).
  - Header'da `Bağış` sekmesi kaldırıldı (dengeli boyutlu **Bağış Yap** butonu yeterli), `Duyurular`ın soluna **Anasayfa** sekmesi eklendi, marka yazısı **Umut Kervanı / Balıkesir** şeklinde mobil uyumlu iki satır yapıldı, mobil menüde **Çıkış Yap** ortalandı, footer hızlı erişimden **Yönetici girişi** kaldırıldı.
  - Muhtaç başvuru tanıtım bölümündeki ayet kutusu kaldırıldı.
  - İletişim bölümüne Instagram ve X (Twitter) logolu `@umutkervanibalikesir` kartları eklendi (tıklanınca doğrudan profillere gider).
  - Giriş sayfasında (`LoginPage`) koyu modda Arapça Besmele görünürlüğü düzeltildi.
  - Butonlar, sekmeler ve **Yukarı çık** butonlarına canlı hover efektleri eklendi; **Yukarı çık** butonu `/#/basvuru` ve `/#/panel` sayfalarına da eklendi.
- **1. Form (`/#/basvuru`):**
  - Sayfa açıldığında en üstten başlar; üstte ana sayfa ile aynı yapışkan bar + **Siteye dön** butonu bulunur.
  - Yazılan bilgiler `localStorage` taslağı (`uk-basvuru-public-draft-v1`) olarak saklanır; sekme kapatılsa veya **Siteye dön** yapılıp geri gelinse bile bilgiler korunur.
  - **Ülke** (`Türkiye`) ve **İl** (`Balıkesir`) sabit/salt okunur yapıldı; zorunlu alanlar (`*`) işaretlendi (Kan grubu ve eş bilgileri hariç kişisel bilgiler, ilçe/mahalle/blok/telefon, sosyal güvence, oturduğu ev, çalışan fert sayısı, beyan ve onay). Eksik alanda **Başvuruyu Gönder** denince sayfa yukarıdan aşağı ilk eksik alana kaydırıp odaklanır.
- **2. Form (Tespit) & Panel:**
  - Panel başlık altındaki uzun açıklama satırı kaldırıldı.
  - **2. Ailenin Acil İhtiyacı** → **Giyim** seçildiğinde hemen altında çoklu kişi destekli **Ayakkabı No** ve **Beden No** alanları açılır (zorunlu, `tespit_formlari.giyim_bedenleri` JSONB).
  - **5. Evdeki Eksik Eşyalar** bölümüne **Yok** seçeneği eklendi; herhangi bir eksik eşya veya "Diğer" seçiliyse 2. bölümdeki **Ev eşyası** otomatik işaretlenir ve kilitlenir (eksikler temizlenince veya **Yok** seçilince kilidi açılır).
  - **6. Oturduğu Ev** → **Kira** seçildiğinde kira tutarının altında **"Kira fiyatı ve ev ile ilgili probleminiz var mı?"** onay kutusu eklendi (`tespit_formlari.kira_ev_problemi` boolean, ileride filtreleme için).
  - Üst bilgiler, 1–5. bölümler, 6. bölüm (*Özellikler hariç*), Düşünceler, Aciliyet, Vakıf görevlisi ve Tespit tarihi zorunlu (`*`) yapıldı; eksik alanda yukarıdan aşağı ilk eksik alana kaydırıp odaklanır.
  - Yeni alanlar 2. form detay sayfası ve PDF çıktısında da gösterilir.
- **Panel & Navigasyon & Stok Takip (`supabase/migrations/001_stok_takip.sql`):**
  - Sağ alttaki `+ Yeni Kayıt` (PC) ve `+` (mobil) butonları artık 2 seçenekli baloncuk açar: **1. Form · Muhtaç Talep Formu** (`/#/basvuru`) ve **2. Form · Muhtaç Tespit Formu** (`/#/panel/kayit/yeni`).
  - `/#/basvuru` sayfası 5 dilde (TR / EN / AR / FA / UZ) tüm alan etiketleriyle çevrilidir; yönetici oturumu açıksa üst barda **Panele git** butonu, form gönderildikten sonraki bilgilendirme ekranında ise **`Kayıt sayfasına git →`** butonu çıkar.
  - 1. form düzenleme, 2. form yeni/düzenle sayfalarının tümünde sayfa en üstten açılır ve aynı **"Taslak geri yüklendi… / Formu temizle"** banner mantığı kullanılır.
  - Panel aramasına **kayıt no** desteği eklendi (TC ve telefonla karışmaz).
  - Ana sayfada duyuru yoksa hero banner'daki duyuru alanı gizlenir.
  - **Stok takip (`/#/panel/stok`):** `SETUP.sql`'den bağımsız `supabase/migrations/001_stok_takip.sql` migration'ı ile `stok_urunleri` tablosu (Ürün ismi, Tip: **Adet / TL**, Miktar, Ek bilgi) eklendi. En üstte sabit ürün ismi araması, **`+ Stok bilgi ekle`** formu ve satır içi hızlı `−/+`, **Güncelle**, **Sil** işlemleri bulunur.
  - **Bağışçılarımız (`/#/panel/bagiscilar`):** `002_bagiscilar.sql` — isim/soyisim/telefon + zorunlu **vekalet_isim / vekalet_telefon**, düzenli tutar, sıklık, ödeme geçmişi, gecikme takibi.
  - `supabase/ORNEK_VERI.sql` 24 farklı senaryo ile güncellendi.
- **v1.2.0 — SSS, SEO, ihtiyaç puanı, bağış banka bilgisi:**
  - Footer hızlı erişimde altın renkli **SSS** → `/#/sss` (PWA yükleme adımları + geliştirici iletişim linki; accordion varsayılan kapalı, sayfa üstten açılır).
  - Bağış bölümünde **Banka adı: Vakıf Katılım Bankası**; IBAN kutusu mobilde tek satırda okunaklı.
  - Google meta açıklama + `favicon-48.png` / `favicon-192.png` (arama sonucu logosu için).
  - Panel menü adı **Duyurular**; kayıt kartında ihtiyaç puanı koyu rozet, dilekçe yeşil şerit, düşünceler altın şerit.
  - `SETUP.sql` içinde `basvuru_ihtiyac_skoru`, `ihtiyac_skoru`, `ihtiyac_skoru_detay` (sıfır kurulum yeterli; ayrı `003` migration yok).

> **⚠️ Canlı veritabanı & `SETUP.sql` kuralı:** `supabase/SETUP.sql` sıfır kurulum için **son temel şema**dır (`DROP ... CASCADE` içerir; ihtiyaç puanı sütunları dahil). Canlı veri varken tekrar çalıştırmayın. Stok/bağışçı için `001` / `002` migration’ları ayrıdır.

---

## İletişim

**Osman Demir**

[![Web Sitem](https://img.shields.io/badge/Web%20Site-1976d2?style=for-the-badge&logo=google-chrome&logoColor=white)](https://osmandemir2533.github.io/)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0a66c2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/osmandemir2533/)
[![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/osmandemir2533)



---

> • **Umut Kervanı**: genel site + herkese açık 1. form + ekip paneli (2. form, duyurular).  
> • Frontend GitHub’da; veri/kimlik **Supabase** — ayrı lokal backend yok.  
> • Acil kayıt, taslak, duyuru Storage, telefon arşivi, PDF maske.

---