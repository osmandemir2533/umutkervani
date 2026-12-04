-- Web sitesi duyuruları + görsel storage (güncel)
-- Supabase SQL Editor’da TAMAMINI çalıştırın.

create table if not exists public.site_duyurular (
  id uuid primary key default gen_random_uuid(),
  baslik text not null default '',
  metin text not null,
  gorsel_url text,
  gorsel_urls text[] not null default '{}',
  link_url text,
  duyuru_tarihi date,
  sira int not null default 0,
  yayinda boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.site_duyurular
  add column if not exists baslik text not null default '';

alter table public.site_duyurular
  add column if not exists gorsel_urls text[] not null default '{}';

alter table public.site_duyurular
  add column if not exists duyuru_tarihi date;

-- Eski tek görseli diziye taşı
update public.site_duyurular
set gorsel_urls = array[gorsel_url]
where gorsel_url is not null
  and gorsel_url <> ''
  and (gorsel_urls is null or cardinality(gorsel_urls) = 0);

create index if not exists site_duyurular_yayinda_sira_idx
  on public.site_duyurular (yayinda, sira desc, created_at desc);

alter table public.site_duyurular enable row level security;
alter table public.site_duyurular force row level security;

revoke all on table public.site_duyurular from anon, public;
grant select on table public.site_duyurular to anon, authenticated;
grant insert, update, delete on table public.site_duyurular to authenticated;

drop policy if exists "Public duyuru select" on public.site_duyurular;
create policy "Public duyuru select" on public.site_duyurular
  for select to anon, authenticated
  using (yayinda = true or auth.uid() is not null);

drop policy if exists "Auth duyuru insert" on public.site_duyurular;
create policy "Auth duyuru insert" on public.site_duyurular
  for insert to authenticated
  with check (auth.uid() is not null);

drop policy if exists "Auth duyuru update" on public.site_duyurular;
create policy "Auth duyuru update" on public.site_duyurular
  for update to authenticated
  using (auth.uid() is not null) with check (auth.uid() is not null);

drop policy if exists "Auth duyuru delete" on public.site_duyurular;
create policy "Auth duyuru delete" on public.site_duyurular
  for delete to authenticated
  using (auth.uid() is not null);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-media',
  'site-media',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']::text[]
)
on conflict (id) do update
set public = true,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public site-media read" on storage.objects;
create policy "Public site-media read"
  on storage.objects for select
  to public
  using (bucket_id = 'site-media');

drop policy if exists "Auth site-media upload" on storage.objects;
create policy "Auth site-media upload"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'site-media');

drop policy if exists "Auth site-media update" on storage.objects;
create policy "Auth site-media update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'site-media')
  with check (bucket_id = 'site-media');

drop policy if exists "Auth site-media delete" on storage.objects;
create policy "Auth site-media delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'site-media');

/*
 * فَاسْتَبِقُوا الْخَيْرَاتِ
 */
