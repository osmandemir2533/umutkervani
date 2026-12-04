import { supabase } from '../../lib/supabase'
import { compressImageForUpload } from '../../shared/utils/compressImage'
import {
  DUYURU_MAX_COUNT,
  SAMPLE_DUYURULAR,
  type SiteDuyuru,
} from './siteContent'

export type DuyuruInput = {
  baslik: string
  metin: string
  gorsel_urls: string[]
  link_url: string | null
  duyuru_tarihi: string | null
  yayinda?: boolean
  sira?: number
}

const SELECT_COLS =
  'id, baslik, metin, gorsel_url, gorsel_urls, link_url, duyuru_tarihi, sira, yayinda, created_at'

function normalizeUrls(row: Record<string, unknown>): string[] {
  const arr = row.gorsel_urls
  if (Array.isArray(arr)) {
    return arr.map(String).filter(Boolean)
  }
  const single = row.gorsel_url
  if (typeof single === 'string' && single.trim()) return [single.trim()]
  return []
}

function mapRow(row: Record<string, unknown>): SiteDuyuru {
  const tarih = row.duyuru_tarihi
  return {
    id: String(row.id),
    baslik: String(row.baslik ?? ''),
    metin: String(row.metin ?? ''),
    gorsel_urls: normalizeUrls(row),
    link_url: (row.link_url as string | null) ?? null,
    duyuru_tarihi: typeof tarih === 'string' && tarih ? tarih.slice(0, 10) : null,
    sira: Number(row.sira ?? 0),
    yayinda: Boolean(row.yayinda ?? true),
    created_at: row.created_at ? String(row.created_at) : undefined,
  }
}

export function storagePathFromPublicUrl(url: string): string | null {
  const markers = ['/object/public/site-media/', '/storage/v1/object/public/site-media/']
  for (const marker of markers) {
    const i = url.indexOf(marker)
    if (i !== -1) {
      try {
        return decodeURIComponent(url.slice(i + marker.length).split('?')[0])
      } catch {
        return url.slice(i + marker.length).split('?')[0]
      }
    }
  }
  return null
}

export async function removeStorageUrls(urls: string[]): Promise<void> {
  const paths = urls.map(storagePathFromPublicUrl).filter((p): p is string => Boolean(p))
  if (paths.length === 0) return
  const { error } = await supabase.storage.from('site-media').remove(paths)
  if (error) {
    console.warn('Storage silme:', error.message)
  }
}

export async function fetchPublicDuyurular(): Promise<SiteDuyuru[]> {
  const { data, error } = await supabase
    .from('site_duyurular')
    .select(SELECT_COLS)
    .eq('yayinda', true)
    .order('sira', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(DUYURU_MAX_COUNT)

  if (error || !data) {
    console.warn('site_duyurular okunamadı, örnek veri kullanılıyor:', error?.message)
    return SAMPLE_DUYURULAR
  }
  if (data.length === 0) return SAMPLE_DUYURULAR
  return data.map((r) => mapRow(r as Record<string, unknown>))
}

export async function fetchAllDuyurular(): Promise<{ data: SiteDuyuru[]; error: string | null }> {
  const { data, error } = await supabase
    .from('site_duyurular')
    .select(SELECT_COLS)
    .order('sira', { ascending: false })
    .order('created_at', { ascending: false })

  if (error) {
    return { data: [], error: error.message }
  }
  return { data: (data ?? []).map((r) => mapRow(r as Record<string, unknown>)), error: null }
}

export async function createDuyuru(input: DuyuruInput): Promise<{ error: string | null }> {
  const { count, error: countErr } = await supabase
    .from('site_duyurular')
    .select('id', { count: 'exact', head: true })

  if (countErr) return { error: countErr.message }
  if ((count ?? 0) >= DUYURU_MAX_COUNT) {
    return {
      error: `En fazla ${DUYURU_MAX_COUNT} duyuru ekleyebilirsiniz. Eskilerden silin.`,
    }
  }

  const urls = input.gorsel_urls.filter(Boolean)
  const maxSira = await getMaxSira()
  const { error } = await supabase.from('site_duyurular').insert({
    baslik: input.baslik.trim(),
    metin: input.metin.trim(),
    gorsel_urls: urls,
    gorsel_url: urls[0] ?? null,
    link_url: input.link_url?.trim() || null,
    duyuru_tarihi: input.duyuru_tarihi || null,
    yayinda: input.yayinda ?? true,
    sira: input.sira ?? maxSira + 1,
  })
  return { error: error?.message ?? null }
}

async function getMaxSira(): Promise<number> {
  const { data } = await supabase
    .from('site_duyurular')
    .select('sira')
    .order('sira', { ascending: false })
    .limit(1)
  return Number(data?.[0]?.sira ?? 0)
}

export async function updateDuyuru(
  id: string,
  input: DuyuruInput,
  previousUrls: string[] = [],
): Promise<{ error: string | null }> {
  const urls = input.gorsel_urls.filter(Boolean)
  // Kaldırılan görseller zaten removeImage ile Storage’dan silinmiş olabilir;
  // burada yalnızca DB’de kalan farkı temizleriz (güvenli tekrar deneme).
  const removed = previousUrls.filter((u) => !urls.includes(u))
  if (removed.length) await removeStorageUrls(removed)

  const { error } = await supabase
    .from('site_duyurular')
    .update({
      baslik: input.baslik.trim(),
      metin: input.metin.trim(),
      gorsel_urls: urls,
      gorsel_url: urls[0] ?? null,
      link_url: input.link_url?.trim() || null,
      duyuru_tarihi: input.duyuru_tarihi || null,
      yayinda: input.yayinda ?? true,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
  return { error: error?.message ?? null }
}

export async function deleteDuyuru(
  id: string,
  urls: string[] = [],
): Promise<{ error: string | null }> {
  if (urls.length) await removeStorageUrls(urls)
  const { error } = await supabase.from('site_duyurular').delete().eq('id', id)
  return { error: error?.message ?? null }
}

/** İki duyurunun sırasını yer değiştir */
export async function swapDuyuruSira(
  a: { id: string; sira: number },
  b: { id: string; sira: number },
): Promise<{ error: string | null }> {
  const { error: e1 } = await supabase
    .from('site_duyurular')
    .update({ sira: b.sira, updated_at: new Date().toISOString() })
    .eq('id', a.id)
  if (e1) return { error: e1.message }
  const { error: e2 } = await supabase
    .from('site_duyurular')
    .update({ sira: a.sira, updated_at: new Date().toISOString() })
    .eq('id', b.id)
  return { error: e2?.message ?? null }
}

export async function uploadDuyuruImage(
  file: File,
): Promise<{ url: string | null; error: string | null }> {
  const prepared = await compressImageForUpload(file)
  const ext = prepared.name.split('.').pop()?.toLowerCase() || 'jpg'
  const path = `duyurular/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`

  const { error } = await supabase.storage.from('site-media').upload(path, prepared, {
    cacheControl: '3600',
    upsert: false,
    contentType: prepared.type || 'image/jpeg',
  })

  if (error) {
    return { url: null, error: error.message }
  }

  const { data } = supabase.storage.from('site-media').getPublicUrl(path)
  return { url: data.publicUrl, error: null }
}

/*
 * وَبَشِّرِ الْمُؤْمِنِينَ
 */
