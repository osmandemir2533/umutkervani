-- =============================================================================
-- Umut Kervanı Panel — sıfırdan kurulum (tek dosya)
-- =============================================================================
-- Nasıl:
-- 1) Supabase → SQL Editor → bu dosyanın TAMAMINI yapıştır → Run
-- 2) Authentication → Users → Add user (ad@gmail.com, Auto Confirm)
-- 3) .env: VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY
--
-- Mimari:
--   vakalar              = ana sayfadaki "aile kutusu" (durum akışı)
--   basvuru_formlari     = 1. form (Muhtaç Başvuru) — herkese açık link
--   tespit_formlari      = 2. form (ev ziyareti / ekip) — sadece girişli
--   basvuru_telefonlari  = başvuran telefon arşivi (kayıt silinse bile kalır; mükerrer engeli)
--
-- UYARI: DROP CASCADE — mevcut veriler silinir (sıfır kurulum).
-- =============================================================================

create extension if not exists "pgcrypto";

drop function if exists public.submit_muhtac_basvuru(jsonb);
drop function if exists public.upsert_basvuru_telefon_from_vaka() cascade;
drop table if exists public.tespit_formlari cascade;
drop table if exists public.basvuru_formlari cascade;
drop table if exists public.vakalar cascade;
drop table if exists public.basvuru_telefonlari cascade;

-- -----------------------------------------------------------------------------
-- 1) VAKALAR — aile / ihtiyaç sahibi kutusu
-- -----------------------------------------------------------------------------
-- durum: incelenecek | ziyaret_edilecek | ziyaret_edildi | ret
create table public.vakalar (
  id uuid primary key default gen_random_uuid(),
  kayit_no text,
  -- Liste özeti (1. formdan kopyalanır)
  adi_soyadi text not null default '',
  tc_kimlik text not null default '',
  telefon text,
  mahalle text,
  durum text not null default 'incelenecek'
    check (durum in ('incelenecek', 'ziyaret_edilecek', 'ziyaret_edildi', 'ret')),
  durum_notu text,
  -- İhtiyaç puanı (panel içi; 1. form 0–35, nihai 0–100 yalnız 1.+2. form doluysa)
  basvuru_ihtiyac_skoru integer
    check (basvuru_ihtiyac_skoru is null or (basvuru_ihtiyac_skoru >= 0 and basvuru_ihtiyac_skoru <= 35)),
  ihtiyac_skoru integer
    check (ihtiyac_skoru is null or (ihtiyac_skoru >= 0 and ihtiyac_skoru <= 100)),
  ihtiyac_skoru_detay jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index vakalar_kayit_no_uidx
  on public.vakalar (kayit_no)
  where kayit_no is not null and btrim(kayit_no) <> '';

create index vakalar_durum_idx on public.vakalar (durum);
create index vakalar_created_at_idx on public.vakalar (created_at desc);
create index vakalar_adi_idx on public.vakalar (adi_soyadi);
create index vakalar_tc_idx on public.vakalar (tc_kimlik);
create index vakalar_ihtiyac_skoru_idx on public.vakalar (ihtiyac_skoru desc nulls last);

-- -----------------------------------------------------------------------------
-- 1b) BAŞVURU TELEFON ARŞİVİ — kayıt silinse bile mükerrer engeli kalır
-- -----------------------------------------------------------------------------
-- Sadece normalize 5XXXXXXXXX. Anon doğrudan okuyamaz; RPC / trigger yazar.
create table public.basvuru_telefonlari (
  telefon text primary key
    check (telefon ~ '^5[0-9]{9}$'),
  first_seen_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_kayit_no text,
  last_adi_soyadi text
);

-- -----------------------------------------------------------------------------
-- 2) BAŞVURU FORMLARI — 1. form (kâğıt: Muhtaç Başvuru Formu)
-- -----------------------------------------------------------------------------
create table public.basvuru_formlari (
  id uuid primary key default gen_random_uuid(),
  vaka_id uuid not null references public.vakalar(id) on delete cascade,

  -- Dilekçe
  dilekce text,

  -- Kişi ve aile
  tc_kimlik text not null default '',
  adi text not null default '',
  soyadi text not null default '',
  cinsiyet text, -- Bay | Bayan
  dogum_yeri text,
  dogum_tarihi date,
  medeni_hali text,
  esinin_adi text,
  esinin_tc text,
  uyrugu text,
  aile_nufusu integer check (aile_nufusu is null or aile_nufusu >= 0),
  kan_grubu text,
  esi_hayatta boolean,
  es_olum_tarihi date,
  es_olum_nedeni text,

  -- İletişim
  ulke text default 'Türkiye',
  il text default 'Balıkesir',
  ilce text,
  mahalle text,
  cadde text,
  sokak text,
  blok_apt text,
  dis_kapi text,
  daire_no text,
  telefon text,
  cep text,
  email text,

  -- Sosyal güvence (çoklu)
  sosyal_guvence text[] not null default '{}',

  -- Oturduğu ev
  oturdugu_ev text, -- Kendisinin | Kira | Lojman | Sığınma | Tahsis Edilmiş | Diğer
  oturdugu_ev_diger text,
  kira_tutari numeric check (kira_tutari is null or kira_tutari >= 0),

  -- Sosyo-ekonomik
  calisan_fert_sayisi integer check (calisan_fert_sayisi is null or calisan_fert_sayisi >= 0),
  anne_baba_birlikte boolean,
  baba_calisiyor boolean,
  baba_isi text,
  baba_aylik_gelir numeric check (baba_aylik_gelir is null or baba_aylik_gelir >= 0),
  anne_calisiyor boolean,
  anne_isi text,
  anne_aylik_gelir numeric check (anne_aylik_gelir is null or anne_aylik_gelir >= 0),
  -- Diğer fertler: [{calisiyor, isi, aylik_gelir}, ...]
  diger_fertler jsonb not null default '[]'::jsonb,

  -- Bakmakla yükümlü kişiler: [{adi_soyadi, yakinlik, cinsiyet, yas, medeni_hali, tahsili, saglik_durumu}]
  -- Boş dizi = yok
  bakmakla_yukumlu jsonb not null default '[]'::jsonb,

  -- Beyan
  beyan_onay boolean not null default false,
  basvuru_tarihi date default (current_date),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index basvuru_formlari_vaka_uidx on public.basvuru_formlari (vaka_id);
create index basvuru_formlari_tc_idx on public.basvuru_formlari (tc_kimlik);

-- -----------------------------------------------------------------------------
-- 3) TESPİT FORMLARI — 2. form (ekip / ev ziyareti) — mevcut alanlar + vaka_id
-- -----------------------------------------------------------------------------
create table public.tespit_formlari (
  id uuid primary key default gen_random_uuid(),
  vaka_id uuid references public.vakalar(id) on delete cascade,

  kayit_no text,
  tc_kimlik text not null default '',
  adi_soyadi text not null default '',
  mahalle text,
  gorusulen_kisi text,
  gorusulen_yakinlik text,
  telefon text,
  adres_durumu text,

  magduriyet text[] not null default '{}',
  magduriyet_diger text,
  acil_ihtiyac text[] not null default '{}',
  acil_ihtiyac_diger text[] not null default '{}',
  -- Giyim seçilirse kişi bazlı ayakkabı & beden: [{ayakkabi_no, beden}, ...]
  giyim_bedenleri jsonb not null default '[]'::jsonb,
  yardim_kurumlari text[] not null default '{}',
  yardim_stk_adi text,
  yardim_kurumlari_diger text[] not null default '{}',
  yardim_turleri text[] not null default '{}',
  yardim_turleri_diger text[] not null default '{}',
  mal_varligi text[] not null default '{}',
  mal_varligi_diger text[] not null default '{}',
  ev_esyalari text[] not null default '{}',
  ev_esyalari_diger text[] not null default '{}',

  ev_mulkiyet text,
  ev_mulkiyet_diger text,
  kira_tutari numeric check (kira_tutari is null or kira_tutari >= 0),
  kira_ev_problemi boolean not null default false,
  ev_durum text[] not null default '{}',
  ev_durum_diger text,
  ev_tipi text,
  ev_tipi_diger text,
  ev_ozellik text[] not null default '{}',
  ev_ozellik_diger text[] not null default '{}',
  oda_sayisi text,

  gelir jsonb not null default '{}'::jsonb,
  gider jsonb not null default '{}'::jsonb,

  saglik_durumlari text[] not null default '{}',
  saglik_diger text[] not null default '{}',
  hastalar jsonb not null default '[]'::jsonb,
  devamli_hasta_sayisi integer check (devamli_hasta_sayisi is null or devamli_hasta_sayisi >= 0),
  hasta_adi text,
  saglik_aciklama text,
  tibbi_cihaz_gerekli boolean not null default false,
  tibbi_mudahale_gerekli boolean not null default false,
  engel_yuzdesi numeric check (engel_yuzdesi is null or (engel_yuzdesi >= 0 and engel_yuzdesi <= 100)),
  kronik_hasta_sayisi integer,

  dusunceler text,
  aciliyet integer not null default 0 check (aciliyet between 0 and 7),
  vakif_gorevlisi text,
  tespit_tarihi date,

  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index tespit_formlari_vaka_idx on public.tespit_formlari (vaka_id);
create index tespit_formlari_aciliyet_idx on public.tespit_formlari (aciliyet);
create index tespit_formlari_mahalle_idx on public.tespit_formlari (mahalle);
create index tespit_formlari_adi_idx on public.tespit_formlari (adi_soyadi);
create index tespit_formlari_tc_idx on public.tespit_formlari (tc_kimlik);
create index tespit_formlari_created_at_idx on public.tespit_formlari (created_at desc);

create unique index tespit_formlari_kayit_no_uidx
  on public.tespit_formlari (kayit_no)
  where kayit_no is not null and btrim(kayit_no) <> '';

-- -----------------------------------------------------------------------------
-- Triggers
-- -----------------------------------------------------------------------------
create or replace function public.uk_set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists vakalar_set_updated_at on public.vakalar;
create trigger vakalar_set_updated_at
  before update on public.vakalar
  for each row execute function public.uk_set_updated_at();

drop trigger if exists basvuru_formlari_set_updated_at on public.basvuru_formlari;
create trigger basvuru_formlari_set_updated_at
  before update on public.basvuru_formlari
  for each row execute function public.uk_set_updated_at();

drop trigger if exists tespit_formlari_set_updated_at on public.tespit_formlari;
create trigger tespit_formlari_set_updated_at
  before update on public.tespit_formlari
  for each row execute function public.uk_set_updated_at();

create or replace function public.uk_set_created_by()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if auth.uid() is not null then
    new.created_by = auth.uid();
  end if;
  return new;
end;
$$;

drop trigger if exists tespit_formlari_set_created_by on public.tespit_formlari;
create trigger tespit_formlari_set_created_by
  before insert on public.tespit_formlari
  for each row execute function public.uk_set_created_by();

-- Vaka eklenince / telefon güncellenince / silinmeden önce telefon arşivlenir
create or replace function public.upsert_basvuru_telefon_from_vaka()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tel text;
  v_kayit text;
  v_ad text;
begin
  if tg_op = 'DELETE' then
    v_tel := regexp_replace(coalesce(old.telefon, ''), '\D', '', 'g');
    v_kayit := old.kayit_no;
    v_ad := old.adi_soyadi;
  else
    v_tel := regexp_replace(coalesce(new.telefon, ''), '\D', '', 'g');
    v_kayit := new.kayit_no;
    v_ad := new.adi_soyadi;
  end if;

  if left(v_tel, 2) = '90' and length(v_tel) >= 12 then
    v_tel := substring(v_tel from 3);
  end if;
  if left(v_tel, 1) = '0' and length(v_tel) >= 10 then
    v_tel := substring(v_tel from 2);
  end if;

  if v_tel ~ '^5[0-9]{9}$' then
    insert into public.basvuru_telefonlari as t (
      telefon, last_kayit_no, last_adi_soyadi, updated_at
    ) values (
      v_tel, v_kayit, v_ad, now()
    )
    on conflict (telefon) do update set
      last_kayit_no = excluded.last_kayit_no,
      last_adi_soyadi = excluded.last_adi_soyadi,
      updated_at = now();
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists vakalar_telefon_archive_ins on public.vakalar;
create trigger vakalar_telefon_archive_ins
  after insert or update of telefon on public.vakalar
  for each row execute function public.upsert_basvuru_telefon_from_vaka();

drop trigger if exists vakalar_telefon_archive_del on public.vakalar;
create trigger vakalar_telefon_archive_del
  before delete on public.vakalar
  for each row execute function public.upsert_basvuru_telefon_from_vaka();

-- -----------------------------------------------------------------------------
-- Herkese açık başvuru RPC (anon INSERT; SELECT sızdırmaz)
-- -----------------------------------------------------------------------------
-- Frontend: supabase.rpc('submit_muhtac_basvuru', { p: { ... } })
create or replace function public.submit_muhtac_basvuru(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_kayit text;
  v_adi text;
  v_soyadi text;
  v_adsoyad text;
  v_tel text;
  v_tel_norm text;
begin
  if p is null then
    raise exception 'Başvuru verisi boş';
  end if;

  if coalesce((p->>'beyan_onay')::boolean, false) is not true then
    raise exception 'Beyan onayı zorunludur';
  end if;

  v_adi := trim(coalesce(p->>'adi', ''));
  v_soyadi := trim(coalesce(p->>'soyadi', ''));
  if v_adi = '' and v_soyadi = '' then
    raise exception 'Ad ve soyad zorunludur';
  end if;
  v_adsoyad := trim(both ' ' from (v_adi || ' ' || v_soyadi));

  -- Telefon: tam 5XXXXXXXXX (10 hane). Başta 0 / 90 kabul edilmez (istemci ile aynı).
  v_tel := regexp_replace(trim(coalesce(p->>'telefon', p->>'cep', '')), '\D', '', 'g');
  if v_tel = '' or v_tel !~ '^5[0-9]{9}$' then
    raise exception 'Telefon 5XXXXXXXXX formatında 10 hane olmalıdır (başında 0 olmasın)';
  end if;
  v_tel_norm := v_tel;

  -- Aynı telefon daha önce kullanıldı mı? (aktif kayıt + silinmiş kayıt arşivi)
  -- 5555555555: panelden 2. form ile açılan yer tutucu numara — mükerrer serbest
  if v_tel_norm <> '5555555555' and exists (
    select 1 from public.basvuru_telefonlari t where t.telefon = v_tel_norm
  ) then
    return jsonb_build_object(
      'ok', false,
      'reason', 'duplicate_phone'
    );
  end if;

  v_kayit := to_char(now(), 'YYYYMMDD-HH24MISS');

  insert into public.vakalar (
    kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle, durum
  ) values (
    v_kayit,
    v_adsoyad,
    trim(coalesce(p->>'tc_kimlik', '')),
    v_tel_norm,
    nullif(trim(coalesce(p->>'mahalle', '')), ''),
    'incelenecek'
  )
  returning id into v_id;

  insert into public.basvuru_formlari (
    vaka_id, dilekce,
    tc_kimlik, adi, soyadi, cinsiyet, dogum_yeri, dogum_tarihi, medeni_hali,
    esinin_adi, esinin_tc, uyrugu, aile_nufusu, kan_grubu,
    esi_hayatta, es_olum_tarihi, es_olum_nedeni,
    ulke, il, ilce, mahalle, cadde, sokak, blok_apt, dis_kapi, daire_no,
    telefon, cep, email,
    sosyal_guvence, oturdugu_ev, oturdugu_ev_diger, kira_tutari,
    calisan_fert_sayisi, anne_baba_birlikte,
    baba_calisiyor, baba_isi, baba_aylik_gelir,
    anne_calisiyor, anne_isi, anne_aylik_gelir,
    diger_fertler,
    bakmakla_yukumlu, beyan_onay, basvuru_tarihi
  ) values (
    v_id,
    nullif(trim(coalesce(p->>'dilekce', '')), ''),
    trim(coalesce(p->>'tc_kimlik', '')),
    v_adi,
    v_soyadi,
    nullif(trim(coalesce(p->>'cinsiyet', '')), ''),
    nullif(trim(coalesce(p->>'dogum_yeri', '')), ''),
    nullif(p->>'dogum_tarihi', '')::date,
    nullif(trim(coalesce(p->>'medeni_hali', '')), ''),
    nullif(trim(coalesce(p->>'esinin_adi', '')), ''),
    nullif(trim(coalesce(p->>'esinin_tc', '')), ''),
    nullif(trim(coalesce(p->>'uyrugu', '')), ''),
    nullif(p->>'aile_nufusu', '')::integer,
    nullif(trim(coalesce(p->>'kan_grubu', '')), ''),
    case when p ? 'esi_hayatta' and p->>'esi_hayatta' is not null and p->>'esi_hayatta' <> 'null'
      then (p->>'esi_hayatta')::boolean else null end,
    nullif(p->>'es_olum_tarihi', '')::date,
    nullif(trim(coalesce(p->>'es_olum_nedeni', '')), ''),
    coalesce(nullif(trim(coalesce(p->>'ulke', '')), ''), 'Türkiye'),
    coalesce(nullif(trim(coalesce(p->>'il', '')), ''), 'Balıkesir'),
    nullif(trim(coalesce(p->>'ilce', '')), ''),
    nullif(trim(coalesce(p->>'mahalle', '')), ''),
    nullif(trim(coalesce(p->>'cadde', '')), ''),
    nullif(trim(coalesce(p->>'sokak', '')), ''),
    nullif(trim(coalesce(p->>'blok_apt', '')), ''),
    nullif(trim(coalesce(p->>'dis_kapi', '')), ''),
    nullif(trim(coalesce(p->>'daire_no', '')), ''),
    v_tel_norm,
    v_tel_norm,
    nullif(trim(coalesce(p->>'email', '')), ''),
    coalesce(
      (select array_agg(x) from jsonb_array_elements_text(coalesce(p->'sosyal_guvence', '[]'::jsonb)) as t(x)),
      '{}'::text[]
    ),
    nullif(trim(coalesce(p->>'oturdugu_ev', '')), ''),
    nullif(trim(coalesce(p->>'oturdugu_ev_diger', '')), ''),
    nullif(p->>'kira_tutari', '')::numeric,
    nullif(p->>'calisan_fert_sayisi', '')::integer,
    case when p ? 'anne_baba_birlikte' and p->>'anne_baba_birlikte' is not null and p->>'anne_baba_birlikte' <> 'null'
      then (p->>'anne_baba_birlikte')::boolean else null end,
    case when p ? 'baba_calisiyor' and p->>'baba_calisiyor' is not null and p->>'baba_calisiyor' <> 'null'
      then (p->>'baba_calisiyor')::boolean else null end,
    nullif(trim(coalesce(p->>'baba_isi', '')), ''),
    nullif(p->>'baba_aylik_gelir', '')::numeric,
    case when p ? 'anne_calisiyor' and p->>'anne_calisiyor' is not null and p->>'anne_calisiyor' <> 'null'
      then (p->>'anne_calisiyor')::boolean else null end,
    nullif(trim(coalesce(p->>'anne_isi', '')), ''),
    nullif(p->>'anne_aylik_gelir', '')::numeric,
    coalesce(p->'diger_fertler', '[]'::jsonb),
    coalesce(p->'bakmakla_yukumlu', '[]'::jsonb),
    true,
    coalesce(nullif(p->>'basvuru_tarihi', '')::date, current_date)
  );

  return jsonb_build_object(
    'ok', true,
    'vaka_id', v_id,
    'kayit_no', v_kayit
  );
end;
$$;

revoke all on function public.submit_muhtac_basvuru(jsonb) from public;
grant execute on function public.submit_muhtac_basvuru(jsonb) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- RLS
-- -----------------------------------------------------------------------------
alter table public.vakalar enable row level security;
alter table public.vakalar force row level security;
alter table public.basvuru_formlari enable row level security;
alter table public.basvuru_formlari force row level security;
alter table public.tespit_formlari enable row level security;
alter table public.tespit_formlari force row level security;
alter table public.basvuru_telefonlari enable row level security;
alter table public.basvuru_telefonlari force row level security;

-- Anon: tablolara doğrudan erişim yok (sadece RPC)
revoke all on table public.vakalar from anon, public;
revoke all on table public.basvuru_formlari from anon, public;
revoke all on table public.tespit_formlari from anon, public;
revoke all on table public.basvuru_telefonlari from anon, public;

grant select, insert, update, delete on table public.vakalar to authenticated;
grant select, insert, update, delete on table public.basvuru_formlari to authenticated;
grant select, insert, update, delete on table public.tespit_formlari to authenticated;
-- Telefon arşivi: ekip görüntüleyebilir; yazma trigger (security definer) ile
grant select on table public.basvuru_telefonlari to authenticated;

-- vakalar
drop policy if exists "Auth vakalar select" on public.vakalar;
create policy "Auth vakalar select" on public.vakalar for select to authenticated
  using (auth.uid() is not null);
drop policy if exists "Auth vakalar insert" on public.vakalar;
create policy "Auth vakalar insert" on public.vakalar for insert to authenticated
  with check (auth.uid() is not null);
drop policy if exists "Auth vakalar update" on public.vakalar;
create policy "Auth vakalar update" on public.vakalar for update to authenticated
  using (auth.uid() is not null) with check (auth.uid() is not null);
drop policy if exists "Auth vakalar delete" on public.vakalar;
create policy "Auth vakalar delete" on public.vakalar for delete to authenticated
  using (auth.uid() is not null);

-- basvuru_formlari
drop policy if exists "Auth basvuru select" on public.basvuru_formlari;
create policy "Auth basvuru select" on public.basvuru_formlari for select to authenticated
  using (auth.uid() is not null);
drop policy if exists "Auth basvuru insert" on public.basvuru_formlari;
create policy "Auth basvuru insert" on public.basvuru_formlari for insert to authenticated
  with check (auth.uid() is not null);
drop policy if exists "Auth basvuru update" on public.basvuru_formlari;
create policy "Auth basvuru update" on public.basvuru_formlari for update to authenticated
  using (auth.uid() is not null) with check (auth.uid() is not null);
drop policy if exists "Auth basvuru delete" on public.basvuru_formlari;
create policy "Auth basvuru delete" on public.basvuru_formlari for delete to authenticated
  using (auth.uid() is not null);

-- tespit_formlari
drop policy if exists "Giris yapanlar okuyabilir" on public.tespit_formlari;
drop policy if exists "Giris yapanlar ekleyebilir" on public.tespit_formlari;
drop policy if exists "Giris yapanlar guncelleyebilir" on public.tespit_formlari;
drop policy if exists "Giris yapanlar silebilir" on public.tespit_formlari;

create policy "Auth tespit select" on public.tespit_formlari for select to authenticated
  using (auth.uid() is not null);
create policy "Auth tespit insert" on public.tespit_formlari for insert to authenticated
  with check (auth.uid() is not null);
create policy "Auth tespit update" on public.tespit_formlari for update to authenticated
  using (auth.uid() is not null) with check (auth.uid() is not null);
create policy "Auth tespit delete" on public.tespit_formlari for delete to authenticated
  using (auth.uid() is not null);

-- basvuru_telefonlari (sadece okuma; yazma trigger)
drop policy if exists "Auth telefon select" on public.basvuru_telefonlari;
create policy "Auth telefon select" on public.basvuru_telefonlari for select to authenticated
  using (auth.uid() is not null);

-- Web site duyuruları: ayrıca `SITE_DUYURULAR.sql` çalıştırın (+ Storage bucket: site-media)

/*
 * وَآتَى الْمَالَ عَلَىٰ حُبِّهِ ذَوِي الْقُرْبَىٰ وَالْيَتَامَىٰ وَالْمَسَاكِينَ
 * "Malı, sevgisine rağmen akrabaya, yetimlere, yoksullara verir." (Bakara 2/177)
 */
