-- =============================================================================
-- Migration 001: Dernek Stok Takip Tablosu (stok_urunleri)
-- =============================================================================
-- Bu dosya SETUP.sql'den bağımsızdır; mevcut diğer tabloları ve verileri ETKİLEMEZ.
-- Yalnızca stok_urunleri tablosunu sıfırdan kurar (Adet / Kg / Litre / Paket / Koli / Çuval / Takım / TL).
-- Supabase SQL Editor'de tek başına çalıştırabilirsiniz.
-- =============================================================================

drop table if exists public.stok_urunleri cascade;

create table public.stok_urunleri (
  id uuid primary key default gen_random_uuid(),
  urun_adi text not null,
  adet numeric not null default 0 check (adet >= 0),
  birim text not null default 'adet' check (
    birim in ('adet', 'kg', 'litre', 'paket', 'koli', 'cuval', 'takim', 'tl')
  ),
  ek_bilgi text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index stok_urunleri_urun_adi_idx
  on public.stok_urunleri (urun_adi);

create index stok_urunleri_updated_at_idx
  on public.stok_urunleri (updated_at desc);

alter table public.stok_urunleri enable row level security;

create policy "stok_auth_select" on public.stok_urunleri
  for select using (auth.role() = 'authenticated');

create policy "stok_auth_insert" on public.stok_urunleri
  for insert with check (auth.role() = 'authenticated');

create policy "stok_auth_update" on public.stok_urunleri
  for update using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "stok_auth_delete" on public.stok_urunleri
  for delete using (auth.role() = 'authenticated');

grant select, insert, update, delete on public.stok_urunleri to authenticated;
