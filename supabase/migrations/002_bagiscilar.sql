-- =============================================================================
-- Migration 002: Düzenli Bağışçılar Tablosu (bagiscilar)
-- =============================================================================
-- Bu dosya SETUP.sql ve 001_stok_takip.sql'den tamamen bağımsızdır;
-- mevcut diğer tabloları ve verileri ETKİLEMEZ.
-- Yalnızca bagiscilar tablosunu sıfırdan kurar.
-- Supabase SQL Editor'de tek başına çalıştırabilirsiniz.
-- =============================================================================

drop table if exists public.bagiscilar cascade;

create table public.bagiscilar (
  id uuid primary key default gen_random_uuid(),
  isim text not null,
  soyisim text not null,
  telefon text,
  -- Bağışçıya ulaşılamazsa aranacak vekalet kişisi (zorunlu)
  vekalet_isim text not null,
  vekalet_telefon text not null,
  tutar numeric not null default 0 check (tutar >= 0),
  siklik text not null default 'ayda_bir' check (
    siklik in (
      'haftalik',
      'iki_haftada_bir',
      'uc_haftada_bir',
      'ayda_bir',
      'iki_ayda_bir',
      'uc_ayda_bir',
      'alti_ayda_bir',
      'yilda_bir',
      'karisik'
    )
  ),
  ek_not text,
  -- Her eleman: { "tarih": "ISO-8601", "tutar": 1000 } (en fazla son 5 kayıt tutulur)
  odeme_tarihleri jsonb not null default '[]'::jsonb,
  -- Tüm zamanların toplam yapılan bağış tutarı (son 5 dışındakiler silinse de korunur)
  toplam_bagis numeric not null default 0 check (toplam_bagis >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index bagiscilar_isim_idx
  on public.bagiscilar (isim, soyisim);

create index bagiscilar_updated_at_idx
  on public.bagiscilar (updated_at desc);

alter table public.bagiscilar enable row level security;

create policy "bagisci_auth_select" on public.bagiscilar
  for select using (auth.role() = 'authenticated');

create policy "bagisci_auth_insert" on public.bagiscilar
  for insert with check (auth.role() = 'authenticated');

create policy "bagisci_auth_update" on public.bagiscilar
  for update using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "bagisci_auth_delete" on public.bagiscilar
  for delete using (auth.role() = 'authenticated');

grant select, insert, update, delete on public.bagiscilar to authenticated;
