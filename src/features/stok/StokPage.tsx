import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { isSupabaseConfigured, supabase } from '../../lib/supabase'
import { useToast } from '../../shared/toast/ToastContext'
import { explainSupabaseError } from '../../shared/utils/supabaseError'
import type { StokBirim, StokUrunu } from '../../types/database'

const STOK_BIRIM_OPTIONS: Array<{
  value: StokBirim
  label: string
  suffix: string
  inputLabel: string
  allowDecimal: boolean
}> = [
  { value: 'adet', label: 'Adet', suffix: 'adet', inputLabel: 'Adet', allowDecimal: false },
  { value: 'kg', label: 'Kg', suffix: 'kg', inputLabel: 'Miktar (kg)', allowDecimal: true },
  { value: 'litre', label: 'Litre', suffix: 'L', inputLabel: 'Miktar (L)', allowDecimal: true },
  { value: 'paket', label: 'Paket', suffix: 'paket', inputLabel: 'Paket', allowDecimal: false },
  { value: 'koli', label: 'Koli', suffix: 'koli', inputLabel: 'Koli', allowDecimal: false },
  { value: 'cuval', label: 'Çuval', suffix: 'çuval', inputLabel: 'Çuval', allowDecimal: false },
  { value: 'takim', label: 'Takım', suffix: 'takım', inputLabel: 'Takım', allowDecimal: false },
  { value: 'tl', label: 'TL (₺)', suffix: '₺', inputLabel: 'Tutar (₺)', allowDecimal: true },
]

function getBirimMeta(birim: string | null | undefined) {
  return STOK_BIRIM_OPTIONS.find((o) => o.value === birim) ?? STOK_BIRIM_OPTIONS[0]
}

function normalizeTr(s: string): string {
  return s.toLocaleLowerCase('tr-TR').normalize('NFC').trim()
}

function formatStokMiktar(adet: number, birim: StokBirim): string {
  const formatted = new Intl.NumberFormat('tr-TR', {
    maximumFractionDigits: 2,
  }).format(Number(adet) || 0)
  const meta = getBirimMeta(birim)
  return `${formatted} ${meta.suffix}`
}

export default function StokPage() {
  const { notify } = useToast()
  const [items, setItems] = useState<StokUrunu[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  // Yeni ürün ekleme formu
  const [addOpen, setAddOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newAdet, setNewAdet] = useState('1')
  const [newBirim, setNewBirim] = useState<StokBirim>('adet')
  const [newEkBilgi, setNewEkBilgi] = useState('')
  const [savingAdd, setSavingAdd] = useState(false)

  // Satır içi düzenleme
  const [editId, setEditId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editAdet, setEditAdet] = useState('0')
  const [editBirim, setEditBirim] = useState<StokBirim>('adet')
  const [editEkBilgi, setEditEkBilgi] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [])

  async function loadStok() {
    if (!isSupabaseConfigured) {
      setError('Supabase bağlantısı yapılandırılmamış.')
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('stok_urunleri')
      .select('*')
      .order('updated_at', { ascending: false })
    if (err) {
      const ex = explainSupabaseError(err.message)
      setError(ex.detail)
      setLoading(false)
      return
    }
    setItems((data ?? []) as StokUrunu[])
    setLoading(false)
  }

  useEffect(() => {
    void loadStok()
  }, [])

  // Yalnızca ürün ismine göre arama
  const filtered = useMemo(() => {
    const q = normalizeTr(query)
    if (!q) return items
    return items.filter((item) => normalizeTr(item.urun_adi).includes(q))
  }, [items, query])

  async function handleAdd(e: FormEvent) {
    e.preventDefault()
    const urun_adi = newName.trim()
    const adetNum = Number(String(newAdet).replace(',', '.'))
    if (!urun_adi) {
      notify('Ürün ismi zorunludur.', 'error')
      return
    }
    if (!Number.isFinite(adetNum) || adetNum < 0) {
      notify('Miktar 0 veya daha büyük bir sayı olmalıdır.', 'error')
      return
    }
    setSavingAdd(true)
    const { data, error: err } = await supabase
      .from('stok_urunleri')
      .insert({
        urun_adi,
        adet: adetNum,
        birim: newBirim,
        ek_bilgi: newEkBilgi.trim() || null,
      })
      .select('*')
      .single()
    setSavingAdd(false)
    if (err) {
      notify(explainSupabaseError(err.message).title, 'error')
      return
    }
    setItems((prev) => [data as StokUrunu, ...prev])
    setNewName('')
    setNewAdet('1')
    setNewBirim('adet')
    setNewEkBilgi('')
    setAddOpen(false)
    notify('Stok ürünü eklendi.', 'success')
  }

  function startEdit(item: StokUrunu) {
    setEditId(item.id)
    setEditName(item.urun_adi)
    setEditAdet(String(item.adet))
    setEditBirim(getBirimMeta(item.birim).value)
    setEditEkBilgi(item.ek_bilgi ?? '')
  }

  async function handleSaveEdit(id: string) {
    const urun_adi = editName.trim()
    const adetNum = Number(String(editAdet).replace(',', '.'))
    if (!urun_adi) {
      notify('Ürün ismi boş bırakılamaz.', 'error')
      return
    }
    if (!Number.isFinite(adetNum) || adetNum < 0) {
      notify('Miktar 0 veya daha büyük bir sayı olmalıdır.', 'error')
      return
    }
    setBusyId(id)
    const { data, error: err } = await supabase
      .from('stok_urunleri')
      .update({
        urun_adi,
        adet: adetNum,
        birim: editBirim,
        ek_bilgi: editEkBilgi.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select('*')
      .single()
    setBusyId(null)
    if (err) {
      notify(explainSupabaseError(err.message).title, 'error')
      return
    }
    setItems((prev) => prev.map((x) => (x.id === id ? (data as StokUrunu) : x)))
    setEditId(null)
    notify('Stok güncellendi.', 'success')
  }

  async function handleQuickDelta(item: StokUrunu, delta: number) {
    const step = item.birim === 'tl' ? delta * 100 : delta
    const nextAdet = Math.max(0, Number(item.adet) + step)
    if (nextAdet === Number(item.adet)) return
    setBusyId(item.id)
    const { data, error: err } = await supabase
      .from('stok_urunleri')
      .update({
        adet: nextAdet,
        updated_at: new Date().toISOString(),
      })
      .eq('id', item.id)
      .select('*')
      .single()
    setBusyId(null)
    if (err) {
      notify(explainSupabaseError(err.message).title, 'error')
      return
    }
    setItems((prev) => prev.map((x) => (x.id === item.id ? (data as StokUrunu) : x)))
  }

  async function handleDelete(item: StokUrunu) {
    if (!window.confirm(`"${item.urun_adi}" stok kaydını silmek istiyor musunuz?`)) return
    setBusyId(item.id)
    const { error: err } = await supabase.from('stok_urunleri').delete().eq('id', item.id)
    setBusyId(null)
    if (err) {
      notify(explainSupabaseError(err.message).title, 'error')
      return
    }
    setItems((prev) => prev.filter((x) => x.id !== item.id))
    if (editId === item.id) setEditId(null)
    notify('Stok kaydı silindi.', 'info')
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-brand text-2xl font-bold text-[var(--uk-ink)] sm:text-3xl">Stok</h2>
          <div className="uk-ornament mt-3 w-24" />
        </div>
        <button
          type="button"
          onClick={() => setAddOpen((v) => !v)}
          className="uk-btn-primary text-sm"
        >
          {addOpen ? 'Kapat' : '+ Stok bilgi ekle'}
        </button>
      </div>

      {/* Arama kutusu her zaman en üstte sabit */}
      <div className="uk-card p-3 sm:p-3.5">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Stok ürün ismi ara…"
          className="uk-input text-sm sm:text-base"
          autoComplete="off"
          inputMode="search"
        />
      </div>

      {addOpen && (
        <form onSubmit={(e) => void handleAdd(e)} className="uk-card space-y-4 p-4 sm:p-5">
          <p className="font-brand text-base font-bold text-[var(--uk-green)]">Yeni stok ürünü</p>
          <div className="grid gap-3 sm:grid-cols-4">
            <label className="block space-y-1 sm:col-span-2">
              <span className="text-sm font-medium text-[var(--uk-ink)]">
                Ürün ismi <span className="text-[var(--uk-danger)]">*</span>
              </span>
              <input
                className="uk-input"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Örn: Kışlık mont (L), Nakdi fon…"
                autoFocus
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-[var(--uk-ink)]">
                Tip <span className="text-[var(--uk-danger)]">*</span>
              </span>
              <select
                className="uk-input"
                value={newBirim}
                onChange={(e) => setNewBirim(e.target.value as StokBirim)}
              >
                {STOK_BIRIM_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-[var(--uk-ink)]">
                {getBirimMeta(newBirim).inputLabel}{' '}
                <span className="text-[var(--uk-danger)]">*</span>
              </span>
              <input
                type="number"
                min={0}
                step={getBirimMeta(newBirim).allowDecimal ? 'any' : 1}
                className="uk-input"
                value={newAdet}
                onChange={(e) => setNewAdet(e.target.value)}
              />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-[var(--uk-ink)]">Ek bilgi</span>
            <input
              className="uk-input"
              value={newEkBilgi}
              onChange={(e) => setNewEkBilgi(e.target.value)}
              placeholder="Beden, raf, son kullanma tarihi vb. (isteğe bağlı)"
            />
          </label>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="uk-btn-ghost px-4 py-2 text-sm"
            >
              İptal
            </button>
            <button type="submit" disabled={savingAdd} className="uk-btn-primary text-sm">
              {savingAdd ? 'Ekleniyor…' : 'Kaydet'}
            </button>
          </div>
        </form>
      )}

      {error && (
        <div className="uk-card border-[var(--uk-danger)]/30 p-4 text-sm text-[var(--uk-danger)]">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[var(--uk-muted)]">Stok listesi yükleniyor…</p>
      ) : filtered.length === 0 ? (
        <div className="uk-card p-8 text-center text-sm text-[var(--uk-muted)]">
          {items.length === 0
            ? 'Henüz stok kaydı yok. “+ Stok bilgi ekle” ile ilk ürünü ekleyebilirsiniz.'
            : 'Aramanızla eşleşen stok ürünü bulunamadı.'}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => {
            const isEditing = editId === item.id
            const isBusy = busyId === item.id
            const birim: StokBirim = getBirimMeta(item.birim).value
            return (
              <div key={item.id} className="uk-card p-4">
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-4">
                      <label className="block space-y-1 sm:col-span-2">
                        <span className="text-xs font-semibold text-[var(--uk-muted)]">
                          Ürün ismi *
                        </span>
                        <input
                          className="uk-input"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-[var(--uk-muted)]">
                          Tip *
                        </span>
                        <select
                          className="uk-input"
                          value={editBirim}
                          onChange={(e) => setEditBirim(e.target.value as StokBirim)}
                        >
                          {STOK_BIRIM_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-[var(--uk-muted)]">
                          {getBirimMeta(editBirim).inputLabel} *
                        </span>
                        <input
                          type="number"
                          min={0}
                          step={getBirimMeta(editBirim).allowDecimal ? 'any' : 1}
                          className="uk-input"
                          value={editAdet}
                          onChange={(e) => setEditAdet(e.target.value)}
                        />
                      </label>
                    </div>
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-[var(--uk-muted)]">Ek bilgi</span>
                      <input
                        className="uk-input"
                        value={editEkBilgi}
                        onChange={(e) => setEditEkBilgi(e.target.value)}
                      />
                    </label>
                    <div className="flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditId(null)}
                        className="uk-btn-ghost px-3.5 py-2 text-xs"
                      >
                        İptal
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleSaveEdit(item.id)}
                        className="uk-btn-primary px-4 py-2 text-xs"
                      >
                        {isBusy ? 'Kaydediliyor…' : 'Güncelle'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-[var(--uk-ink)]">{item.urun_adi}</p>
                      {item.ek_bilgi && (
                        <p className="mt-0.5 text-sm text-[var(--uk-muted)]">{item.ek_bilgi}</p>
                      )}
                    </div>

                    <div className="flex w-full items-center gap-2 sm:w-auto sm:shrink-0">
                      <div className="inline-flex h-9 flex-1 items-center justify-between gap-1 rounded-xl border border-[var(--uk-input-border)] bg-[var(--uk-surface)] px-1 sm:w-[10.5rem] sm:flex-none">
                        <button
                          type="button"
                          disabled={isBusy || Number(item.adet) <= 0}
                          onClick={() => void handleQuickDelta(item, -1)}
                          className="inline-flex size-7 min-h-0 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-[var(--uk-ink)] hover:bg-[var(--uk-sand)] disabled:opacity-40"
                          aria-label={birim === 'tl' ? '100 TL azalt' : 'Adet azalt'}
                          title={birim === 'tl' ? '-100 ₺' : '-1 adet'}
                        >
                          −
                        </button>
                        <span className="truncate px-1 text-center font-mono text-xs font-bold text-[var(--uk-green)] sm:text-sm">
                          {formatStokMiktar(item.adet, birim)}
                        </span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleQuickDelta(item, 1)}
                          className="inline-flex size-7 min-h-0 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-[var(--uk-ink)] hover:bg-[var(--uk-sand)] disabled:opacity-40"
                          aria-label={birim === 'tl' ? '100 TL artır' : 'Adet artır'}
                          title={birim === 'tl' ? '+100 ₺' : '+1 adet'}
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => startEdit(item)}
                        className="uk-btn-edit inline-flex h-9 min-h-0 shrink-0 items-center justify-center px-3.5 text-xs font-bold"
                      >
                        Güncelle
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDelete(item)}
                        className="uk-btn-danger inline-flex h-9 min-h-0 shrink-0 items-center justify-center px-3.5 text-xs font-bold"
                      >
                        Sil
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
