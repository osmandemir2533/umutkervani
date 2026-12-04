import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useToast } from '../../shared/toast/ToastContext'
import DuyuruImageFrame from './DuyuruImageFrame'
import {
  createDuyuru,
  deleteDuyuru,
  fetchAllDuyurular,
  removeStorageUrls,
  swapDuyuruSira,
  updateDuyuru,
  uploadDuyuruImage,
} from './duyuruApi'
import {
  DUYURU_IMAGE_HINT,
  DUYURU_MAX_COUNT,
  DUYURU_MAX_IMAGES,
  type SiteDuyuru,
} from './siteContent'

type FormState = {
  baslik: string
  metin: string
  gorsel_urls: string[]
  link_url: string
  tarihAktif: boolean
  duyuru_tarihi: string
  yayinda: boolean
}

const emptyForm: FormState = {
  baslik: '',
  metin: '',
  gorsel_urls: [],
  link_url: '',
  tarihAktif: false,
  duyuru_tarihi: new Date().toISOString().slice(0, 10),
  yayinda: true,
}

function formatTrDate(iso: string | null) {
  if (!iso) return null
  try {
    return new Intl.DateTimeFormat('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

export default function SiteDuyurularPage() {
  const { notify } = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const [items, setItems] = useState<SiteDuyuru[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [previousUrls, setPreviousUrls] = useState<string[]>([])
  /** Form açılırken var olan görseller — iptalde yeniler silinir */
  const [baselineUrls, setBaselineUrls] = useState<string[]>([])
  const [loadError, setLoadError] = useState<string | null>(null)

  async function reload() {
    setLoading(true)
    const { data, error } = await fetchAllDuyurular()
    setItems(data)
    setLoadError(error)
    setLoading(false)
  }

  useEffect(() => {
    void reload()
  }, [])

  function openNew() {
    if (items.length >= DUYURU_MAX_COUNT) {
      notify(
        `En fazla ${DUYURU_MAX_COUNT} duyuru ekleyebilirsiniz. Eskilerden silin.`,
        'error',
      )
      return
    }
    setEditingId(null)
    setForm({
      ...emptyForm,
      duyuru_tarihi: new Date().toISOString().slice(0, 10),
    })
    setPreviousUrls([])
    setBaselineUrls([])
    setFormOpen(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function startEdit(item: SiteDuyuru) {
    setEditingId(item.id)
    setForm({
      baslik: item.baslik,
      metin: item.metin,
      gorsel_urls: [...item.gorsel_urls],
      link_url: item.link_url ?? '',
      tarihAktif: Boolean(item.duyuru_tarihi),
      duyuru_tarihi: item.duyuru_tarihi || new Date().toISOString().slice(0, 10),
      yayinda: item.yayinda,
    })
    setPreviousUrls([...item.gorsel_urls])
    setBaselineUrls([...item.gorsel_urls])
    setFormOpen(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  /** İptal: formda olup kayda bağlanmamış yeni görselleri Storage’dan temizler */
  function cancelForm() {
    const orphans = form.gorsel_urls.filter((u) => !baselineUrls.includes(u))
    if (orphans.length) void removeStorageUrls(orphans)
    closeFormClean()
  }

  /** Başarılı kayıt sonrası — Storage’a dokunmaz */
  function closeFormClean() {
    setEditingId(null)
    setForm(emptyForm)
    setPreviousUrls([])
    setBaselineUrls([])
    setFormOpen(false)
  }

  async function onUpload(files: FileList | null) {
    if (!files?.length) return
    const remaining = DUYURU_MAX_IMAGES - form.gorsel_urls.length
    if (remaining <= 0) {
      notify(`En fazla ${DUYURU_MAX_IMAGES} görsel ekleyebilirsiniz.`, 'error')
      return
    }
    const list = Array.from(files).slice(0, remaining)
    setSaving(true)
    const added: string[] = []
    for (const file of list) {
      if (!file.type.startsWith('image/')) {
        notify('Yalnızca görsel dosyası yükleyin.', 'error')
        continue
      }
      const { url, error } = await uploadDuyuruImage(file)
      if (error || !url) {
        notify(
          /bucket|not found|row-level security|policy/i.test(error || '')
            ? 'Storage hazır değil. SITE_DUYURULAR.sql dosyasını tekrar çalıştırın.'
            : error || 'Görsel yüklenemedi.',
          'error',
        )
        continue
      }
      added.push(url)
    }
    setSaving(false)
    if (added.length) {
      setForm((f) => ({ ...f, gorsel_urls: [...f.gorsel_urls, ...added] }))
      setPreviousUrls((prev) => [...prev, ...added])
      notify(`${added.length} görsel yüklendi.`, 'success')
    }
  }

  async function removeImage(url: string) {
    await removeStorageUrls([url])
    setForm((f) => ({ ...f, gorsel_urls: f.gorsel_urls.filter((u) => u !== url) }))
    setPreviousUrls((prev) => prev.filter((u) => u !== url))
    notify('Görsel silindi.', 'success')
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.baslik.trim()) {
      notify('Başlık zorunlu.', 'error')
      return
    }
    if (!form.metin.trim()) {
      notify('Duyuru metni zorunlu.', 'error')
      return
    }
    setSaving(true)
    const payload = {
      baslik: form.baslik,
      metin: form.metin,
      gorsel_urls: form.gorsel_urls,
      link_url: form.link_url || null,
      duyuru_tarihi: form.tarihAktif ? form.duyuru_tarihi : null,
      yayinda: form.yayinda,
    }
    const result = editingId
      ? await updateDuyuru(editingId, payload, previousUrls)
      : await createDuyuru(payload)
    setSaving(false)
    if (result.error) {
      notify(result.error, 'error')
      return
    }
    notify(editingId ? 'Duyuru güncellendi.' : 'Duyuru eklendi.', 'success')
    closeFormClean()
    await reload()
  }

  async function onDelete(item: SiteDuyuru) {
    if (!window.confirm('Bu duyuru ve görselleri silinsin mi?')) return
    const { error } = await deleteDuyuru(item.id, item.gorsel_urls)
    if (error) {
      notify(error, 'error')
      return
    }
    notify('Duyuru silindi.', 'success')
    if (editingId === item.id) closeFormClean()
    await reload()
  }

  async function moveItem(index: number, dir: -1 | 1) {
    const other = index + dir
    if (other < 0 || other >= items.length) return
    const a = items[index]
    const b = items[other]
    const { error } = await swapDuyuruSira(
      { id: a.id, sira: a.sira },
      { id: b.id, sira: b.sira },
    )
    if (error) {
      notify(error, 'error')
      return
    }
    await reload()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--uk-muted)]">
            Web sitesi
          </p>
          <h1 className="font-brand text-2xl font-bold text-[var(--uk-ink)] sm:text-3xl">
            Web site duyuruları
          </h1>
          <p className="mt-1 text-sm text-[var(--uk-muted)]">
            {items.length}/{DUYURU_MAX_COUNT} duyuru · {DUYURU_IMAGE_HINT}
          </p>
        </div>
        <button type="button" className="uk-btn-primary" onClick={openNew}>
          Yeni duyuru
        </button>
      </div>

      {loadError && (
        <div className="rounded-2xl border border-[var(--uk-danger)]/30 bg-[color-mix(in_srgb,var(--uk-danger)_10%,var(--uk-surface))] px-4 py-3 text-sm text-[var(--uk-danger)]">
          Duyurular yüklenemedi: {loadError}
        </div>
      )}

      {formOpen && (
        <form
          onSubmit={(e) => void onSubmit(e)}
          className="overflow-hidden rounded-2xl border border-[var(--uk-green)]/15 bg-[var(--uk-surface)] shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--uk-green)]/10 bg-[var(--uk-sand)]/50 px-5 py-4 sm:px-6">
            <h2 className="font-brand text-xl font-bold text-[var(--uk-ink)]">
              {editingId ? 'Duyuruyu güncelle' : 'Yeni duyuru ekle'}
            </h2>
            <button type="button" className="text-sm font-semibold text-[var(--uk-muted)]" onClick={cancelForm}>
              Kapat
            </button>
          </div>

          <div className="space-y-5 px-5 py-5 sm:px-6">
            <div>
              <label className="mb-1.5 block text-sm font-bold" htmlFor="duyuru-baslik">
                Başlık <span className="text-[var(--uk-danger)]">*</span>
              </label>
              <input
                id="duyuru-baslik"
                required
                value={form.baslik}
                onChange={(e) => setForm((f) => ({ ...f, baslik: e.target.value }))}
                className="uk-input text-base font-semibold"
                placeholder="Örn. Kış yardımı kampanyası"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-bold" htmlFor="duyuru-metin">
                Metin <span className="text-[var(--uk-danger)]">*</span>
              </label>
              <textarea
                id="duyuru-metin"
                required
                rows={4}
                value={form.metin}
                onChange={(e) => setForm((f) => ({ ...f, metin: e.target.value }))}
                className="uk-input leading-relaxed"
                placeholder="Kısa açıklama…"
              />
            </div>

            <div>
              <p className="mb-2 text-sm font-bold">
                Görseller ({form.gorsel_urls.length}/{DUYURU_MAX_IMAGES})
              </p>
              <p className="mb-3 text-xs text-[var(--uk-muted)]">{DUYURU_IMAGE_HINT}</p>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                className="hidden"
                onChange={(e) => {
                  void onUpload(e.target.files)
                  e.target.value = ''
                }}
              />
              <button
                type="button"
                disabled={saving || form.gorsel_urls.length >= DUYURU_MAX_IMAGES}
                onClick={() => fileRef.current?.click()}
                className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--uk-green)]/40 bg-[var(--uk-sand)]/50 px-4 py-8 text-[var(--uk-green)] transition hover:border-[var(--uk-green)] hover:bg-[var(--uk-green)]/5 disabled:opacity-50"
              >
                <span className="inline-flex size-12 items-center justify-center rounded-full bg-[var(--uk-green)] text-2xl font-bold text-white">
                  +
                </span>
                <span className="text-base font-bold">Yeni görsel ekle</span>
                <span className="text-xs font-medium text-[var(--uk-muted)]">
                  Birden fazla seçebilirsiniz · otomatik boyut küçültülür
                </span>
              </button>
              {form.gorsel_urls.length > 0 && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {form.gorsel_urls.map((url) => (
                    <div key={url} className="overflow-hidden rounded-xl border border-[var(--uk-green)]/15">
                      <DuyuruImageFrame src={url} />
                      <button
                        type="button"
                        className="w-full bg-[var(--uk-surface)] px-3 py-2 text-sm font-semibold text-[var(--uk-danger)]"
                        onClick={() => void removeImage(url)}
                      >
                        Bu görseli kaldır
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-bold" htmlFor="duyuru-link">
                Link (varsa)
              </label>
              <input
                id="duyuru-link"
                type="text"
                value={form.link_url}
                onChange={(e) => setForm((f) => ({ ...f, link_url: e.target.value }))}
                className="uk-input"
                placeholder="https://… veya /#/basvuru"
              />
            </div>

            <div className="rounded-2xl border border-[var(--uk-green)]/15 bg-[var(--uk-sand)]/40 p-4">
              <label className="flex items-center gap-2.5 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={form.tarihAktif}
                  onChange={(e) => setForm((f) => ({ ...f, tarihAktif: e.target.checked }))}
                  className="size-4 accent-[var(--uk-green)]"
                />
                Duyuruya tarih bilgisi ekle
              </label>
              {form.tarihAktif && (
                <input
                  type="date"
                  value={form.duyuru_tarihi}
                  onChange={(e) => setForm((f) => ({ ...f, duyuru_tarihi: e.target.value }))}
                  className="uk-input mt-3 max-w-xs"
                />
              )}
            </div>

            <label className="flex items-center gap-2.5 text-sm font-semibold">
              <input
                type="checkbox"
                checked={form.yayinda}
                onChange={(e) => setForm((f) => ({ ...f, yayinda: e.target.checked }))}
                className="size-4 accent-[var(--uk-green)]"
              />
              Sitede yayınla
            </label>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-[var(--uk-green)]/10 bg-[var(--uk-sand)]/30 px-5 py-4 sm:px-6">
            <button type="submit" disabled={saving} className="uk-btn-primary min-w-[9rem]">
              {saving ? 'Kaydediliyor…' : editingId ? 'Güncelle' : 'Duyuru ekle'}
            </button>
            <button type="button" className="uk-btn-ghost" onClick={cancelForm}>
              Vazgeç
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        <h2 className="font-brand text-xl font-bold">Kayıtlı duyurular</h2>
        <p className="text-xs text-[var(--uk-muted)]">Sıra: yukarı/aşağı oklar ile değiştirin (üsttekiler sitede önce görünür).</p>
        {loading ? (
          <p className="text-sm text-[var(--uk-muted)]">Yükleniyor…</p>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--uk-green)]/25 px-4 py-8 text-center text-sm text-[var(--uk-muted)]">
            Henüz duyuru yok. “Yeni duyuru” ile ekleyin.
          </div>
        ) : (
          items.map((item, index) => (
            <div
              key={item.id}
              className="flex flex-col gap-3 rounded-2xl border border-[var(--uk-green)]/12 bg-[var(--uk-surface)] p-4 shadow-sm sm:flex-row sm:items-center"
            >
              <div className="flex shrink-0 flex-row items-center gap-2 sm:flex-col sm:justify-center">
                <button
                  type="button"
                  className="inline-flex size-9 min-h-0 items-center justify-center rounded-xl border border-[var(--uk-input-border)] bg-[var(--uk-sand)] text-[var(--uk-ink)] transition hover:border-[var(--uk-green)] hover:text-[var(--uk-green)] disabled:cursor-not-allowed disabled:opacity-35"
                  disabled={index === 0}
                  onClick={() => void moveItem(index, -1)}
                  aria-label="Yukarı taşı"
                  title="Yukarı taşı"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path
                      d="M12 19V5M5 12l7-7 7 7"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
                <button
                  type="button"
                  className="inline-flex size-9 min-h-0 items-center justify-center rounded-xl border border-[var(--uk-input-border)] bg-[var(--uk-sand)] text-[var(--uk-ink)] transition hover:border-[var(--uk-green)] hover:text-[var(--uk-green)] disabled:cursor-not-allowed disabled:opacity-35"
                  disabled={index === items.length - 1}
                  onClick={() => void moveItem(index, 1)}
                  aria-label="Aşağı taşı"
                  title="Aşağı taşı"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path
                      d="M12 5v14M5 12l7 7 7-7"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
              <div className="w-full shrink-0 overflow-hidden rounded-xl sm:w-44">
                <DuyuruImageFrame src={item.gorsel_urls[0]} />
              </div>
              <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-brand text-lg font-bold">{item.baslik || 'Başlıksız'}</h3>
                    <span
                      className={[
                        'rounded-full px-2 py-0.5 text-[10px] font-bold',
                        item.yayinda
                          ? 'bg-[var(--uk-green)]/15 text-[var(--uk-green)]'
                          : 'bg-[var(--uk-sand)] text-[var(--uk-muted)]',
                      ].join(' ')}
                    >
                      {item.yayinda ? 'Yayında' : 'Taslak'}
                    </span>
                  </div>
                  {item.duyuru_tarihi && (
                    <p className="mt-0.5 text-xs font-semibold text-[var(--uk-muted)]">
                      {formatTrDate(item.duyuru_tarihi)}
                    </p>
                  )}
                  <p className="mt-1 text-sm text-[var(--uk-muted)]">{item.metin}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    className="uk-btn-edit inline-flex h-9 min-h-0 items-center justify-center px-3.5 text-xs font-bold"
                    onClick={() => startEdit(item)}
                  >
                    Düzenle
                  </button>
                  <button
                    type="button"
                    className="uk-btn-danger inline-flex h-9 min-h-0 items-center justify-center px-3.5 text-xs font-bold"
                    onClick={() => void onDelete(item)}
                  >
                    Sil
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

/*
 * وَذَكِّرْ فَإِنَّ الذِّكْرَىٰ تَنفَعُ الْمُؤْمِنِينَ
 */
