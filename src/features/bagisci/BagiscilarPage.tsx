import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { isSupabaseConfigured, supabase } from '../../lib/supabase'
import { useToast } from '../../shared/toast/ToastContext'
import {
  clampPhoneInput,
  isValidMobilePhone,
  normalizePhoneForStore,
  PHONE_FORMAT_HINT,
  phoneInputWarning,
} from '../../shared/utils/phone'
import { explainSupabaseError } from '../../shared/utils/supabaseError'
import type { Bagisci, BagisOdemeKaydi, BagisSiklik } from '../../types/database'
import {
  BAGIS_SIKLIK_OPTIONS,
  evaluateBagisDurum,
  formatTrShortDate,
  normalizeOdemeKayitlari,
  siklikLabel,
} from './bagisciUtils'

type FilterKey = 'all' | 'overdue' | 'paid' | 'never'
type TickAmountState = { mode: 'fixed' | 'custom'; custom: string }

function normalizeTr(s: string): string {
  return s.toLocaleLowerCase('tr-TR').normalize('NFC').trim()
}

function formatTl(n: number): string {
  return `${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 }).format(Number(n) || 0)} ₺`
}

export default function BagiscilarPage() {
  const { notify } = useToast()
  const [items, setItems] = useState<Bagisci[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<FilterKey>('all')
  const [nowMs, setNowMs] = useState(() => Date.now())

  // Kart bazlı sabit / farklı tutar seçimi + erkenden bağış ekleme kilidi
  const [tickInputs, setTickInputs] = useState<Record<string, TickAmountState>>({})
  const [earlyUnlock, setEarlyUnlock] = useState<Record<string, boolean>>({})
  const addFormRef = useRef<HTMLFormElement | null>(null)

  // Yeni bağışçı formu
  const [addOpen, setAddOpen] = useState(false)
  const [newIsim, setNewIsim] = useState('')
  const [newSoyisim, setNewSoyisim] = useState('')
  const [newTelefon, setNewTelefon] = useState('')
  const [newVekaletIsim, setNewVekaletIsim] = useState('')
  const [newVekaletTelefon, setNewVekaletTelefon] = useState('')
  const [newTutar, setNewTutar] = useState('')
  const [newSiklik, setNewSiklik] = useState<BagisSiklik>('ayda_bir')
  const [newEkNot, setNewEkNot] = useState('')
  const [savingAdd, setSavingAdd] = useState(false)

  // Satır içi düzenleme
  const [editId, setEditId] = useState<string | null>(null)
  const [editIsim, setEditIsim] = useState('')
  const [editSoyisim, setEditSoyisim] = useState('')
  const [editTelefon, setEditTelefon] = useState('')
  const [editVekaletIsim, setEditVekaletIsim] = useState('')
  const [editVekaletTelefon, setEditVekaletTelefon] = useState('')
  const [editTutar, setEditTutar] = useState('')
  const [editSiklik, setEditSiklik] = useState<BagisSiklik>('ayda_bir')
  const [editEkNot, setEditEkNot] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

  async function loadBagiscilar() {
    if (!isSupabaseConfigured) {
      setError('Supabase bağlantısı yapılandırılmamış.')
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('bagiscilar')
      .select('*')
      .order('updated_at', { ascending: false })
    if (err) {
      setError(explainSupabaseError(err.message).detail)
      setLoading(false)
      return
    }
    const normalized = ((data ?? []) as Bagisci[]).map((row) => {
      const payments = normalizeOdemeKayitlari(row.odeme_tarihleri, row.tutar)
      const storedTotal = Number(row.toplam_bagis)
      const fallbackTotal = payments.reduce((acc, p) => acc + (Number(p.tutar) || 0), 0)
      return {
        ...row,
        odeme_tarihleri: payments.slice(0, 5),
        toplam_bagis: Number.isFinite(storedTotal) ? storedTotal : fallbackTotal,
      }
    })
    setItems(normalized)
    setLoading(false)
  }

  useEffect(() => {
    void loadBagiscilar()
  }, [])

  const counts = useMemo(() => {
    let overdue = 0
    let paid = 0
    let never = 0
    for (const item of items) {
      const st = evaluateBagisDurum(item.odeme_tarihleri, item.siklik, nowMs)
      if (!st.lastDate) never++
      else if (st.overdue) overdue++
      else if (st.paidCurrent) paid++
    }
    return { all: items.length, overdue, paid, never }
  }, [items, nowMs])

  const filtered = useMemo(() => {
    const q = normalizeTr(query)
    const qDigits = query.replace(/\D/g, '')
    return items.filter((item) => {
      const st = evaluateBagisDurum(item.odeme_tarihleri, item.siklik, nowMs)
      if (filter === 'never' && st.lastDate) return false
      if (filter === 'overdue' && !st.overdue) return false
      if (filter === 'paid' && !st.paidCurrent) return false
      if (!q) return true
      const fullName = normalizeTr(`${item.isim} ${item.soyisim}`)
      const telDigits = (item.telefon ?? '').replace(/\D/g, '')
      if (fullName.includes(q)) return true
      if (qDigits.length >= 3 && telDigits.includes(qDigits)) return true
      return false
    })
  }, [items, query, filter, nowMs])

  function getTickState(id: string): TickAmountState {
    return tickInputs[id] ?? { mode: 'fixed', custom: '' }
  }

  function setTickState(id: string, patch: Partial<TickAmountState>) {
    setTickInputs((prev) => ({
      ...prev,
      [id]: { ...(prev[id] ?? { mode: 'fixed', custom: '' }), ...patch },
    }))
  }

  async function handleAdd(e: FormEvent) {
    e.preventDefault()
    const isim = newIsim.trim()
    const soyisim = newSoyisim.trim()
    const telRaw = newTelefon.trim()
    const vekaletIsim = newVekaletIsim.trim()
    const vekaletTelRaw = newVekaletTelefon.trim()
    const isKarisik = newSiklik === 'karisik'
    const tutarNum = isKarisik ? 0 : Number(String(newTutar).replace(',', '.'))
    if (!isim || !soyisim) {
      notify('İsim ve soyisim zorunludur.', 'error')
      return
    }
    if (!vekaletIsim) {
      notify('Vekalet edilecek kişi ismi zorunludur.', 'error')
      return
    }
    if (!vekaletTelRaw || !isValidMobilePhone(vekaletTelRaw)) {
      notify(`Vekalet telefonu: ${PHONE_FORMAT_HINT}`, 'error')
      return
    }
    if (telRaw && !isValidMobilePhone(telRaw)) {
      notify(PHONE_FORMAT_HINT, 'error')
      return
    }
    if (!isKarisik && (!newTutar.trim() || !Number.isFinite(tutarNum) || tutarNum < 0)) {
      notify('Düzenli bağış tutarı 0 veya daha büyük bir sayı olmalıdır.', 'error')
      return
    }
    setSavingAdd(true)
    const { data, error: err } = await supabase
      .from('bagiscilar')
      .insert({
        isim,
        soyisim,
        telefon: telRaw ? normalizePhoneForStore(telRaw) : null,
        vekalet_isim: vekaletIsim,
        vekalet_telefon: normalizePhoneForStore(vekaletTelRaw),
        tutar: tutarNum,
        siklik: newSiklik,
        ek_not: newEkNot.trim() || null,
        odeme_tarihleri: [],
        toplam_bagis: 0,
      })
      .select('*')
      .single()
    setSavingAdd(false)
    if (err) {
      notify(explainSupabaseError(err.message).title, 'error')
      return
    }
    const created: Bagisci = {
      ...(data as Bagisci),
      odeme_tarihleri: [],
      toplam_bagis: Number((data as Bagisci).toplam_bagis) || 0,
    }
    setItems((prev) => [created, ...prev])
    setNewIsim('')
    setNewSoyisim('')
    setNewTelefon('')
    setNewVekaletIsim('')
    setNewVekaletTelefon('')
    setNewTutar('')
    setNewSiklik('ayda_bir')
    setNewEkNot('')
    setAddOpen(false)
    notify('Bağışçı eklendi.', 'success')
  }

  function startEdit(item: Bagisci) {
    setEditId(item.id)
    setEditIsim(item.isim)
    setEditSoyisim(item.soyisim)
    setEditTelefon(clampPhoneInput(item.telefon ?? ''))
    setEditVekaletIsim(item.vekalet_isim ?? '')
    setEditVekaletTelefon(clampPhoneInput(item.vekalet_telefon ?? ''))
    setEditTutar(item.siklik === 'karisik' ? '' : String(item.tutar ?? 0))
    setEditSiklik(item.siklik)
    setEditEkNot(item.ek_not ?? '')
  }

  async function handleSaveEdit(id: string) {
    const isim = editIsim.trim()
    const soyisim = editSoyisim.trim()
    const telRaw = editTelefon.trim()
    const vekaletIsim = editVekaletIsim.trim()
    const vekaletTelRaw = editVekaletTelefon.trim()
    const isKarisik = editSiklik === 'karisik'
    const tutarNum = isKarisik ? 0 : Number(String(editTutar).replace(',', '.'))
    if (!isim || !soyisim) {
      notify('İsim ve soyisim boş bırakılamaz.', 'error')
      return
    }
    if (!vekaletIsim) {
      notify('Vekalet edilecek kişi ismi zorunludur.', 'error')
      return
    }
    if (!vekaletTelRaw || !isValidMobilePhone(vekaletTelRaw)) {
      notify(`Vekalet telefonu: ${PHONE_FORMAT_HINT}`, 'error')
      return
    }
    if (telRaw && !isValidMobilePhone(telRaw)) {
      notify(PHONE_FORMAT_HINT, 'error')
      return
    }
    if (!isKarisik && (!editTutar.trim() || !Number.isFinite(tutarNum) || tutarNum < 0)) {
      notify('Tutar 0 veya daha büyük bir sayı olmalıdır.', 'error')
      return
    }
    setBusyId(id)
    const { data, error: err } = await supabase
      .from('bagiscilar')
      .update({
        isim,
        soyisim,
        telefon: telRaw ? normalizePhoneForStore(telRaw) : null,
        vekalet_isim: vekaletIsim,
        vekalet_telefon: normalizePhoneForStore(vekaletTelRaw),
        tutar: tutarNum,
        siklik: editSiklik,
        ek_not: editEkNot.trim() || null,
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
    const updated: Bagisci = {
      ...(data as Bagisci),
      odeme_tarihleri: normalizeOdemeKayitlari((data as Bagisci).odeme_tarihleri, tutarNum).slice(0, 5),
      toplam_bagis: Number((data as Bagisci).toplam_bagis) || 0,
    }
    setItems((prev) => prev.map((x) => (x.id === id ? updated : x)))
    setEditId(null)
    notify('Bağışçı bilgileri güncellendi.', 'success')
  }

  async function handleTickPayment(item: Bagisci) {
    const tState = getTickState(item.id)
    const hasFixedAmount = item.siklik !== 'karisik' && (Number(item.tutar) || 0) > 0
    const useCustom = !hasFixedAmount || tState.mode === 'custom'
    let amount = Number(item.tutar) || 0
    if (useCustom) {
      const parsed = Number(String(tState.custom).replace(',', '.'))
      if (!tState.custom.trim() || !Number.isFinite(parsed) || parsed <= 0) {
        notify('Lütfen geçerli bir bağış tutarı girin.', 'error')
        return
      }
      amount = parsed
    }

    const nowIso = new Date().toISOString()
    const newEntry: BagisOdemeKaydi = { tarih: nowIso, tutar: amount }
    // Hem frontend'de hem Supabase'de her zaman en fazla son 5 kayıt tutulur
    const nextList = [newEntry, ...normalizeOdemeKayitlari(item.odeme_tarihleri, item.tutar)].slice(0, 5)
    const nextTotal = Math.round(((Number(item.toplam_bagis) || 0) + amount) * 100) / 100

    setBusyId(item.id)
    const { data, error: err } = await supabase
      .from('bagiscilar')
      .update({
        odeme_tarihleri: nextList,
        toplam_bagis: nextTotal,
        updated_at: nowIso,
      })
      .eq('id', item.id)
      .select('*')
      .single()
    setBusyId(null)
    if (err) {
      notify(explainSupabaseError(err.message).title, 'error')
      return
    }
    const updated: Bagisci = {
      ...(data as Bagisci),
      odeme_tarihleri: normalizeOdemeKayitlari((data as Bagisci).odeme_tarihleri, item.tutar).slice(0, 5),
      toplam_bagis: Number((data as Bagisci).toplam_bagis) || 0,
    }
    setItems((prev) => prev.map((x) => (x.id === item.id ? updated : x)))
    setTickState(item.id, { mode: 'fixed', custom: '' })
    setEarlyUnlock((prev) => ({ ...prev, [item.id]: false }))
    setNowMs(Date.now())
    notify(
      `${item.isim} ${item.soyisim} için ${formatTl(amount)} bağış işaretlendi.`,
      'success',
    )
  }

  async function handleRemoveLastTick(item: Bagisci) {
    const current = normalizeOdemeKayitlari(item.odeme_tarihleri, item.tutar)
    if (current.length === 0) return
    const removed = current[0]
    const nextList = current.slice(1)
    const nextTotal = Math.max(
      0,
      Math.round(((Number(item.toplam_bagis) || 0) - (Number(removed.tutar) || 0)) * 100) / 100,
    )
    setBusyId(item.id)
    const { data, error: err } = await supabase
      .from('bagiscilar')
      .update({
        odeme_tarihleri: nextList,
        toplam_bagis: nextTotal,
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
    const updated: Bagisci = {
      ...(data as Bagisci),
      odeme_tarihleri: normalizeOdemeKayitlari((data as Bagisci).odeme_tarihleri, item.tutar).slice(0, 5),
      toplam_bagis: Number((data as Bagisci).toplam_bagis) || 0,
    }
    setItems((prev) => prev.map((x) => (x.id === item.id ? updated : x)))
    notify('Son bağış tiki geri alındı ve toplam tutardan düşüldü.', 'info')
  }

  async function handleDelete(item: Bagisci) {
    if (!window.confirm(`"${item.isim} ${item.soyisim}" bağışçı kaydını silmek istiyor musunuz?`))
      return
    setBusyId(item.id)
    const { error: err } = await supabase.from('bagiscilar').delete().eq('id', item.id)
    setBusyId(null)
    if (err) {
      notify(explainSupabaseError(err.message).title, 'error')
      return
    }
    setItems((prev) => prev.filter((x) => x.id !== item.id))
    if (editId === item.id) setEditId(null)
    notify('Bağışçı kaydı silindi.', 'info')
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-brand text-2xl font-bold text-[var(--uk-ink)] sm:text-3xl">
            Bağışçılarımız
          </h2>
          <div className="uk-ornament mt-3 w-28" />
        </div>
        <button
          type="button"
          onClick={() => {
            setAddOpen((v) => {
              const next = !v
              if (next) {
                window.setTimeout(() => {
                  addFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }, 60)
              }
              return next
            })
          }}
          className="uk-btn-primary text-sm transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          {addOpen ? 'Kapat' : '+ Bağışçı ekle'}
        </button>
      </div>

      {/* Arama ve hızlı filtreler her zaman en üstte sabit */}
      <div className="uk-card space-y-3 p-3 sm:p-4">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Bağışçı isim, soyisim veya telefon ara…"
          className="uk-input text-sm sm:text-base"
          autoComplete="off"
          inputMode="search"
        />
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {(
            [
              { key: 'all', label: `Tümü (${counts.all})` },
              { key: 'overdue', label: `Gecikenler (${counts.overdue})` },
              { key: 'paid', label: `Bağış yapanlar (${counts.paid})` },
              { key: 'never', label: `Hiç bağış yapmayanlar (${counts.never})` },
            ] as const
          ).map((f) => {
            const active = filter === f.key
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={[
                  'inline-flex min-h-9 cursor-pointer items-center justify-center rounded-full px-3 py-1.5 text-center text-xs font-bold leading-snug transition duration-150 hover:-translate-y-0.5 sm:h-8 sm:min-h-0 sm:w-auto sm:py-0',
                  active
                    ? 'bg-[var(--uk-green)] text-white shadow-sm'
                    : 'border border-[var(--uk-input-border)] bg-[var(--uk-surface)] text-[var(--uk-ink)] hover:border-[var(--uk-green)] hover:text-[var(--uk-green)]',
                ].join(' ')}
              >
                {f.label}
              </button>
            )
          })}
        </div>
      </div>

      {addOpen && (
        <form
          ref={addFormRef}
          onSubmit={(e) => void handleAdd(e)}
          className="uk-card scroll-mt-24 space-y-4 p-4 sm:p-5"
        >
          <p className="font-brand text-base font-bold text-[var(--uk-green)]">Yeni bağışçı ekle</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-sm font-medium text-[var(--uk-ink)]">
                İsim <span className="text-[var(--uk-danger)]">*</span>
              </span>
              <input
                className="uk-input"
                value={newIsim}
                onChange={(e) => setNewIsim(e.target.value)}
                autoFocus
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-[var(--uk-ink)]">
                Soyisim <span className="text-[var(--uk-danger)]">*</span>
              </span>
              <input
                className="uk-input"
                value={newSoyisim}
                onChange={(e) => setNewSoyisim(e.target.value)}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-[var(--uk-ink)]">Telefon no</span>
              <input
                className="uk-input"
                inputMode="numeric"
                maxLength={10}
                value={newTelefon}
                onChange={(e) => setNewTelefon(clampPhoneInput(e.target.value))}
                placeholder="5395555555"
              />
              <span className="block text-[11px] text-[var(--uk-muted)]">{PHONE_FORMAT_HINT}</span>
              {phoneInputWarning(newTelefon) && (
                <span className="block text-xs font-semibold text-[var(--uk-danger)]">
                  {phoneInputWarning(newTelefon)}
                </span>
              )}
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-[var(--uk-ink)]">
                Vekalet kişi ismi <span className="text-[var(--uk-danger)]">*</span>
              </span>
              <input
                className="uk-input"
                value={newVekaletIsim}
                onChange={(e) => setNewVekaletIsim(e.target.value)}
                placeholder="Ulaşılamazsa aranacak kişi"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-[var(--uk-ink)]">
                Vekalet kişi telefonu <span className="text-[var(--uk-danger)]">*</span>
              </span>
              <input
                className="uk-input"
                inputMode="numeric"
                maxLength={10}
                value={newVekaletTelefon}
                onChange={(e) => setNewVekaletTelefon(clampPhoneInput(e.target.value))}
                placeholder="5395555555"
              />
              <span className="block text-[11px] text-[var(--uk-muted)]">{PHONE_FORMAT_HINT}</span>
              {phoneInputWarning(newVekaletTelefon) && (
                <span className="block text-xs font-semibold text-[var(--uk-danger)]">
                  {phoneInputWarning(newVekaletTelefon)}
                </span>
              )}
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium text-[var(--uk-ink)]">
                Yatırma sıklığı <span className="text-[var(--uk-danger)]">*</span>
              </span>
              <select
                className="uk-input"
                value={newSiklik}
                onChange={(e) => {
                  const next = e.target.value as BagisSiklik
                  setNewSiklik(next)
                  if (next === 'karisik') setNewTutar('')
                }}
              >
                {BAGIS_SIKLIK_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            {newSiklik !== 'karisik' && (
              <label className="block space-y-1">
                <span className="text-sm font-medium text-[var(--uk-ink)]">
                  Düzenli bağış tutarı (₺) <span className="text-[var(--uk-danger)]">*</span>
                </span>
                <input
                  type="number"
                  min={0}
                  step="any"
                  className="uk-input"
                  value={newTutar}
                  onChange={(e) => setNewTutar(e.target.value)}
                  placeholder="Örn: 1000"
                />
              </label>
            )}
            <label className="block space-y-1">
              <span className="text-sm font-medium text-[var(--uk-ink)]">Ek not</span>
              <input
                className="uk-input"
                value={newEkNot}
                onChange={(e) => setNewEkNot(e.target.value)}
                placeholder="İsteğe bağlı açıklama…"
              />
            </label>
          </div>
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
        <p className="text-sm text-[var(--uk-muted)]">Bağışçılar yükleniyor…</p>
      ) : filtered.length === 0 ? (
        <div className="uk-card p-8 text-center text-sm text-[var(--uk-muted)]">
          {items.length === 0
            ? 'Henüz bağışçı kaydı yok. “+ Bağışçı ekle” ile ilk bağışçıyı ekleyebilirsiniz.'
            : 'Filtre veya aramanızla eşleşen bağışçı bulunamadı.'}
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map((item) => {
            const isEditing = editId === item.id
            const isBusy = busyId === item.id
            const recentPayments = normalizeOdemeKayitlari(item.odeme_tarihleri, item.tutar).slice(0, 5)
            const st = evaluateBagisDurum(recentPayments, item.siklik, nowMs)
            const totalDonated = Number(item.toplam_bagis) || 0
            const tState = getTickState(item.id)
            const hasFixedAmount = item.siklik !== 'karisik' && (Number(item.tutar) || 0) > 0

            return (
              <div
                key={item.id}
                className="uk-card p-4 transition duration-200 hover:border-[var(--uk-green)]/30 hover:shadow-md sm:p-5"
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-[var(--uk-muted)]">İsim *</span>
                        <input
                          className="uk-input"
                          value={editIsim}
                          onChange={(e) => setEditIsim(e.target.value)}
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-[var(--uk-muted)]">
                          Soyisim *
                        </span>
                        <input
                          className="uk-input"
                          value={editSoyisim}
                          onChange={(e) => setEditSoyisim(e.target.value)}
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-[var(--uk-muted)]">
                          Telefon no
                        </span>
                        <input
                          className="uk-input"
                          inputMode="numeric"
                          maxLength={10}
                          value={editTelefon}
                          onChange={(e) => setEditTelefon(clampPhoneInput(e.target.value))}
                          placeholder="5395555555"
                        />
                        {phoneInputWarning(editTelefon) && (
                          <span className="block text-xs font-semibold text-[var(--uk-danger)]">
                            {phoneInputWarning(editTelefon)}
                          </span>
                        )}
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-[var(--uk-muted)]">
                          Vekalet kişi ismi *
                        </span>
                        <input
                          className="uk-input"
                          value={editVekaletIsim}
                          onChange={(e) => setEditVekaletIsim(e.target.value)}
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-[var(--uk-muted)]">
                          Vekalet kişi telefonu *
                        </span>
                        <input
                          className="uk-input"
                          inputMode="numeric"
                          maxLength={10}
                          value={editVekaletTelefon}
                          onChange={(e) => setEditVekaletTelefon(clampPhoneInput(e.target.value))}
                          placeholder="5395555555"
                        />
                        {phoneInputWarning(editVekaletTelefon) && (
                          <span className="block text-xs font-semibold text-[var(--uk-danger)]">
                            {phoneInputWarning(editVekaletTelefon)}
                          </span>
                        )}
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-[var(--uk-muted)]">
                          Yatırma sıklığı *
                        </span>
                        <select
                          className="uk-input"
                          value={editSiklik}
                          onChange={(e) => {
                            const next = e.target.value as BagisSiklik
                            setEditSiklik(next)
                            if (next === 'karisik') setEditTutar('')
                          }}
                        >
                          {BAGIS_SIKLIK_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      {editSiklik !== 'karisik' && (
                        <label className="block space-y-1">
                          <span className="text-xs font-semibold text-[var(--uk-muted)]">
                            Düzenli bağış tutarı (₺) *
                          </span>
                          <input
                            type="number"
                            min={0}
                            step="any"
                            className="uk-input"
                            value={editTutar}
                            onChange={(e) => setEditTutar(e.target.value)}
                          />
                        </label>
                      )}
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-[var(--uk-muted)]">Ek not</span>
                        <input
                          className="uk-input"
                          value={editEkNot}
                          onChange={(e) => setEditEkNot(e.target.value)}
                        />
                      </label>
                    </div>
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
                  <div className="space-y-3.5">
                    {/* Üst satır: kişi + düzenli tutar + sıklık + Güncelle/Sil */}
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-brand text-lg font-bold leading-snug text-[var(--uk-ink)]">
                            {item.isim} {item.soyisim}
                          </h3>
                          {hasFixedAmount && (
                            <span className="rounded-full bg-[var(--uk-green)]/12 px-2.5 py-0.5 text-xs font-bold text-[var(--uk-green)]">
                              {formatTl(item.tutar)}
                            </span>
                          )}
                          <span className="rounded-full border border-[var(--uk-input-border)] px-2.5 py-0.5 text-xs font-semibold text-[var(--uk-muted)]">
                            {siklikLabel(item.siklik)}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--uk-muted)]">
                          {item.telefon && (
                            <a
                              href={`tel:0${item.telefon.replace(/\D/g, '')}`}
                              className="font-mono font-semibold text-[var(--uk-green)] hover:underline"
                            >
                              {item.telefon}
                            </a>
                          )}
                          {(item.vekalet_isim || item.vekalet_telefon) && (
                            <span>
                              Vekalet:{' '}
                              <strong className="text-[var(--uk-ink)]">
                                {item.vekalet_isim || '—'}
                              </strong>
                              {item.vekalet_telefon ? (
                                <>
                                  {' · '}
                                  <a
                                    href={`tel:0${item.vekalet_telefon.replace(/\D/g, '')}`}
                                    className="font-mono font-semibold text-[var(--uk-green)] hover:underline"
                                  >
                                    {item.vekalet_telefon}
                                  </a>
                                </>
                              ) : null}
                            </span>
                          )}
                          {item.ek_not && <span className="break-words">{item.ek_not}</span>}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => startEdit(item)}
                          className="uk-btn-edit inline-flex h-9 min-h-0 w-full cursor-pointer items-center justify-center px-3.5 text-xs font-bold transition hover:-translate-y-0.5 sm:w-auto"
                        >
                          Güncelle
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDelete(item)}
                          className="uk-btn-danger inline-flex h-9 min-h-0 w-full cursor-pointer items-center justify-center px-3.5 text-xs font-bold transition hover:-translate-y-0.5 sm:w-auto"
                        >
                          Sil
                        </button>
                      </div>
                    </div>

                    {/* Orta alan: durum + gecikme uyarısı + birleşik Bağış yaptı kutusu */}
                    <div className="flex flex-col gap-3 rounded-xl border border-[var(--uk-input-border)] bg-[var(--uk-surface)] p-3 sm:p-3.5 lg:flex-row lg:items-center lg:justify-between">
                      <div className="flex flex-wrap items-center gap-2">
                        {item.siklik === 'karisik' ? (
                          st.lastDate ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--uk-green)]/12 px-2.5 py-1 text-xs font-bold text-[var(--uk-green)]">
                              ✓ Son bağış: {formatTrShortDate(st.lastDate)}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--uk-u1-bg)] px-2.5 py-1 text-xs font-bold text-[var(--uk-u1-text)]">
                              ✕ Hiç bağış yapmamıştır
                            </span>
                          )
                        ) : st.paidCurrent ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--uk-green)]/15 px-2.5 py-1 text-xs font-bold text-[var(--uk-green)]">
                            ✓ Bağış yapmıştır
                            {st.lastDate ? ` (${formatTrShortDate(st.lastDate)})` : ''}
                          </span>
                        ) : !st.lastDate ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--uk-u1-bg)] px-2.5 py-1 text-xs font-bold text-[var(--uk-u1-text)]">
                            ✕ Hiç bağış yapmamıştır
                          </span>
                        ) : st.overdue ? (
                          <div className="inline-flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-xl border border-amber-500/35 bg-[var(--uk-u2-bg)] px-3 py-1.5 text-xs font-bold text-[var(--uk-u2-text)]">
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-amber-600 text-[11px] font-black text-white"
                                aria-hidden
                              >
                                !
                              </span>
                              <span>
                                Bağış tarihi gecikti ({st.overdueLabel}), bağışçıya bildirin
                              </span>
                            </span>
                            {st.nextDueDate && (
                              <span className="rounded-md border border-amber-600/25 bg-[var(--uk-surface)]/80 px-2 py-0.5 font-mono text-[11px] font-extrabold text-[var(--uk-u2-text)]">
                                Beklenen tarih: {formatTrShortDate(st.nextDueDate)}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-[var(--uk-u2-bg)] px-2.5 py-1 text-xs font-bold text-[var(--uk-u2-text)]">
                            Bugün bağış günü
                          </span>
                        )}

                        {st.nextDueDate && !st.overdue && (
                          <span className="w-full text-xs text-[var(--uk-muted)] sm:w-auto">
                            Sonraki bağış tarihi:{' '}
                            <strong>{formatTrShortDate(st.nextDueDate)}</strong>
                          </span>
                        )}
                      </div>

                      {/* Birleşik "Bağış yaptı" işlem kutusu veya "Dönem tamamlandı" + Erkenden bağış ekle */}
                      <div className="flex w-full shrink-0 flex-col items-stretch gap-1.5 sm:w-auto sm:items-end">
                        {st.canTick || earlyUnlock[item.id] ? (
                          <div className="flex w-full shrink-0 flex-col gap-2 rounded-xl border border-[var(--uk-green)]/25 bg-[var(--uk-sand)]/60 p-2 sm:w-auto sm:flex-row sm:items-center">
                            {hasFixedAmount ? (
                              <>
                                <div className="grid shrink-0 grid-cols-2 gap-1 rounded-lg bg-[var(--uk-surface)] p-1 sm:inline-flex">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setTickState(item.id, { mode: 'fixed', custom: '' })
                                    }
                                    className={[
                                      'h-8 min-h-0 shrink-0 cursor-pointer whitespace-nowrap rounded-md px-2.5 text-[11px] font-bold transition',
                                      tState.mode === 'fixed'
                                        ? 'bg-[var(--uk-green)] text-white shadow-sm'
                                        : 'text-[var(--uk-muted)] hover:text-[var(--uk-ink)]',
                                    ].join(' ')}
                                  >
                                    Sabit ({formatTl(item.tutar)})
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setTickState(item.id, { mode: 'custom' })}
                                    className={[
                                      'h-8 min-h-0 shrink-0 cursor-pointer whitespace-nowrap rounded-md px-2.5 text-[11px] font-bold transition',
                                      tState.mode === 'custom'
                                        ? 'bg-[var(--uk-green)] text-white shadow-sm'
                                        : 'text-[var(--uk-muted)] hover:text-[var(--uk-ink)]',
                                    ].join(' ')}
                                  >
                                    Farklı tutar
                                  </button>
                                </div>

                                {tState.mode === 'custom' && (
                                  <input
                                    type="number"
                                    min={0}
                                    step="any"
                                    value={tState.custom}
                                    onChange={(e) =>
                                      setTickState(item.id, { custom: e.target.value })
                                    }
                                    placeholder="Tutar (₺)"
                                    className="uk-input !h-9 !min-h-0 w-full !py-1 text-xs sm:!w-28"
                                  />
                                )}
                              </>
                            ) : (
                              <input
                                type="number"
                                min={0}
                                step="any"
                                value={tState.custom}
                                onChange={(e) =>
                                  setTickState(item.id, { mode: 'custom', custom: e.target.value })
                                }
                                placeholder="Bağış tutarı (₺)"
                                className="uk-input !h-9 !min-h-0 w-full !py-1 text-xs sm:!w-36"
                              />
                            )}

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleTickPayment(item)}
                              className="inline-flex h-9 min-h-0 w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--uk-green)] px-4 text-xs font-bold text-white shadow-sm transition duration-150 hover:-translate-y-0.5 hover:brightness-110 hover:shadow-md sm:w-auto"
                              title="Bugünün tarihiyle bağış yapıldı olarak işaretle"
                            >
                              <span aria-hidden>✓</span>
                              <span>
                                {item.siklik === 'karisik' ? 'Bağış ekle' : 'Bağış yaptı'}
                              </span>
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled
                            className="inline-flex h-9 min-h-0 w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-xl border border-[var(--uk-input-border)] bg-[var(--uk-sand)] px-3.5 text-xs font-bold text-[var(--uk-muted)] opacity-75 sm:w-auto"
                            title="Bu dönem için bağış zaten işaretlendi"
                          >
                            <span aria-hidden>✓</span>
                            <span>Dönem tamamlandı</span>
                          </button>
                        )}

                        {!st.canTick && (
                          <label className="inline-flex cursor-pointer select-none items-center gap-1.5 self-start text-[11px] font-medium text-[var(--uk-muted)] transition hover:text-[var(--uk-ink)] sm:self-end">
                            <input
                              type="checkbox"
                              checked={Boolean(earlyUnlock[item.id])}
                              onChange={(e) =>
                                setEarlyUnlock((prev) => ({
                                  ...prev,
                                  [item.id]: e.target.checked,
                                }))
                              }
                              className="size-3.5 cursor-pointer accent-[var(--uk-green)]"
                            />
                            <span>Erkenden bağış ekle</span>
                          </label>
                        )}
                      </div>
                    </div>

                    {/* Alt satır: Son 5 bağış geçmişi (tarih + tutar) + Toplam yapılan bağış */}
                    {(recentPayments.length > 0 || totalDonated > 0) && (
                      <div className="flex flex-col gap-3 border-t border-[var(--uk-input-border)]/60 pt-3 sm:flex-row sm:items-end sm:justify-between">
                        <div className="space-y-2 text-xs">
                          <p className="font-semibold text-[var(--uk-muted)]">
                            Son bağışlar (en fazla 5):
                          </p>
                          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                            {recentPayments.map((p, idx) => (
                              <div
                                key={`${p.tarih}-${idx}`}
                                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--uk-input-border)] bg-[var(--uk-sand)]/70 px-2.5 py-1.5"
                              >
                                <div className="min-w-0 leading-tight">
                                  <p className="truncate font-mono text-[11px] font-bold text-[var(--uk-ink)]">
                                    ✓ {formatTrShortDate(p.tarih)}
                                  </p>
                                  <p className="font-mono text-[11px] font-semibold text-[var(--uk-green)]">
                                    {formatTl(p.tutar)}
                                  </p>
                                </div>
                                {idx === 0 && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleRemoveLastTick(item)}
                                    className="inline-flex size-5 min-h-0 shrink-0 cursor-pointer items-center justify-center rounded-full text-xs font-bold text-[var(--uk-danger)] transition hover:bg-[var(--uk-u1-bg)]"
                                    title="Son tiki geri al"
                                    aria-label="Son tiki geri al"
                                  >
                                    ×
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="flex w-full items-center justify-between gap-2 rounded-xl bg-[var(--uk-green)]/10 px-3.5 py-2 text-xs sm:w-auto sm:shrink-0 sm:justify-start">
                          <span className="font-medium text-[var(--uk-muted)]">
                            Toplam yapılan bağış:
                          </span>
                          <span className="font-mono text-sm font-extrabold text-[var(--uk-green)]">
                            {formatTl(totalDonated)}
                          </span>
                        </div>
                      </div>
                    )}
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
