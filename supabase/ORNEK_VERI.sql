-- =============================================================================
-- Umut Kervanı — Kapsamlı Örnek Veri (v1.3 — 30 senaryo + stok + bağışçı)
-- =============================================================================
-- Kullanım:
--   1) supabase/SETUP.sql çalışmış olmalı.
--   2) İsteğe bağlı: SITE_DUYURULAR.sql, migrations/001_stok_takip.sql,
--      migrations/002_bagiscilar.sql (stok/bağışçı örnekleri için).
--   3) Supabase SQL Editor > bu dosyanın tamamını yapıştırıp Run.
--
-- İçerik:
--   - 30 aile kaydı (ORNEK-20261201-100001 … 100030)
--   - 1–10: yalnız 1. form (incelenecek / ziyaret_edilecek) → basvuru_ihtiyac_skoru
--   - 11–30: 1. + 2. form → basvuru_ihtiyac_skoru + ihtiyac_skoru (0–100)
--   - giyim_bedenleri, kira_ev_problemi, tıbbi alanlar, filtre senaryoları
--   - Örnek stok kalemleri + bağışçılar (vekalet kişi dahil)
--
-- Notlar:
--   - Telefonlar: 5301000001–024 ve 532–537… (ekstra 25–30)
--   - Tekrar çalışınca yalnız ORNEK-* / demo telefon / ORNEK etiketli
--     stok-bağışçı satırları silinir; gerçek verilere dokunulmaz.
--   - Panele ilk girişte skorlar algoritma sürümüne göre yeniden hesaplanabilir.
-- =============================================================================

delete from public.vakalar where kayit_no like 'ORNEK-%';
delete from public.basvuru_telefonlari
  where telefon like '53010000%'
     or telefon like '53210000%'
     or telefon like '53310000%'
     or telefon like '53410000%'
     or telefon like '53510000%'
     or telefon like '53610000%'
     or telefon like '53710000%';

-- Stok / bağışçı örnekleri (tablolar yoksa hata vermemesi için conditional)
do $$
begin
  if to_regclass('public.stok_urunleri') is not null then
    delete from public.stok_urunleri where ek_bilgi = 'ORNEK';
  end if;
  if to_regclass('public.bagiscilar') is not null then
    delete from public.bagiscilar where ek_not = 'ORNEK';
  end if;
end $$;

-- =============================================================================
-- BÖLÜM A: İNCELENECEK (1–5) — Sadece 1. Form (Yeni Başvurular)
-- =============================================================================

-- 1) Dul anne, 2 okul çağı çocuk, kira, Yeşilkart
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100001', 'Ayşe Yılmaz', '10000000001', '5301000001', 'Paşaalanı', 'incelenecek')
  returning id
)
insert into public.basvuru_formlari (
  vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
  medeni_hali, uyrugu, aile_nufusu, kan_grubu,
  esinin_adi, esinin_tc, esi_hayatta, es_olum_tarihi, es_olum_nedeni,
  ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
  telefon, cep, email, sosyal_guvence, oturdugu_ev, kira_tutari,
  calisan_fert_sayisi, anne_baba_birlikte,
  baba_calisiyor, baba_isi, baba_aylik_gelir,
  anne_calisiyor, anne_isi, anne_aylik_gelir,
  beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
)
select
  v.id, 'Eşimi kaybettim, iki çocuğum okula gidiyor. Kira ve gıda desteği rica ediyorum.',
  '10000000001', 'Ayşe', 'Yılmaz', 'Bayan', 'Balıkesir', '1986-03-14',
  'Dul', 'T.C.', 3, 'A Rh+',
  null, null, false, '2021-05-10', 'Kalp krizi',
  'Türkiye', 'Balıkesir', 'Karesi', 'Paşaalanı', 'Cumhuriyet', '114. Sk.', 'Gül Apt', '12', '5',
  '5301000001', '5301000001', null, array['Yeşilkart'], 'Kira', 9500,
  0, false, false, null, null, false, null, null,
  true, current_date - 2,
  '[{"adi_soyadi":"Ali Yılmaz","yakinlik":"Oğul","cinsiyet":"Bay","yas":"12","medeni_hali":"Bekar","tahsili":"Ortaokul","saglik_durumu":"Astım"},{"adi_soyadi":"Elif Yılmaz","yakinlik":"Kız","cinsiyet":"Bayan","yas":"8","medeni_hali":"Bekar","tahsili":"İlkokul","saglik_durumu":"Sağlıklı"}]'::jsonb,
  '[]'::jsonb
from v;

-- 2) İşsiz genç baba + yeni doğan bebek, kira, sosyal güvence yok
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100002', 'Emre Çelik', '10000000002', '5301000002', 'Bahçelievler', 'incelenecek')
  returning id
)
insert into public.basvuru_formlari (
  vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
  medeni_hali, uyrugu, aile_nufusu, kan_grubu,
  esinin_adi, esinin_tc, esi_hayatta,
  ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
  telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
  calisan_fert_sayisi, anne_baba_birlikte,
  baba_calisiyor, anne_calisiyor,
  beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
)
select
  v.id, 'İki aydır işten çıkarıldım, 4 aylık bebeğimiz var. Mama, bez ve gıda desteği bekliyoruz.',
  '10000000002', 'Emre', 'Çelik', 'Bay', 'Balıkesir', '1996-09-21',
  'Evli', 'T.C.', 3, '0 Rh+',
  'Merve Çelik', '20000000002', true,
  'Türkiye', 'Balıkesir', 'Altıeylül', 'Bahçelievler', 'Atatürk', '22. Sk.', 'Yıldız Apt', '4', '1',
  '5301000002', '5301000002', array['Yok'], 'Kira', 11000,
  0, true, false, false,
  true, current_date - 1,
  '[{"adi_soyadi":"Yusuf Çelik","yakinlik":"Oğul","cinsiyet":"Bay","yas":"0","medeni_hali":"Bekar","tahsili":"Yok","saglik_durumu":"Sağlıklı"}]'::jsonb,
  '[]'::jsonb
from v;

-- 3) Yaşlı çift, kendi müstakil evi ama geliri yetersiz
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100003', 'Hüseyin Karaca', '10000000003', '5301000003', 'Sakarya', 'incelenecek')
  returning id
)
insert into public.basvuru_formlari (
  vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
  medeni_hali, uyrugu, aile_nufusu, kan_grubu,
  esinin_adi, esi_hayatta,
  ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
  telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
  calisan_fert_sayisi, anne_baba_birlikte,
  baba_calisiyor, anne_calisiyor,
  beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
)
select
  v.id, 'İkimiz de yaşlıyız, ilaç masrafları ve kışlık yakacak için destek talep ediyoruz.',
  '10000000003', 'Hüseyin', 'Karaca', 'Bay', 'Bigadiç', '1951-04-02',
  'Evli', 'T.C.', 2, 'B Rh+',
  'Hatice Karaca', true,
  'Türkiye', 'Balıkesir', 'Karesi', 'Sakarya', 'İnönü', '5. Sk.', 'Müstakil', '8', '1',
  '5301000003', '5301000003', array['Bağ-Kur'], 'Kendi evi', null,
  0, true, false, false,
  true, current_date - 1,
  '[]'::jsonb, '[]'::jsonb
from v;

-- 4) Yabancı uyruklu 5 kişilik aile, kira, gıda & kıyafet talebi
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100004', 'Ahmad Al-Hassan', '99000000004', '5301000004', 'Dinkçiler', 'incelenecek')
  returning id
)
insert into public.basvuru_formlari (
  vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
  medeni_hali, uyrugu, aile_nufusu,
  esinin_adi, esi_hayatta,
  ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
  telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
  calisan_fert_sayisi, anne_baba_birlikte,
  baba_calisiyor, baba_isi, baba_aylik_gelir, anne_calisiyor,
  beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
)
select
  v.id, 'Günlük yevmiye ile geçinmeye çalışıyorum, 3 çocuğum var. Gıda ve kışlık kıyafet lazım.',
  '99000000004', 'Ahmad', 'Al-Hassan', 'Bay', 'Halep', '1988-07-19',
  'Evli', 'Suriye', 5,
  'Fatima Al-Hassan', true,
  'Türkiye', 'Balıkesir', 'Altıeylül', 'Dinkçiler', 'Vatan', '18. Sk.', 'Umut Apt', '15', '2',
  '5301000004', '5301000004', array['Yok'], 'Kira', 8000,
  1, true, true, 'Günlük işçi', 12000, false,
  true, current_date,
  '[{"adi_soyadi":"Omar Al-Hassan","yakinlik":"Oğul","cinsiyet":"Bay","yas":"10","medeni_hali":"Bekar","tahsili":"İlkokul","saglik_durumu":"Sağlıklı"},{"adi_soyadi":"Zeynep Al-Hassan","yakinlik":"Kız","cinsiyet":"Bayan","yas":"7","medeni_hali":"Bekar","tahsili":"İlkokul","saglik_durumu":"Sağlıklı"},{"adi_soyadi":"Kerim Al-Hassan","yakinlik":"Oğul","cinsiyet":"Bay","yas":"4","medeni_hali":"Bekar","tahsili":"Yok","saglik_durumu":"Sağlıklı"}]'::jsonb,
  '[]'::jsonb
from v;

-- 5) Tek ebeveyn, 2 üniversite öğrencisi, kira
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100005', 'Selma Aksoy', '10000000005', '5301000005', 'Atatürk', 'incelenecek')
  returning id
)
insert into public.basvuru_formlari (
  vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
  medeni_hali, uyrugu, aile_nufusu, kan_grubu,
  ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
  telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
  calisan_fert_sayisi, anne_baba_birlikte,
  baba_calisiyor, anne_calisiyor, anne_isi, anne_aylik_gelir,
  beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
)
select
  v.id, 'Temizlik işlerinde part-time çalışıyorum, iki kızım üniversitede okuyor. Eğitim/burs ve gıda desteği rica ederim.',
  '10000000005', 'Selma', 'Aksoy', 'Bayan', 'Bandırma', '1977-11-30',
  'Boşanmış', 'T.C.', 3, 'AB Rh+',
  'Türkiye', 'Balıkesir', 'Karesi', 'Atatürk', 'Bandırma Cd.', '9. Sk.', 'Pınar Apt', '20', '6',
  '5301000005', '5301000005', array['SSK'], 'Kira', 10500,
  1, false, false, true, 'Part-time temizlik', 11000,
  true, current_date,
  '[{"adi_soyadi":"Buse Aksoy","yakinlik":"Kız","cinsiyet":"Bayan","yas":"21","medeni_hali":"Bekar","tahsili":"Üniversite","saglik_durumu":"Sağlıklı"},{"adi_soyadi":"Ceren Aksoy","yakinlik":"Kız","cinsiyet":"Bayan","yas":"19","medeni_hali":"Bekar","tahsili":"Üniversite","saglik_durumu":"Sağlıklı"}]'::jsonb,
  '[]'::jsonb
from v;

-- =============================================================================
-- BÖLÜM B: ZİYARET EDİLECEK (6–10) — 1. Form İncelendi, Ziyaret Bekliyor
-- =============================================================================

-- 6) İş kazası geçirmiş baba, 4 çocuk, kira
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100006', 'Mehmet Kaya', '10000000006', '5301000006', 'Gümüşçeşme', 'ziyaret_edilecek')
  returning id
)
insert into public.basvuru_formlari (
  vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
  medeni_hali, uyrugu, aile_nufusu, kan_grubu,
  esinin_adi, esi_hayatta,
  ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
  telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
  calisan_fert_sayisi, anne_baba_birlikte, baba_calisiyor, anne_calisiyor,
  beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
)
select
  v.id, 'İnşaatta düşerek belimden ameliyat oldum, 6 aydır çalışamıyorum. 4 çocuğum okuyor.',
  '10000000006', 'Mehmet', 'Kaya', 'Bay', 'Balıkesir', '1980-06-15',
  'Evli', 'T.C.', 6, '0 Rh+',
  'Zeynep Kaya', true,
  'Türkiye', 'Balıkesir', 'Altıeylül', 'Gümüşçeşme', 'Sanayi', '34. Sk.', 'Kaya Apt', '7', '3',
  '5301000006', '5301000006', array['SSK'], 'Kira', 9000,
  0, true, false, false,
  true, current_date - 4,
  '[{"adi_soyadi":"Furkan Kaya","yakinlik":"Oğul","cinsiyet":"Bay","yas":"15","medeni_hali":"Bekar","tahsili":"Lise","saglik_durumu":"Sağlıklı"},{"adi_soyadi":"Meryem Kaya","yakinlik":"Kız","cinsiyet":"Bayan","yas":"11","medeni_hali":"Bekar","tahsili":"Ortaokul","saglik_durumu":"Sağlıklı"}]'::jsonb,
  '[]'::jsonb
from v;

-- 7) Boşanmış anne, 3 çocuk, akraba yanında misafir
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100007', 'Sevgi Arslan', '10000000007', '5301000007', '2. Gündoğan', 'ziyaret_edilecek')
  returning id
)
insert into public.basvuru_formlari (
  vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
  medeni_hali, uyrugu, aile_nufusu,
  ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
  telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
  calisan_fert_sayisi, anne_baba_birlikte, baba_calisiyor, anne_calisiyor,
  beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
)
select
  v.id, 'Ağabeyimin yanında geçici kalıyoruz, kendi evimize çıkmak için eşya ve gıda desteğine ihtiyacımız var.',
  '10000000007', 'Sevgi', 'Arslan', 'Bayan', 'Susurluk', '1989-02-18',
  'Boşanmış', 'T.C.', 4,
  'Türkiye', 'Balıkesir', 'Altıeylül', '2. Gündoğan', 'Gündoğan Cd.', '41. Sk.', 'Huzur Apt', '11', '2',
  '5301000007', '5301000007', array['Yeşilkart'], 'Misafir', null,
  0, false, false, false,
  true, current_date - 3,
  '[{"adi_soyadi":"Berat Arslan","yakinlik":"Oğul","cinsiyet":"Bay","yas":"9","medeni_hali":"Bekar","tahsili":"İlkokul","saglik_durumu":"Sağlıklı"},{"adi_soyadi":"Nisa Arslan","yakinlik":"Kız","cinsiyet":"Bayan","yas":"6","medeni_hali":"Bekar","tahsili":"Anaokulu","saglik_durumu":"Sağlıklı"}]'::jsonb,
  '[]'::jsonb
from v;

-- 8) Kronik böbrek hastası (diyaliz), 2 kişi, kira
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100008', 'Ramazan Şahin', '10000000008', '5301000008', 'Toygar', 'ziyaret_edilecek')
  returning id
)
insert into public.basvuru_formlari (
  vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
  medeni_hali, uyrugu, aile_nufusu, kan_grubu,
  esinin_adi, esi_hayatta,
  ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
  telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
  calisan_fert_sayisi, anne_baba_birlikte, baba_calisiyor, anne_calisiyor,
  beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
)
select
  v.id, 'Haftada 3 gün diyalize giriyorum, çalışamıyorum. Kira ve gıda desteğine ihtiyacımız var.',
  '10000000008', 'Ramazan', 'Şahin', 'Bay', 'Dursunbey', '1969-10-05',
  'Evli', 'T.C.', 2, 'A Rh-',
  'Şükran Şahin', true,
  'Türkiye', 'Balıkesir', 'Karesi', 'Toygar', 'Toygar Cd.', '14. Sk.', 'Müstakil', '3', '1',
  '5301000008', '5301000008', array['Yeşilkart'], 'Kira', 7500,
  0, true, false, false,
  true, current_date - 3,
  '[]'::jsonb, '[]'::jsonb
from v;

-- 9) Mevsimlik tarım işçisi, 6 kişilik aile, kırsal mahalle
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100009', 'İbrahim Doğan', '10000000009', '5301000009', 'Üçpınar', 'ziyaret_edilecek')
  returning id
)
insert into public.basvuru_formlari (
  vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
  medeni_hali, uyrugu, aile_nufusu,
  esinin_adi, esi_hayatta,
  ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
  telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
  calisan_fert_sayisi, anne_baba_birlikte, baba_calisiyor, baba_isi, baba_aylik_gelir, anne_calisiyor,
  beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
)
select
  v.id, 'Kış aylarında tarım işi olmuyor, kömür ve gıda desteğine ihtiyacımız var.',
  '10000000009', 'İbrahim', 'Doğan', 'Bay', 'Balıkesir', '1982-05-22',
  'Evli', 'T.C.', 6,
  'Emine Doğan', true,
  'Türkiye', 'Balıkesir', 'Karesi', 'Üçpınar', 'Köy Meydanı', '2. Sk.', 'Köy Evi', '19', '1',
  '5301000009', '5301000009', array['Yok'], 'Kendi evi', null,
  1, true, true, 'Mevsimlik tarım', 8000, false,
  true, current_date - 2,
  '[{"adi_soyadi":"Hasan Doğan","yakinlik":"Oğul","cinsiyet":"Bay","yas":"14","medeni_hali":"Bekar","tahsili":"Ortaokul","saglik_durumu":"Sağlıklı"},{"adi_soyadi":"Esra Doğan","yakinlik":"Kız","cinsiyet":"Bayan","yas":"10","medeni_hali":"Bekar","tahsili":"İlkokul","saglik_durumu":"Sağlıklı"}]'::jsonb,
  '[]'::jsonb
from v;

-- 10) Engelli çocuklu aile, SSK asgari ücret ama tedavi gideri çok yüksek
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100010', 'Serkan Yıldız', '10000000010', '5301000010', 'Plevne', 'ziyaret_edilecek')
  returning id
)
insert into public.basvuru_formlari (
  vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
  medeni_hali, uyrugu, aile_nufusu, kan_grubu,
  esinin_adi, esi_hayatta,
  ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
  telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
  calisan_fert_sayisi, anne_baba_birlikte, baba_calisiyor, baba_isi, baba_aylik_gelir, anne_calisiyor,
  beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
)
select
  v.id, 'Oğlumuz özel gereksinimli, fizik tedavi ve medikal malzeme giderlerini karşılamakta zorlanıyoruz.',
  '10000000010', 'Serkan', 'Yıldız', 'Bay', 'Balıkesir', '1984-08-09',
  'Evli', 'T.C.', 4, 'B Rh-',
  'Derya Yıldız', true,
  'Türkiye', 'Balıkesir', 'Altıeylül', 'Plevne', 'Plevne Cd.', '77. Sk.', 'Çınar Apt', '9', '4',
  '5301000010', '5301000010', array['SSK'], 'Kira', 11500,
  1, true, true, 'Fabrika işçisi', 17002, false,
  true, current_date - 2,
  '[{"adi_soyadi":"Kerem Yıldız","yakinlik":"Oğul","cinsiyet":"Bay","yas":"7","medeni_hali":"Bekar","tahsili":"Özel Eğitim","saglik_durumu":"%80 Engelli"},{"adi_soyadi":"Defne Yıldız","yakinlik":"Kız","cinsiyet":"Bayan","yas":"4","medeni_hali":"Bekar","tahsili":"Yok","saglik_durumu":"Sağlıklı"}]'::jsonb,
  '[]'::jsonb
from v;

-- =============================================================================
-- BÖLÜM C: ZİYARET EDİLDİ — ACİL (11–14) — 1. Form + 2. Form
-- =============================================================================

-- 11) ACİL: Giyim (4 kişi ayakkabı/beden) + Eksik eşya (Buzdolabı, Çamaşır makinesi) → Ev eşyası + Kira problemi VAR
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100011', 'Fatma Demir', '10000000011', '5301000011', 'Karesi', 'ziyaret_edildi')
  returning id
),
b as (
  insert into public.basvuru_formlari (
    vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
    medeni_hali, uyrugu, aile_nufusu, kan_grubu, esi_hayatta,
    ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
    telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
    calisan_fert_sayisi, anne_baba_birlikte, baba_calisiyor, anne_calisiyor,
    beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
  )
  select
    v.id, 'Üç çocuğumla kiradayım, 3 aylık kira birikti ve buzdolabımız bozuldu.',
    '10000000011', 'Fatma', 'Demir', 'Bayan', 'Balıkesir', '1983-01-20',
    'Dul', 'T.C.', 4, 'A Rh+', false,
    'Türkiye', 'Balıkesir', 'Karesi', 'Karesi', 'Anafartalar', '10. Sk.', 'Lale Apt', '6', '2',
    '5301000011', '5301000011', array['Yeşilkart'], 'Kira', 9500,
    0, false, false, false, true, current_date - 7,
    '[{"adi_soyadi":"Ahmet Demir","yakinlik":"Oğul","cinsiyet":"Bay","yas":"13","medeni_hali":"Bekar","tahsili":"Ortaokul","saglik_durumu":"Sağlıklı"},{"adi_soyadi":"Zehra Demir","yakinlik":"Kız","cinsiyet":"Bayan","yas":"9","medeni_hali":"Bekar","tahsili":"İlkokul","saglik_durumu":"Sağlıklı"},{"adi_soyadi":"Ömer Demir","yakinlik":"Oğul","cinsiyet":"Bay","yas":"5","medeni_hali":"Bekar","tahsili":"Anaokulu","saglik_durumu":"Sağlıklı"}]'::jsonb,
    '[]'::jsonb
  from v
  returning vaka_id
)
insert into public.tespit_formlari (
  vaka_id, kayit_no, adi_soyadi, tc_kimlik, mahalle, telefon,
  gorusulen_kisi, gorusulen_yakinlik, adres_durumu,
  magduriyet, magduriyet_diger,
  acil_ihtiyac, acil_ihtiyac_diger, giyim_bedenleri,
  yardim_kurumlari, yardim_turleri, mal_varligi,
  ev_esyalari, ev_esyalari_diger,
  ev_mulkiyet, kira_tutari, kira_ev_problemi, ev_tipi, oda_sayisi, ev_durum,
  gelir, gider, dusunceler, aciliyet, vakif_gorevlisi, tespit_tarihi
)
select
  b.vaka_id, 'ORNEK-20261201-100011', 'Fatma Demir', '10000000011', 'Karesi', '5301000011',
  'Fatma Demir', 'Kendisi', 'Adreste bulundu',
  array['Yetim', 'Gelirsiz'], null,
  array['Gıda', 'Giyim', 'Ev eşyası', 'Nakdi', 'Yakacak'], array[]::text[],
  '[{"ayakkabi_no":"38","beden":"M"},{"ayakkabi_no":"39","beden":"S"},{"ayakkabi_no":"33","beden":"9-10 yaş"},{"ayakkabi_no":"28","beden":"5-6 yaş"}]'::jsonb,
  array['Kaymakamlık'], array['Gıda'], array['Yok'],
  array['Buzdolabı', 'Çamaşır makinesi', 'Soba'], array[]::text[],
  'Kira', 9500, true, 'Daire', '2+1', array['Rutubetli', 'Sobalı'],
  '{"sosyal_yardim":3200}'::jsonb, '{"kira":9500,"elektrik":750,"su":350,"mutfak":4500}'::jsonb,
  'Ev sahibi tahliye uyarısı vermiş, 3 aylık kira borcu mevcut. Çocukların kışlık bot ve montu yok. Buzdolabı tamamen arızalı. Acil nakdi, gıda, giyim ve eşya desteği önerilir.',
  7, 'Osman Demir', current_date - 5
from b;

-- 12) ACİL: Yangın/afet mağduru, tüm temel eşyalar eksik → Ev eşyası, Giyim (3 kişi), Misafir evi
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100012', 'Mustafa Aydın', '10000000012', '5301000012', 'Vicdaniye', 'ziyaret_edildi')
  returning id
),
b as (
  insert into public.basvuru_formlari (
    vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
    medeni_hali, uyrugu, aile_nufusu, esinin_adi, esi_hayatta,
    ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
    telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
    calisan_fert_sayisi, anne_baba_birlikte, baba_calisiyor, anne_calisiyor,
    beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
  )
  select
    v.id, 'Evimizde elektrik kontağından yangın çıktı, tüm eşyalarımız yandı. Komşuda kalıyoruz.',
    '10000000012', 'Mustafa', 'Aydın', 'Bay', 'Balıkesir', '1979-09-10',
    'Evli', 'T.C.', 3, 'Hacer Aydın', true,
    'Türkiye', 'Balıkesir', 'Karesi', 'Vicdaniye', 'Kızılay Cd.', '3. Sk.', 'Müstakil', '14', '1',
    '5301000012', '5301000012', array['SSK'], 'Misafir', null,
    1, true, true, false, true, current_date - 6,
    '[{"adi_soyadi":"Enes Aydın","yakinlik":"Oğul","cinsiyet":"Bay","yas":"11","medeni_hali":"Bekar","tahsili":"Ortaokul","saglik_durumu":"Sağlıklı"}]'::jsonb,
    '[]'::jsonb
  from v
  returning vaka_id
)
insert into public.tespit_formlari (
  vaka_id, kayit_no, adi_soyadi, tc_kimlik, mahalle, telefon,
  gorusulen_kisi, gorusulen_yakinlik, adres_durumu,
  magduriyet, magduriyet_diger,
  acil_ihtiyac, acil_ihtiyac_diger, giyim_bedenleri,
  yardim_kurumlari, yardim_turleri, mal_varligi,
  ev_esyalari, ev_esyalari_diger,
  ev_mulkiyet, kira_tutari, kira_ev_problemi, ev_tipi, oda_sayisi, ev_durum,
  gelir, gider, dusunceler, aciliyet, vakif_gorevlisi, tespit_tarihi
)
select
  b.vaka_id, 'ORNEK-20261201-100012', 'Mustafa Aydın', '10000000012', 'Vicdaniye', '5301000012',
  'Mustafa Aydın', 'Kendisi', 'Adreste bulundu',
  array['Afetzede'], 'Ev yangını',
  array['Ev eşyası', 'Giyim', 'Gıda', 'Nakdi'], array[]::text[],
  '[{"ayakkabi_no":"42","beden":"L"},{"ayakkabi_no":"37","beden":"M"},{"ayakkabi_no":"36","beden":"11-12 yaş"}]'::jsonb,
  array['Yok'], array['Yok'], array['Yok'],
  array['Buzdolabı', 'Çamaşır makinesi', 'Ocak / Fırın', 'Yatak / Baza', 'Halı', 'Oturma grubu'], array['Mutfak araç gereçleri'],
  'Misafir', null, false, 'Müstakil', '2+1', array['Bakımsız'],
  '{"maas":17002}'::jsonb, '{"mutfak":6000,"diger":4000}'::jsonb,
  'Yangın tutanağı görüldü. Yeni kiralık eve geçebilmeleri için acil beyaz eşya, yatak, halı ve giyim desteği gerekiyor.',
  7, 'Osman Demir', current_date - 4
from b;

-- 13) ACİL: Yalnız yaşayan yatalak yaşlı, Eksik eşya = Yok, Ev eşyası yok, Kira + kira_ev_problemi = true
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100013', 'Nuriye Özkan', '10000000013', '5301000013', 'Dumlupınar', 'ziyaret_edildi')
  returning id
),
b as (
  insert into public.basvuru_formlari (
    vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
    medeni_hali, uyrugu, aile_nufusu, esi_hayatta,
    ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
    telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
    calisan_fert_sayisi, anne_baba_birlikte, baba_calisiyor, anne_calisiyor,
    beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
  )
  select
    v.id, 'Yalnız yaşıyorum, felç geçirdim. İlaç, hasta bezi ve kira konusunda yardıma ihtiyacım var.',
    '10000000013', 'Nuriye', 'Özkan', 'Bayan', 'İvrindi', '1945-02-11',
    'Dul', 'T.C.', 1, false,
    'Türkiye', 'Balıkesir', 'Karesi', 'Dumlupınar', 'Dumlupınar Cd.', '29. Sk.', 'Zemin Kat', '5', '1',
    '5301000013', '5301000013', array['Yeşilkart'], 'Kira', 6500,
    0, false, false, false, true, current_date - 8,
    '[]'::jsonb, '[]'::jsonb
  from v
  returning vaka_id
)
insert into public.tespit_formlari (
  vaka_id, kayit_no, adi_soyadi, tc_kimlik, mahalle, telefon,
  gorusulen_kisi, gorusulen_yakinlik, adres_durumu,
  magduriyet, magduriyet_diger,
  acil_ihtiyac, acil_ihtiyac_diger, giyim_bedenleri,
  yardim_kurumlari, yardim_turleri, mal_varligi,
  ev_esyalari, ev_esyalari_diger,
  ev_mulkiyet, kira_tutari, kira_ev_problemi, ev_tipi, oda_sayisi, ev_durum,
  gelir, gider, dusunceler, aciliyet, vakif_gorevlisi, tespit_tarihi
)
select
  b.vaka_id, 'ORNEK-20261201-100013', 'Nuriye Özkan', '10000000013', 'Dumlupınar', '5301000013',
  'Komşusu Hatice Hanım', 'Komşu', 'Adreste bulundu',
  array['Yaşlı / Kimsesiz', 'Hasta / Engelli'], null,
  array['Sağlık', 'Gıda', 'Nakdi'], array['Hasta bezi (L beden)'],
  '[]'::jsonb,
  array['Belediye'], array['Sıcak yemek'], array['Yok'],
  array['Yok'], array[]::text[],
  'Kira', 6500, true, 'Zemin / Bodrum', '1+1', array['Rutubetli', 'Sobalı'],
  '{"yasli_engelli":4100}'::jsonb, '{"kira":6500,"elektrik":500,"su":200,"ilac":1800}'::jsonb,
  'Zemin kat çok nemli ve kira artışı nedeniyle çıkması isteniyor. Düzenli hasta bezi, ilaç ve kira desteği acil.',
  6, 'Ahmet Yılmaz', current_date - 6
from b;

-- 14) ACİL: 3 yetimli aile, Giyim (4 kişi), Eğitim + Gıda + Yakacak, Eksik eşya = Yok, Kira problemi VAR
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100014', 'Meryem Koç', '10000000014', '5301000014', 'Gündoğan', 'ziyaret_edildi')
  returning id
),
b as (
  insert into public.basvuru_formlari (
    vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
    medeni_hali, uyrugu, aile_nufusu, esi_hayatta, es_olum_tarihi, es_olum_nedeni,
    ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
    telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
    calisan_fert_sayisi, anne_baba_birlikte, baba_calisiyor, anne_calisiyor,
    beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
  )
  select
    v.id, '3 yetim çocuğumla kiradayım, kış geldi kömürümüz ve çocukların kıyafeti yok.',
    '10000000014', 'Meryem', 'Koç', 'Bayan', 'Balıkesir', '1987-07-07',
    'Dul', 'T.C.', 4, false, '2023-01-15', 'Trafik kazası',
    'Türkiye', 'Balıkesir', 'Altıeylül', 'Gündoğan', 'Kuvayi Milliye', '52. Sk.', 'Bahar Apt', '18', '1',
    '5301000014', '5301000014', array['Yeşilkart'], 'Kira', 8800,
    0, false, false, false, true, current_date - 9,
    '[{"adi_soyadi":"Yasin Koç","yakinlik":"Oğul","cinsiyet":"Bay","yas":"14","medeni_hali":"Bekar","tahsili":"Lise","saglik_durumu":"Sağlıklı"},{"adi_soyadi":"Hümeyra Koç","yakinlik":"Kız","cinsiyet":"Bayan","yas":"10","medeni_hali":"Bekar","tahsili":"İlkokul","saglik_durumu":"Sağlıklı"},{"adi_soyadi":"Taha Koç","yakinlik":"Oğul","cinsiyet":"Bay","yas":"6","medeni_hali":"Bekar","tahsili":"Anaokulu","saglik_durumu":"Sağlıklı"}]'::jsonb,
    '[]'::jsonb
  from v
  returning vaka_id
)
insert into public.tespit_formlari (
  vaka_id, kayit_no, adi_soyadi, tc_kimlik, mahalle, telefon,
  gorusulen_kisi, gorusulen_yakinlik, adres_durumu,
  magduriyet, magduriyet_diger,
  acil_ihtiyac, acil_ihtiyac_diger, giyim_bedenleri,
  yardim_kurumlari, yardim_turleri, mal_varligi,
  ev_esyalari, ev_esyalari_diger,
  ev_mulkiyet, kira_tutari, kira_ev_problemi, ev_tipi, oda_sayisi, ev_durum,
  gelir, gider, dusunceler, aciliyet, vakif_gorevlisi, tespit_tarihi
)
select
  b.vaka_id, 'ORNEK-20261201-100014', 'Meryem Koç', '10000000014', 'Gündoğan', '5301000014',
  'Meryem Koç', 'Kendisi', 'Adreste bulundu',
  array['Yetim', 'Dul'], null,
  array['Gıda', 'Giyim', 'Yakacak', 'Eğitim'], array[]::text[],
  '[{"ayakkabi_no":"38","beden":"L"},{"ayakkabi_no":"41","beden":"M"},{"ayakkabi_no":"34","beden":"10-11 yaş"},{"ayakkabi_no":"29","beden":"6-7 yaş"}]'::jsonb,
  array['Kaymakamlık'], array['Nakdi'], array['Yok'],
  array['Yok'], array[]::text[],
  'Kira', 8800, true, 'Daire', '2+1', array['Sobalı'],
  '{"sosyal_yardim":3500}'::jsonb, '{"kira":8800,"elektrik":600,"su":300,"mutfak":4200}'::jsonb,
  'Evde ısı yalıtımı yok, kirası yeni zamlandı. Yetim sponsorluğu kapsamına alınmalı.',
  7, 'Osman Demir', current_date - 7
from b;

-- =============================================================================
-- BÖLÜM D: ZİYARET EDİLDİ — YÜKSEK (15–18) — 1. Form + 2. Form
-- =============================================================================

-- 15) YÜKSEK: Çamaşır makinesi + Soba eksik → Ev eşyası, Kira ama kira_ev_problemi = false
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100015', 'Hasan Polat', '10000000015', '5301000015', 'Gaziosmanpaşa', 'ziyaret_edildi')
  returning id
),
b as (
  insert into public.basvuru_formlari (
    vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
    medeni_hali, uyrugu, aile_nufusu, esinin_adi, esi_hayatta,
    ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
    telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
    calisan_fert_sayisi, anne_baba_birlikte, baba_calisiyor, baba_isi, baba_aylik_gelir, anne_calisiyor,
    beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
  )
  select
    v.id, 'Asgari ücretle 5 kişiye bakıyorum, çamaşır makinemiz bozuldu, soba ve gıda desteği lazım.',
    '10000000015', 'Hasan', 'Polat', 'Bay', 'Balıkesir', '1981-04-17',
    'Evli', 'T.C.', 5, 'Gülsüm Polat', true,
    'Türkiye', 'Balıkesir', 'Altıeylül', 'Gaziosmanpaşa', 'GOP Cd.', '12. Sk.', 'Doğa Apt', '8', '3',
    '5301000015', '5301000015', array['SSK'], 'Kira', 8500,
    1, true, true, 'Depo görevlisi', 17002, false, true, current_date - 10,
    '[{"adi_soyadi":"Eren Polat","yakinlik":"Oğul","cinsiyet":"Bay","yas":"12","medeni_hali":"Bekar","tahsili":"Ortaokul","saglik_durumu":"Sağlıklı"},{"adi_soyadi":"Sude Polat","yakinlik":"Kız","cinsiyet":"Bayan","yas":"8","medeni_hali":"Bekar","tahsili":"İlkokul","saglik_durumu":"Sağlıklı"}]'::jsonb,
    '[]'::jsonb
  from v
  returning vaka_id
)
insert into public.tespit_formlari (
  vaka_id, kayit_no, adi_soyadi, tc_kimlik, mahalle, telefon,
  gorusulen_kisi, gorusulen_yakinlik, adres_durumu,
  magduriyet, magduriyet_diger,
  acil_ihtiyac, acil_ihtiyac_diger, giyim_bedenleri,
  yardim_kurumlari, yardim_turleri, mal_varligi,
  ev_esyalari, ev_esyalari_diger,
  ev_mulkiyet, kira_tutari, kira_ev_problemi, ev_tipi, oda_sayisi, ev_durum,
  gelir, gider, dusunceler, aciliyet, vakif_gorevlisi, tespit_tarihi
)
select
  b.vaka_id, 'ORNEK-20261201-100015', 'Hasan Polat', '10000000015', 'Gaziosmanpaşa', '5301000015',
  'Gülsüm Polat', 'Eşi', 'Adreste bulundu',
  array['Düşük gelirli'], null,
  array['Ev eşyası', 'Gıda', 'Yakacak'], array[]::text[],
  '[]'::jsonb,
  array['Yok'], array['Yok'], array['Yok'],
  array['Çamaşır makinesi', 'Soba'], array[]::text[],
  'Kira', 8500, false, 'Daire', '2+1', array['Normal', 'Sobalı'],
  '{"maas":17002}'::jsonb, '{"kira":8500,"elektrik":900,"su":400,"mutfak":7000}'::jsonb,
  'Ev düzenli, kira sorunu yok ancak çamaşır makinesi ve kışlık yakacak acilen temin edilmeli.',
  5, 'Ahmet Yılmaz', current_date - 8
from b;

-- 16) YÜKSEK: Engelli 2 çocuklu aile, Giyim (2 çocuk), Eksik eşya = Yok, Kendi evi
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100016', 'Zeliha Kurt', '10000000016', '5301000016', 'Maltepe', 'ziyaret_edildi')
  returning id
),
b as (
  insert into public.basvuru_formlari (
    vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
    medeni_hali, uyrugu, aile_nufusu, esinin_adi, esi_hayatta,
    ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
    telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
    calisan_fert_sayisi, anne_baba_birlikte, baba_calisiyor, anne_calisiyor,
    beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
  )
  select
    v.id, 'İki çocuğum da özel gereksinimli, bakım maaşı ile geçiniyoruz. Gıda ve çocuk kıyafeti istiyoruz.',
    '10000000016', 'Zeliha', 'Kurt', 'Bayan', 'Balıkesir', '1978-12-03',
    'Evli', 'T.C.', 4, 'İsmail Kurt', true,
    'Türkiye', 'Balıkesir', 'Karesi', 'Maltepe', 'Maltepe Cd.', '6. Sk.', 'Müstakil', '22', '1',
    '5301000016', '5301000016', array['Yeşilkart'], 'Kendi evi', null,
    0, true, false, false, true, current_date - 11,
    '[{"adi_soyadi":"Mert Kurt","yakinlik":"Oğul","cinsiyet":"Bay","yas":"16","medeni_hali":"Bekar","tahsili":"Özel Eğitim","saglik_durumu":"Engelli"},{"adi_soyadi":"Ece Kurt","yakinlik":"Kız","cinsiyet":"Bayan","yas":"12","medeni_hali":"Bekar","tahsili":"Özel Eğitim","saglik_durumu":"Engelli"}]'::jsonb,
    '[]'::jsonb
  from v
  returning vaka_id
)
insert into public.tespit_formlari (
  vaka_id, kayit_no, adi_soyadi, tc_kimlik, mahalle, telefon,
  gorusulen_kisi, gorusulen_yakinlik, adres_durumu,
  magduriyet, magduriyet_diger,
  acil_ihtiyac, acil_ihtiyac_diger, giyim_bedenleri,
  yardim_kurumlari, yardim_turleri, mal_varligi,
  ev_esyalari, ev_esyalari_diger,
  ev_mulkiyet, kira_tutari, kira_ev_problemi, ev_tipi, oda_sayisi, ev_durum,
  gelir, gider, dusunceler, aciliyet, vakif_gorevlisi, tespit_tarihi
)
select
  b.vaka_id, 'ORNEK-20261201-100016', 'Zeliha Kurt', '10000000016', 'Maltepe', '5301000016',
  'Zeliha Kurt', 'Kendisi', 'Adreste bulundu',
  array['Hasta / Engelli'], null,
  array['Gıda', 'Giyim', 'Sağlık'], array[]::text[],
  '[{"ayakkabi_no":"41","beden":"M"},{"ayakkabi_no":"36","beden":"12-13 yaş"}]'::jsonb,
  array['Kaymakamlık'], array['Nakdi'], array['Ev'],
  array['Yok'], array[]::text[],
  'Kendi evi', null, false, 'Müstakil', '2+1', array['Rutubetli', 'Sobalı'],
  '{"yasli_engelli":9077}'::jsonb, '{"elektrik":850,"su":350,"mutfak":6500,"ilac":1500}'::jsonb,
  'Ailede düzenli gıda kolisi ve çocukların mevsimlik giyim desteği sağlanmalı.',
  5, 'Osman Demir', current_date - 9
from b;

-- 17) YÜKSEK: Mülteci 7 kişilik aile, Giyim (5 kişi), Buzdolabı + Halı eksik → Ev eşyası, Kira problemi VAR
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100017', 'Mahmud Al-Ali', '99000000017', '5301000017', '2. Sakarya', 'ziyaret_edildi')
  returning id
),
b as (
  insert into public.basvuru_formlari (
    vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
    medeni_hali, uyrugu, aile_nufusu, esinin_adi, esi_hayatta,
    ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
    telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
    calisan_fert_sayisi, anne_baba_birlikte, baba_calisiyor, baba_isi, baba_aylik_gelir, anne_calisiyor,
    beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
  )
  select
    v.id, '5 çocuğumuz var, kiramız arttı, halı ve buzdolabımız yok.',
    '99000000017', 'Mahmud', 'Al-Ali', 'Bay', 'İdlib', '1985-06-01',
    'Evli', 'Suriye', 7, 'Amina Al-Ali', true,
    'Türkiye', 'Balıkesir', 'Karesi', '2. Sakarya', 'Sakarya Cd.', '45. Sk.', 'Kardelen Apt', '10', '1',
    '5301000017', '5301000017', array['Yok'], 'Kira', 9000,
    1, true, true, 'Tekstil atölyesi', 14000, false, true, current_date - 12,
    '[{"adi_soyadi":"Bilal Al-Ali","yakinlik":"Oğul","cinsiyet":"Bay","yas":"13","medeni_hali":"Bekar","tahsili":"Ortaokul","saglik_durumu":"Sağlıklı"},{"adi_soyadi":"Sara Al-Ali","yakinlik":"Kız","cinsiyet":"Bayan","yas":"10","medeni_hali":"Bekar","tahsili":"İlkokul","saglik_durumu":"Sağlıklı"}]'::jsonb,
    '[]'::jsonb
  from v
  returning vaka_id
)
insert into public.tespit_formlari (
  vaka_id, kayit_no, adi_soyadi, tc_kimlik, mahalle, telefon,
  gorusulen_kisi, gorusulen_yakinlik, adres_durumu,
  magduriyet, magduriyet_diger,
  acil_ihtiyac, acil_ihtiyac_diger, giyim_bedenleri,
  yardim_kurumlari, yardim_turleri, mal_varligi,
  ev_esyalari, ev_esyalari_diger,
  ev_mulkiyet, kira_tutari, kira_ev_problemi, ev_tipi, oda_sayisi, ev_durum,
  gelir, gider, dusunceler, aciliyet, vakif_gorevlisi, tespit_tarihi
)
select
  b.vaka_id, 'ORNEK-20261201-100017', 'Mahmud Al-Ali', '99000000017', '2. Sakarya', '5301000017',
  'Mahmud Al-Ali', 'Kendisi', 'Adreste bulundu',
  array['Mülteci / Göçmen', 'Çok çocuklu'], null,
  array['Gıda', 'Giyim', 'Ev eşyası'], array[]::text[],
  '[{"ayakkabi_no":"39","beden":"S"},{"ayakkabi_no":"35","beden":"10-11 yaş"},{"ayakkabi_no":"31","beden":"7-8 yaş"},{"ayakkabi_no":"27","beden":"4-5 yaş"},{"ayakkabi_no":"23","beden":"2 yaş"}]'::jsonb,
  array['Kızılay'], array['Nakdi'], array['Yok'],
  array['Buzdolabı', 'Halı'], array[]::text[],
  'Kira', 9000, true, 'Daire', '2+1', array['Bakımsız', 'Sobalı'],
  '{"maas":14000,"sosyal_yardim":2500}'::jsonb, '{"kira":9000,"elektrik":800,"su":450,"mutfak":8000}'::jsonb,
  'Kalabalık aile, ev zemini soğuk ve halı yok. Çocukların kışlık ayakkabı ve montları öncelikli.',
  5, 'Ahmet Yılmaz', current_date - 10
from b;

-- 18) YÜKSEK: Kanser tedavisi gören baba, Sağlık + Gıda + Nakdi, Eksik eşya = Yok, Kira problemi VAR
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100018', 'Kemal Öztürk', '10000000018', '5301000018', 'Kasaplar', 'ziyaret_edildi')
  returning id
),
b as (
  insert into public.basvuru_formlari (
    vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
    medeni_hali, uyrugu, aile_nufusu, esinin_adi, esi_hayatta,
    ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
    telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
    calisan_fert_sayisi, anne_baba_birlikte, baba_calisiyor, anne_calisiyor,
    beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
  )
  select
    v.id, 'Kemoterapi görüyorum, çalışamıyorum. Hastane yol masrafı ve kira konusunda zorlanıyoruz.',
    '10000000018', 'Kemal', 'Öztürk', 'Bay', 'Balıkesir', '1973-03-28',
    'Evli', 'T.C.', 3, 'Sevim Öztürk', true,
    'Türkiye', 'Balıkesir', 'Altıeylül', 'Kasaplar', 'Kasaplar Cd.', '8. Sk.', 'Yamaç Apt', '3', '2',
    '5301000018', '5301000018', array['SSK'], 'Kira', 10000,
    0, true, false, false, true, current_date - 12,
    '[{"adi_soyadi":"Can Öztürk","yakinlik":"Oğul","cinsiyet":"Bay","yas":"17","medeni_hali":"Bekar","tahsili":"Lise","saglik_durumu":"Sağlıklı"}]'::jsonb,
    '[]'::jsonb
  from v
  returning vaka_id
)
insert into public.tespit_formlari (
  vaka_id, kayit_no, adi_soyadi, tc_kimlik, mahalle, telefon,
  gorusulen_kisi, gorusulen_yakinlik, adres_durumu,
  magduriyet, magduriyet_diger,
  acil_ihtiyac, acil_ihtiyac_diger, giyim_bedenleri,
  yardim_kurumlari, yardim_turleri, mal_varligi,
  ev_esyalari, ev_esyalari_diger,
  ev_mulkiyet, kira_tutari, kira_ev_problemi, ev_tipi, oda_sayisi, ev_durum,
  gelir, gider, dusunceler, aciliyet, vakif_gorevlisi, tespit_tarihi
)
select
  b.vaka_id, 'ORNEK-20261201-100018', 'Kemal Öztürk', '10000000018', 'Kasaplar', '5301000018',
  'Sevim Öztürk', 'Eşi', 'Adreste bulundu',
  array['Hasta / Engelli', 'Gelirsiz'], null,
  array['Sağlık', 'Gıda', 'Nakdi'], array[]::text[],
  '[]'::jsonb,
  array['Yok'], array['Yok'], array['Yok'],
  array['Yok'], array[]::text[],
  'Kira', 10000, true, 'Daire', '2+1', array['Normal', 'Doğalgazlı'],
  '{"diger":4000}'::jsonb, '{"kira":10000,"dogalgaz":1600,"elektrik":700,"ilac":2200}'::jsonb,
  'Raporlar incelendi. Tedavi sürecinde aylık nakdi ve düzenli gıda desteği sağlanması uygun.',
  5, 'Osman Demir', current_date - 10
from b;

-- =============================================================================
-- BÖLÜM E: ZİYARET EDİLDİ — ORTA (19–21) — 1. Form + 2. Form
-- =============================================================================

-- 19) ORTA: Mevsimlik çalışan baba, Gıda + Eğitim, Eksik eşya = Yok, Kira problemi YOK
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100019', 'Yusuf Şimşek', '10000000019', '5301000019', 'Gündoğan', 'ziyaret_edildi')
  returning id
),
b as (
  insert into public.basvuru_formlari (
    vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
    medeni_hali, uyrugu, aile_nufusu, esinin_adi, esi_hayatta,
    ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
    telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
    calisan_fert_sayisi, anne_baba_birlikte, baba_calisiyor, baba_isi, baba_aylik_gelir, anne_calisiyor,
    beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
  )
  select
    v.id, 'Kırtasiye ve gıda kolisi desteğinden yararlanmak istiyoruz.',
    '10000000019', 'Yusuf', 'Şimşek', 'Bay', 'Balıkesir', '1986-11-12',
    'Evli', 'T.C.', 4, 'Gül Şimşek', true,
    'Türkiye', 'Balıkesir', 'Altıeylül', 'Gündoğan', 'Barış Cd.', '31. Sk.', 'Güneş Apt', '16', '4',
    '5301000019', '5301000019', array['SSK'], 'Kira', 8000,
    1, true, true, 'Şoför', 18000, false, true, current_date - 14,
    '[{"adi_soyadi":"Arda Şimşek","yakinlik":"Oğul","cinsiyet":"Bay","yas":"10","medeni_hali":"Bekar","tahsili":"İlkokul","saglik_durumu":"Sağlıklı"},{"adi_soyadi":"Ela Şimşek","yakinlik":"Kız","cinsiyet":"Bayan","yas":"7","medeni_hali":"Bekar","tahsili":"İlkokul","saglik_durumu":"Sağlıklı"}]'::jsonb,
    '[]'::jsonb
  from v
  returning vaka_id
)
insert into public.tespit_formlari (
  vaka_id, kayit_no, adi_soyadi, tc_kimlik, mahalle, telefon,
  gorusulen_kisi, gorusulen_yakinlik, adres_durumu,
  magduriyet, magduriyet_diger,
  acil_ihtiyac, acil_ihtiyac_diger, giyim_bedenleri,
  yardim_kurumlari, yardim_turleri, mal_varligi,
  ev_esyalari, ev_esyalari_diger,
  ev_mulkiyet, kira_tutari, kira_ev_problemi, ev_tipi, oda_sayisi, ev_durum,
  gelir, gider, dusunceler, aciliyet, vakif_gorevlisi, tespit_tarihi
)
select
  b.vaka_id, 'ORNEK-20261201-100019', 'Yusuf Şimşek', '10000000019', 'Gündoğan', '5301000019',
  'Gül Şimşek', 'Eşi', 'Adreste bulundu',
  array['Düşük gelirli'], null,
  array['Gıda', 'Eğitim'], array[]::text[],
  '[]'::jsonb,
  array['Yok'], array['Yok'], array['Yok'],
  array['Yok'], array[]::text[],
  'Kira', 8000, false, 'Daire', '2+1', array['Normal', 'Doğalgazlı'],
  '{"maas":18000}'::jsonb, '{"kira":8000,"dogalgaz":1100,"elektrik":600,"mutfak":6500}'::jsonb,
  'Dönemsel gıda ve okul başlangıcında kırtasiye desteği yeterli olacaktır.',
  3, 'Ahmet Yılmaz', current_date - 12
from b;

-- 20) ORTA: 2 öğrencili aile, Eğitim + Giyim (2 kişi) + Masa/Sandalye eksik → Ev eşyası, Kendi evi
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100020', 'Nermin Yavuz', '10000000020', '5301000020', 'Ege', 'ziyaret_edildi')
  returning id
),
b as (
  insert into public.basvuru_formlari (
    vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
    medeni_hali, uyrugu, aile_nufusu, esi_hayatta,
    ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
    telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
    calisan_fert_sayisi, anne_baba_birlikte, baba_calisiyor, anne_calisiyor, anne_isi, anne_aylik_gelir,
    beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
  )
  select
    v.id, 'İki çocuğumun okul kıyafeti ve çalışma masası eksiği var.',
    '10000000020', 'Nermin', 'Yavuz', 'Bayan', 'Balıkesir', '1980-08-19',
    'Boşanmış', 'T.C.', 3, true,
    'Türkiye', 'Balıkesir', 'Karesi', 'Ege', 'Ege Cd.', '17. Sk.', 'Mert Apt', '2', '3',
    '5301000020', '5301000020', array['SSK'], 'Kendi evi', null,
    1, false, false, true, 'Aşçı yardımcısı', 17002, true, current_date - 15,
    '[{"adi_soyadi":"Kaan Yavuz","yakinlik":"Oğul","cinsiyet":"Bay","yas":"15","medeni_hali":"Bekar","tahsili":"Lise","saglik_durumu":"Sağlıklı"},{"adi_soyadi":"İrem Yavuz","yakinlik":"Kız","cinsiyet":"Bayan","yas":"13","medeni_hali":"Bekar","tahsili":"Ortaokul","saglik_durumu":"Sağlıklı"}]'::jsonb,
    '[]'::jsonb
  from v
  returning vaka_id
)
insert into public.tespit_formlari (
  vaka_id, kayit_no, adi_soyadi, tc_kimlik, mahalle, telefon,
  gorusulen_kisi, gorusulen_yakinlik, adres_durumu,
  magduriyet, magduriyet_diger,
  acil_ihtiyac, acil_ihtiyac_diger, giyim_bedenleri,
  yardim_kurumlari, yardim_turleri, mal_varligi,
  ev_esyalari, ev_esyalari_diger,
  ev_mulkiyet, kira_tutari, kira_ev_problemi, ev_tipi, oda_sayisi, ev_durum,
  gelir, gider, dusunceler, aciliyet, vakif_gorevlisi, tespit_tarihi
)
select
  b.vaka_id, 'ORNEK-20261201-100020', 'Nermin Yavuz', '10000000020', 'Ege', '5301000020',
  'Nermin Yavuz', 'Kendisi', 'Adreste bulundu',
  array['Düşük gelirli'], null,
  array['Eğitim', 'Giyim', 'Ev eşyası'], array[]::text[],
  '[{"ayakkabi_no":"42","beden":"M"},{"ayakkabi_no":"37","beden":"S"}]'::jsonb,
  array['Yok'], array['Yok'], array['Ev'],
  array['Masa / Sandalye'], array['Çalışma masası'],
  'Kendi evi', null, false, 'Daire', '2+1', array['Normal', 'Doğalgazlı'],
  '{"maas":17002}'::jsonb, '{"dogalgaz":1200,"elektrik":700,"su":350,"mutfak":8500}'::jsonb,
  'Çocuklar başarılı öğrenciler; giyim ve çalışma masası desteği ile rahatlayacaklar.',
  3, 'Osman Demir', current_date - 13
from b;

-- 21) ORTA: Yeni doğum yapan aile, Diğer acil ihtiyaç (bebek bezi/mama) + Beşik/Yatak eksik → Ev eşyası, Kira
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100021', 'Burak Güneş', '10000000021', '5301000021', 'Sütlüce', 'ziyaret_edildi')
  returning id
),
b as (
  insert into public.basvuru_formlari (
    vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
    medeni_hali, uyrugu, aile_nufusu, esinin_adi, esi_hayatta,
    ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
    telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
    calisan_fert_sayisi, anne_baba_birlikte, baba_calisiyor, baba_isi, baba_aylik_gelir, anne_calisiyor,
    beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
  )
  select
    v.id, 'İkiz bebeklerimiz doğdu, bebek bezi, mama ve yatak konusunda destek bekliyoruz.',
    '10000000021', 'Burak', 'Güneş', 'Bay', 'Balıkesir', '1993-05-04',
    'Evli', 'T.C.', 4, 'Esra Güneş', true,
    'Türkiye', 'Balıkesir', 'Altıeylül', 'Sütlüce', 'Sütlüce Cd.', '19. Sk.', 'Sevgi Apt', '7', '2',
    '5301000021', '5301000021', array['SSK'], 'Kira', 9500,
    1, true, true, 'Kurye', 19000, false, true, current_date - 16,
    '[{"adi_soyadi":"Eymen Güneş","yakinlik":"Oğul","cinsiyet":"Bay","yas":"0","medeni_hali":"Bekar","tahsili":"Yok","saglik_durumu":"Sağlıklı"},{"adi_soyadi":"Asel Güneş","yakinlik":"Kız","cinsiyet":"Bayan","yas":"0","medeni_hali":"Bekar","tahsili":"Yok","saglik_durumu":"Sağlıklı"}]'::jsonb,
    '[]'::jsonb
  from v
  returning vaka_id
)
insert into public.tespit_formlari (
  vaka_id, kayit_no, adi_soyadi, tc_kimlik, mahalle, telefon,
  gorusulen_kisi, gorusulen_yakinlik, adres_durumu,
  magduriyet, magduriyet_diger,
  acil_ihtiyac, acil_ihtiyac_diger, giyim_bedenleri,
  yardim_kurumlari, yardim_turleri, mal_varligi,
  ev_esyalari, ev_esyalari_diger,
  ev_mulkiyet, kira_tutari, kira_ev_problemi, ev_tipi, oda_sayisi, ev_durum,
  gelir, gider, dusunceler, aciliyet, vakif_gorevlisi, tespit_tarihi
)
select
  b.vaka_id, 'ORNEK-20261201-100021', 'Burak Güneş', '10000000021', 'Sütlüce', '5301000021',
  'Esra Güneş', 'Eşi', 'Adreste bulundu',
  array['Düşük gelirli'], null,
  array['Gıda', 'Ev eşyası', 'Diğer'], array['Bebek bezi (2 numara)', 'Devam sütü / mama'],
  '[]'::jsonb,
  array['Yok'], array['Yok'], array['Yok'],
  array['Yatak / Baza'], array['Bebek beşiği'],
  'Kira', 9500, false, 'Daire', '2+1', array['Normal', 'Doğalgazlı'],
  '{"maas":19000}'::jsonb, '{"kira":9500,"dogalgaz":1300,"elektrik":650,"mutfak":7000}'::jsonb,
  'İkiz bebekler nedeniyle ilk 6 ay bez/mama ve beşik desteği sağlanması faydalı olur.',
  3, 'Ahmet Yılmaz', current_date - 14
from b;

-- =============================================================================
-- BÖLÜM F: ZİYARET EDİLDİ — DÜŞÜK (22–23) — 1. Form + 2. Form
-- =============================================================================

-- 22) DÜŞÜK: Sadece Ramazan/Kurban dönemsel gıda, Eksik eşya = Yok, Kendi evi
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100022', 'İsmail Çetin', '10000000022', '5301000022', 'Hacı İsmail', 'ziyaret_edildi')
  returning id
),
b as (
  insert into public.basvuru_formlari (
    vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
    medeni_hali, uyrugu, aile_nufusu, esinin_adi, esi_hayatta,
    ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
    telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
    calisan_fert_sayisi, anne_baba_birlikte, baba_calisiyor, anne_calisiyor,
    beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
  )
  select
    v.id, 'Emekli maaşıyla geçiniyoruz, Ramazan ve Kurban dönemlerinde destek alabilirsek seviniriz.',
    '10000000022', 'İsmail', 'Çetin', 'Bay', 'Balıkesir', '1957-09-01',
    'Evli', 'T.C.', 2, 'Ayten Çetin', true,
    'Türkiye', 'Balıkesir', 'Karesi', 'Hacı İsmail', 'Hacı İsmail Cd.', '4. Sk.', 'Müstakil', '11', '1',
    '5301000022', '5301000022', array['SSK'], 'Kendi evi', null,
    0, true, false, false, true, current_date - 18,
    '[]'::jsonb, '[]'::jsonb
  from v
  returning vaka_id
)
insert into public.tespit_formlari (
  vaka_id, kayit_no, adi_soyadi, tc_kimlik, mahalle, telefon,
  gorusulen_kisi, gorusulen_yakinlik, adres_durumu,
  magduriyet, magduriyet_diger,
  acil_ihtiyac, acil_ihtiyac_diger, giyim_bedenleri,
  yardim_kurumlari, yardim_turleri, mal_varligi,
  ev_esyalari, ev_esyalari_diger,
  ev_mulkiyet, kira_tutari, kira_ev_problemi, ev_tipi, oda_sayisi, ev_durum,
  gelir, gider, dusunceler, aciliyet, vakif_gorevlisi, tespit_tarihi
)
select
  b.vaka_id, 'ORNEK-20261201-100022', 'İsmail Çetin', '10000000022', 'Hacı İsmail', '5301000022',
  'İsmail Çetin', 'Kendisi', 'Adreste bulundu',
  array['Yaşlı / Kimsesiz'], null,
  array['Gıda'], array[]::text[],
  '[]'::jsonb,
  array['Yok'], array['Yok'], array['Ev'],
  array['Yok'], array[]::text[],
  'Kendi evi', null, false, 'Müstakil', '2+1', array['Normal', 'Doğalgazlı'],
  '{"emekli":12500}'::jsonb, '{"dogalgaz":1000,"elektrik":500,"su":250,"mutfak":5500}'::jsonb,
  'Temel ihtiyaçlarını karşılıyorlar; sadece Ramazan kolisi ve kurban eti listesine eklenebilir.',
  1, 'Osman Demir', current_date - 16
from b;

-- 23) DÜŞÜK: Yakacak desteği isteyen emekli, Eksik eşya = Yok, Lojman/Yakın evi
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100023', 'Şaban Kılıç', '10000000023', '5301000023', 'Kuva-yi Milliye', 'ziyaret_edildi')
  returning id
),
b as (
  insert into public.basvuru_formlari (
    vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
    medeni_hali, uyrugu, aile_nufusu, esi_hayatta,
    ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
    telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
    calisan_fert_sayisi, anne_baba_birlikte, baba_calisiyor, anne_calisiyor,
    beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
  )
  select
    v.id, 'Kışlık kömür desteğine başvuruyorum.',
    '10000000023', 'Şaban', 'Kılıç', 'Bay', 'Sındırgı', '1954-01-10',
    'Dul', 'T.C.', 1, false,
    'Türkiye', 'Balıkesir', 'Karesi', 'Kuva-yi Milliye', 'Mimar Sinan', '25. Sk.', 'Müstakil', '9', '1',
    '5301000023', '5301000023', array['Bağ-Kur'], 'Lojman', null,
    0, false, false, false, true, current_date - 20,
    '[]'::jsonb, '[]'::jsonb
  from v
  returning vaka_id
)
insert into public.tespit_formlari (
  vaka_id, kayit_no, adi_soyadi, tc_kimlik, mahalle, telefon,
  gorusulen_kisi, gorusulen_yakinlik, adres_durumu,
  magduriyet, magduriyet_diger,
  acil_ihtiyac, acil_ihtiyac_diger, giyim_bedenleri,
  yardim_kurumlari, yardim_turleri, mal_varligi,
  ev_esyalari, ev_esyalari_diger,
  ev_mulkiyet, kira_tutari, kira_ev_problemi, ev_tipi, oda_sayisi, ev_durum,
  gelir, gider, dusunceler, aciliyet, vakif_gorevlisi, tespit_tarihi
)
select
  b.vaka_id, 'ORNEK-20261201-100023', 'Şaban Kılıç', '10000000023', 'Kuva-yi Milliye', '5301000023',
  'Şaban Kılıç', 'Kendisi', 'Adreste bulundu',
  array['Yaşlı / Kimsesiz'], null,
  array['Yakacak'], array[]::text[],
  '[]'::jsonb,
  array['Yok'], array['Yok'], array['Yok'],
  array['Yok'], array[]::text[],
  'Lojman', null, false, 'Müstakil', '1+1', array['Normal', 'Sobalı'],
  '{"emekli":12500}'::jsonb, '{"elektrik":450,"su":200,"mutfak":4500}'::jsonb,
  'Kış başında tek seferlik yakacak desteği verilmesi yeterli.',
  2, 'Ahmet Yılmaz', current_date - 18
from b;

-- =============================================================================
-- BÖLÜM G: RET (24) — Yerinde Tespitte İhtiyaç Sahibi Olmadığı Belirlendi
-- =============================================================================

-- 24) RET: Kendi aracı ve 2 dairesi var, gelir yeterli → durum = ret
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100024', 'Orhan Başaran', '10000000024', '5301000024', 'Bahçelievler', 'ret')
  returning id
),
b as (
  insert into public.basvuru_formlari (
    vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
    medeni_hali, uyrugu, aile_nufusu, esinin_adi, esi_hayatta,
    ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
    telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
    calisan_fert_sayisi, anne_baba_birlikte, baba_calisiyor, baba_isi, baba_aylik_gelir, anne_calisiyor,
    beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
  )
  select
    v.id, 'Gıda ve nakdi yardım talebinde bulunuyorum.',
    '10000000024', 'Orhan', 'Başaran', 'Bay', 'Balıkesir', '1976-04-25',
    'Evli', 'T.C.', 3, 'Nalan Başaran', true,
    'Türkiye', 'Balıkesir', 'Altıeylül', 'Bahçelievler', 'Atatürk Cd.', '60. Sk.', 'Elit Apt', '4', '8',
    '5301000024', '5301000024', array['SSK'], 'Kendi evi', null,
    2, true, true, 'Esnaf', 45000, true, true, current_date - 22,
    '[]'::jsonb, '[]'::jsonb
  from v
  returning vaka_id
)
insert into public.tespit_formlari (
  vaka_id, kayit_no, adi_soyadi, tc_kimlik, mahalle, telefon,
  gorusulen_kisi, gorusulen_yakinlik, adres_durumu,
  magduriyet, magduriyet_diger,
  acil_ihtiyac, acil_ihtiyac_diger, giyim_bedenleri,
  yardim_kurumlari, yardim_turleri, mal_varligi,
  ev_esyalari, ev_esyalari_diger,
  ev_mulkiyet, kira_tutari, kira_ev_problemi, ev_tipi, oda_sayisi, ev_durum,
  gelir, gider, dusunceler, aciliyet, vakif_gorevlisi, tespit_tarihi
)
select
  b.vaka_id, 'ORNEK-20261201-100024', 'Orhan Başaran', '10000000024', 'Bahçelievler', '5301000024',
  'Orhan Başaran', 'Kendisi', 'Adreste bulundu',
  array['Diğer'], 'Maddi ihtiyaç tespit edilmedi',
  array['Gıda'], array[]::text[],
  '[]'::jsonb,
  array['Yok'], array['Yok'], array['Ev', 'Araba'],
  array['Yok'], array[]::text[],
  'Kendi evi', null, false, 'Daire', '3+1', array['İyi', 'Doğalgazlı'],
  '{"maas":45000,"kira_geliri":15000}'::jsonb, '{"dogalgaz":1800,"elektrik":1100,"mutfak":12000}'::jsonb,
  'Yerinde incelemede ailenin düzenli yüksek geliri, kendi evi ve aracı olduğu görüldü. Yardım kriterlerine uymadığından reddedildi.',
  1, 'Osman Demir', current_date - 20
from b;

-- =============================================================================
-- EKSTRA DETAYLI FİLTRE TEST KAYITLARI (25 - 30)
-- =============================================================================

-- 25) YETİM + Eksik eşya (Buzdolabı, Çamaşır Makinası) + Diğer (Elektrikli Süpürge, Bebek Beşiği) + Kira 8500 + Ev problemi
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100025', 'Meryem Karaca', '10000000025', '5321000025', 'Paşaalanı', 'ziyaret_edildi')
  returning id
),
b as (
  insert into public.basvuru_formlari (
    vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
    medeni_hali, uyrugu, aile_nufusu, esi_hayatta,
    ulke, il, ilce, mahalle, blok_apt, telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
    calisan_fert_sayisi, anne_baba_birlikte, beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
  )
  select
    v.id, 'Eşim vefat etti, 3 yetim çocuğumla kirada kalıyorum. Beyaz eşya ve bebek beşiği eksiğimiz var.',
    '10000000025', 'Meryem', 'Karaca', 'Bayan', 'Balıkesir', '1989-06-12',
    'Dul', 'T.C.', 4, false,
    'Türkiye', 'Balıkesir', 'Karesi', 'Paşaalanı', 'Lale Apt', '5321000025', '5321000025',
    array['Yok'], 'Kira', 8500, 0, false, true, current_date - 3, '[]'::jsonb, '[]'::jsonb
  from v returning vaka_id
)
insert into public.tespit_formlari (
  vaka_id, kayit_no, adi_soyadi, tc_kimlik, mahalle, telefon,
  gorusulen_kisi, gorusulen_yakinlik, adres_durumu,
  magduriyet, acil_ihtiyac, ev_esyalari, ev_esyalari_diger,
  ev_mulkiyet, kira_tutari, kira_ev_problemi, ev_tipi, oda_sayisi, ev_durum,
  tibbi_cihaz_gerekli, tibbi_mudahale_gerekli,
  dusunceler, aciliyet, vakif_gorevlisi, tespit_tarihi
)
select
  b.vaka_id, 'ORNEK-20261201-100025', 'Meryem Karaca', '10000000025', 'Paşaalanı', '5321000025',
  'Meryem Karaca', 'Kendisi', 'Adreste bulundu',
  array['Yetim'], array['Gıda', 'Ev Eşyası', 'Nakdi'],
  array['Buzdolabı', 'Çamaşır Makinası', 'Diğer'], array['Elektrikli Süpürge', 'Bebek Beşiği'],
  'Kira', 8500, true, 'Daire', '2+1', array['Orta hasarlı'],
  false, false,
  '3 yetim çocuklu aile. Ev sahibi kira artışı için baskı yapıyor, buzdolabı ve elektrikli süpürge acil gerekli.',
  1, 'Osman Demir', current_date - 2
from b;

-- 26) YETİM + Tıbbi cihaz + Tıbbi müdahale + Kira 11000 + Hasarlı ev + Aciliyet 1
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100026', 'Hacer Yıldırım', '10000000026', '5331000026', 'Gümüşçeşme', 'ziyaret_edildi')
  returning id
),
b as (
  insert into public.basvuru_formlari (
    vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
    medeni_hali, uyrugu, aile_nufusu, esi_hayatta,
    ulke, il, ilce, mahalle, blok_apt, telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
    calisan_fert_sayisi, anne_baba_birlikte, beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
  )
  select
    v.id, 'Yetim oğlum için solunum cihazı ve ameliyat desteği gerekiyor.',
    '10000000026', 'Hacer', 'Yıldırım', 'Bayan', 'Balıkesir', '1984-02-18',
    'Dul', 'T.C.', 3, false,
    'Türkiye', 'Balıkesir', 'Altıeylül', 'Gümüşçeşme', 'Çınar Apt', '5331000026', '5331000026',
    array['Yeşil Kart'], 'Kira', 11000, 0, false, true, current_date - 1, '[]'::jsonb, '[]'::jsonb
  from v returning vaka_id
)
insert into public.tespit_formlari (
  vaka_id, kayit_no, adi_soyadi, tc_kimlik, mahalle, telefon,
  gorusulen_kisi, gorusulen_yakinlik, adres_durumu,
  magduriyet, acil_ihtiyac, ev_esyalari, ev_esyalari_diger,
  ev_mulkiyet, kira_tutari, kira_ev_problemi, ev_tipi, oda_sayisi, ev_durum,
  tibbi_cihaz_gerekli, tibbi_mudahale_gerekli,
  dusunceler, aciliyet, vakif_gorevlisi, tespit_tarihi
)
select
  b.vaka_id, 'ORNEK-20261201-100026', 'Hacer Yıldırım', '10000000026', 'Gümüşçeşme', '5331000026',
  'Hacer Yıldırım', 'Kendisi', 'Adreste bulundu',
  array['Yetim', 'Kronik Hastalık'], array['Sağlık / İlaç', 'Nakdi', 'Gıda'],
  array['Isıtıcı / Soba'], array[]::text[],
  'Kira', 11000, true, 'Daire', '2+1', array['Hasarlı'],
  true, true,
  'Çocuğun nebulizatör/solunum cihazı ve acil cerrahi müdahale ihtiyacı var. 1. derece öncelikli.',
  1, 'Osman Demir', current_date
from b;

-- 27) YETİM + Eksik eşya (Fırın, Halı) + Diğer (Tül Perde) + Müstakil ev + Aciliyet 2
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100027', 'Sümeyye Özkan', '10000000027', '5341000027', 'Dinkçiler', 'ziyaret_edildi')
  returning id
),
b as (
  insert into public.basvuru_formlari (
    vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
    medeni_hali, uyrugu, aile_nufusu, esi_hayatta,
    ulke, il, ilce, mahalle, blok_apt, telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
    calisan_fert_sayisi, anne_baba_birlikte, beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
  )
  select
    v.id, 'İki yetim kızımla müstakil evde yaşıyoruz, halı ve perde eksiğimiz var.',
    '10000000027', 'Sümeyye', 'Özkan', 'Bayan', 'Balıkesir', '1991-11-05',
    'Dul', 'T.C.', 3, false,
    'Türkiye', 'Balıkesir', 'Altıeylül', 'Dinkçiler', 'Müstakil 12', '5341000027', '5341000027',
    array['Yok'], 'Kira', 7000, 0, false, true, current_date - 5, '[]'::jsonb, '[]'::jsonb
  from v returning vaka_id
)
insert into public.tespit_formlari (
  vaka_id, kayit_no, adi_soyadi, tc_kimlik, mahalle, telefon,
  gorusulen_kisi, gorusulen_yakinlik, adres_durumu,
  magduriyet, acil_ihtiyac, ev_esyalari, ev_esyalari_diger,
  ev_mulkiyet, kira_tutari, kira_ev_problemi, ev_tipi, oda_sayisi, ev_durum,
  tibbi_cihaz_gerekli, tibbi_mudahale_gerekli,
  dusunceler, aciliyet, vakif_gorevlisi, tespit_tarihi
)
select
  b.vaka_id, 'ORNEK-20261201-100027', 'Sümeyye Özkan', '10000000027', 'Dinkçiler', '5341000027',
  'Sümeyye Özkan', 'Kendisi', 'Adreste bulundu',
  array['Yetim'], array['Ev Eşyası', 'Gıda'],
  array['Fırın', 'Halı', 'Diğer'], array['Tül Perde', 'Mutfak Masası'],
  'Kira', 7000, false, 'Müstakil', '2+1', array['Normal'],
  false, false,
  'Ev temiz fakat fırın, halı ve tül perde eksiği mevcut.',
  2, 'Osman Demir', current_date - 4
from b;

-- 28) ENGELLİ + Anne-baba birlikte (true) + Tıbbi cihaz (true) + Kira 6500 + Ev problemi + Aciliyet 3
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100028', 'İbrahim Çelik', '10000000028', '5351000028', 'Toygar', 'ziyaret_edildi')
  returning id
),
b as (
  insert into public.basvuru_formlari (
    vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
    medeni_hali, uyrugu, aile_nufusu, esi_hayatta,
    ulke, il, ilce, mahalle, blok_apt, telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
    calisan_fert_sayisi, anne_baba_birlikte, beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
  )
  select
    v.id, 'Engelli çocuğumuz için akülü tekerlekli sandalye ve kira desteği istiyoruz.',
    '10000000028', 'İbrahim', 'Çelik', 'Bay', 'Balıkesir', '1980-08-22',
    'Evli', 'T.C.', 5, true,
    'Türkiye', 'Balıkesir', 'Karesi', 'Toygar', 'Yıldız Apt', '5351000028', '5351000028',
    array['SSK'], 'Kira', 6500, 1, true, true, current_date - 6, '[]'::jsonb, '[]'::jsonb
  from v returning vaka_id
)
insert into public.tespit_formlari (
  vaka_id, kayit_no, adi_soyadi, tc_kimlik, mahalle, telefon,
  gorusulen_kisi, gorusulen_yakinlik, adres_durumu,
  magduriyet, acil_ihtiyac, ev_esyalari, ev_esyalari_diger,
  ev_mulkiyet, kira_tutari, kira_ev_problemi, ev_tipi, oda_sayisi, ev_durum,
  tibbi_cihaz_gerekli, tibbi_mudahale_gerekli,
  dusunceler, aciliyet, vakif_gorevlisi, tespit_tarihi
)
select
  b.vaka_id, 'ORNEK-20261201-100028', 'İbrahim Çelik', '10000000028', 'Toygar', '5351000028',
  'İbrahim Çelik', 'Kendisi', 'Adreste bulundu',
  array['Engelli'], array['Sağlık / İlaç', 'Kira'],
  array['Yok'], array[]::text[],
  'Kira', 6500, true, 'Daire', '3+1', array['Normal'],
  true, false,
  'Anne baba birlikte, baba asgari ücretli; engelli çocuk için tekerlekli sandalye gerekiyor.',
  3, 'Osman Demir', current_date - 5
from b;

-- 29) İŞSİZ + Anne-baba birlikte (true) + Eksik eşya (Çalışma Masası, Ranza) + Diğer (Ütü Masası) + Kira 14000 + Aciliyet 4
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100029', 'Yusuf Aydın', '10000000029', '5361000029', 'Plevne', 'ziyaret_edildi')
  returning id
),
b as (
  insert into public.basvuru_formlari (
    vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
    medeni_hali, uyrugu, aile_nufusu, esi_hayatta,
    ulke, il, ilce, mahalle, blok_apt, telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
    calisan_fert_sayisi, anne_baba_birlikte, beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
  )
  select
    v.id, 'İşten çıkarıldım, 2 öğrenci çocuğum var. Kira ve ev eşyası desteğine ihtiyacımız var.',
    '10000000029', 'Yusuf', 'Aydın', 'Bay', 'Balıkesir', '1983-03-14',
    'Evli', 'T.C.', 4, true,
    'Türkiye', 'Balıkesir', 'Altıeylül', 'Plevne', 'Güneş Apt', '5361000029', '5361000029',
    array['Yok'], 'Kira', 14000, 0, true, true, current_date - 7, '[]'::jsonb, '[]'::jsonb
  from v returning vaka_id
)
insert into public.tespit_formlari (
  vaka_id, kayit_no, adi_soyadi, tc_kimlik, mahalle, telefon,
  gorusulen_kisi, gorusulen_yakinlik, adres_durumu,
  magduriyet, acil_ihtiyac, ev_esyalari, ev_esyalari_diger,
  ev_mulkiyet, kira_tutari, kira_ev_problemi, ev_tipi, oda_sayisi, ev_durum,
  tibbi_cihaz_gerekli, tibbi_mudahale_gerekli,
  dusunceler, aciliyet, vakif_gorevlisi, tespit_tarihi
)
select
  b.vaka_id, 'ORNEK-20261201-100029', 'Yusuf Aydın', '10000000029', 'Plevne', '5361000029',
  'Yusuf Aydın', 'Kendisi', 'Adreste bulundu',
  array['İşsiz'], array['Gıda', 'Ev Eşyası', 'Eğitim / Kırtasiye'],
  array['Diğer'], array['Ütü Masası', 'Çalışma Masası'],
  'Kira', 14000, false, 'Daire', '3+1', array['Normal'],
  false, false,
  'Anne baba birlikte, geçici işsizlik durumu. Çocuklar için çalışma masası ve gıda kolisi uygun.',
  4, 'Osman Demir', current_date - 6
from b;

-- 30) YETİM + Tıbbi müdahale (true) + Tahsis edilmiş ev + Orta hasarlı + Aciliyet 2
with v as (
  insert into public.vakalar (kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum)
  values ('ORNEK-20261201-100030', 'Zeynep Koç', '10000000030', '5371000030', 'Sakarya', 'ziyaret_edildi')
  returning id
),
b as (
  insert into public.basvuru_formlari (
    vaka_id, dilekce, tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi,
    medeni_hali, uyrugu, aile_nufusu, esi_hayatta,
    ulke, il, ilce, mahalle, blok_apt, telefon, cep, sosyal_guvence, oturdugu_ev, kira_tutari,
    calisan_fert_sayisi, anne_baba_birlikte, beyan_onay, basvuru_tarihi, bakmakla_yukumlu, diger_fertler
  )
  select
    v.id, 'Yetim çocuğumun göz ameliyatı için destek talep ediyorum.',
    '10000000030', 'Zeynep', 'Koç', 'Bayan', 'Balıkesir', '1987-09-30',
    'Dul', 'T.C.', 2, false,
    'Türkiye', 'Balıkesir', 'Karesi', 'Sakarya', 'Belediye Konutları', '5371000030', '5371000030',
    array['Yeşil Kart'], 'Tahsis Edilmiş', null, 0, false, true, current_date - 2, '[]'::jsonb, '[]'::jsonb
  from v returning vaka_id
)
insert into public.tespit_formlari (
  vaka_id, kayit_no, adi_soyadi, tc_kimlik, mahalle, telefon,
  gorusulen_kisi, gorusulen_yakinlik, adres_durumu,
  magduriyet, acil_ihtiyac, ev_esyalari, ev_esyalari_diger,
  ev_mulkiyet, kira_tutari, kira_ev_problemi, ev_tipi, oda_sayisi, ev_durum,
  tibbi_cihaz_gerekli, tibbi_mudahale_gerekli,
  dusunceler, aciliyet, vakif_gorevlisi, tespit_tarihi
)
select
  b.vaka_id, 'ORNEK-20261201-100030', 'Zeynep Koç', '10000000030', 'Sakarya', '5371000030',
  'Zeynep Koç', 'Kendisi', 'Adreste bulundu',
  array['Yetim'], array['Sağlık / İlaç', 'Gıda'],
  array['Buzdolabı'], array[]::text[],
  'Tahsis edilmiş', null, false, 'Daire', '1+1', array['Orta hasarlı'],
  false, true,
  'Belediye tarafından tahsis edilen evde kalıyorlar. Yetim çocuğun göz ameliyatı için destek gerekli.',
  2, 'Osman Demir', current_date - 1
from b;

-- =============================================================================
-- BÖLÜM Z: İhtiyaç puanı sütunları (SETUP.sql)
-- =============================================================================
-- Skorlar panel açılınca `ihtiyacSkoru.ts` (sürüm 2) ile form verisinden
-- otomatik hesaplanır. Burada skorları boş bırakıp backfill’i tetikliyoruz.
--   • 1–10  → yalnız 1. form → basvuru_ihtiyac_skoru dolar, ihtiyac_skoru null kalır
--   • 11–30 → 1.+2. form → nihai ihtiyac_skoru (0–100) + detay yazılır

update public.vakalar
set
  basvuru_ihtiyac_skoru = null,
  ihtiyac_skoru = null,
  ihtiyac_skoru_detay = '{}'::jsonb
where kayit_no like 'ORNEK-%';

-- =============================================================================
-- Örnek stok (001_stok_takip.sql gerekir)
-- =============================================================================
do $$
begin
  if to_regclass('public.stok_urunleri') is null then
    raise notice 'stok_urunleri yok — 001_stok_takip.sql atlandı';
    return;
  end if;

  insert into public.stok_urunleri (urun_adi, adet, birim, ek_bilgi) values
    ('Gıda kolisi (standart)', 48, 'koli', 'ORNEK'),
    ('Pirinç', 120, 'kg', 'ORNEK'),
    ('Ayçiçek yağı', 60, 'litre', 'ORNEK'),
    ('Bebek bezi (paket)', 35, 'paket', 'ORNEK'),
    ('Battaniye', 22, 'adet', 'ORNEK'),
    ('Okul kırtasiye seti', 40, 'takim', 'ORNEK'),
    ('Nakdi yardım havuzu', 15000, 'tl', 'ORNEK');
end $$;

-- =============================================================================
-- Örnek bağışçılar + vekalet (002_bagiscilar.sql gerekir)
-- =============================================================================
do $$
begin
  if to_regclass('public.bagiscilar') is null then
    raise notice 'bagiscilar yok — 002_bagiscilar.sql atlandı';
    return;
  end if;

  insert into public.bagiscilar (
    isim, soyisim, telefon, vekalet_isim, vekalet_telefon,
    tutar, siklik, ek_not, odeme_tarihleri, toplam_bagis
  ) values
  (
    'Mehmet', 'Öztürk', '5321112233',
    'Ayşe Öztürk', '5321112244',
    1000, 'ayda_bir', 'ORNEK',
    jsonb_build_array(
      jsonb_build_object('tarih', (current_date - 5)::text, 'tutar', 1000),
      jsonb_build_object('tarih', (current_date - 35)::text, 'tutar', 1000)
    ),
    5000
  ),
  (
    'Fatma', 'Kaya', '5332223344',
    'Ali Kaya', '5332223355',
    500, 'iki_haftada_bir', 'ORNEK',
    jsonb_build_array(
      jsonb_build_object('tarih', (current_date - 3)::text, 'tutar', 500)
    ),
    2500
  ),
  (
    'Hasan', 'Demir', '5343334455',
    'Zeynep Demir', '5343334466',
    2000, 'karisik', 'ORNEK',
    jsonb_build_array(
      jsonb_build_object('tarih', (current_date - 40)::text, 'tutar', 1500),
      jsonb_build_object('tarih', (current_date - 100)::text, 'tutar', 2000)
    ),
    8000
  ),
  (
    'Elif', 'Şahin', '5354445566',
    'Murat Şahin', '5354445577',
    750, 'uc_ayda_bir', 'ORNEK',
    '[]'::jsonb,
    0
  );
end $$;

-- Özet kontrol (isteğe bağlı)
-- select kayit_no, durum, basvuru_ihtiyac_skoru, ihtiyac_skoru
-- from public.vakalar where kayit_no like 'ORNEK-%' order by kayit_no;
