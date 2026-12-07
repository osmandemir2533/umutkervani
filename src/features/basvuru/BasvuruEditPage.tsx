import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { isSupabaseConfigured, supabase } from '../../lib/supabase'
import { useToast } from '../../shared/toast/ToastContext'
import { mapTespitEvToBasvuru } from '../../shared/utils/formSync'
import { kayitNoLookupValues } from '../../shared/utils/kayitNo'
import { basvuruPath, decodeKayitParam } from '../../shared/utils/kayitPath'
import {
  clampPhoneInput,
  isValidMobilePhone,
  normalizePhoneForStore,
  PHONE_FORMAT_HINT,
} from '../../shared/utils/phone'
import { PLACEHOLDER_PHONE, PLACEHOLDER_TEXT, splitAdSoyad } from '../../shared/utils/placeholderBasvuru'
import { explainSupabaseError } from '../../shared/utils/supabaseError'
import type { BasvuruFormu, BasvuruSubmitPayload, TespitFormu, Vaka } from '../../types/database'
import BasvuruFormFields from './BasvuruFormFields'
import { emptyBasvuruForm } from './formDefaults'

function basvuruToPayload(b: BasvuruFormu): BasvuruSubmitPayload {
  const base = emptyBasvuruForm()
  return {
    ...base,
    dilekce: b.dilekce ?? '',
    tc_kimlik: b.tc_kimlik ?? '',
    adi: b.adi ?? '',
    soyadi: b.soyadi ?? '',
    cinsiyet: b.cinsiyet ?? '',
    dogum_yeri: b.dogum_yeri ?? '',
    dogum_tarihi: b.dogum_tarihi ?? '',
    medeni_hali: b.medeni_hali ?? '',
    esinin_adi: b.esinin_adi ?? '',
    esinin_tc: b.esinin_tc ?? '',
    uyrugu: b.uyrugu ?? '',
    aile_nufusu: b.aile_nufusu,
    kan_grubu: b.kan_grubu ?? '',
    esi_hayatta: b.esi_hayatta,
    es_olum_tarihi: b.es_olum_tarihi ?? '',
    es_olum_nedeni: b.es_olum_nedeni ?? '',
    ulke: b.ulke ?? '',
    il: b.il ?? '',
    ilce: b.ilce ?? '',
    mahalle: b.mahalle ?? '',
    cadde: b.cadde ?? '',
    sokak: b.sokak ?? '',
    blok_apt: b.blok_apt ?? '',
    dis_kapi: b.dis_kapi ?? '',
    daire_no: b.daire_no ?? '',
    telefon: b.telefon || b.cep || '',
    cep: b.cep || b.telefon || '',
    email: b.email ?? '',
    sosyal_guvence: [...(b.sosyal_guvence ?? [])],
    oturdugu_ev: b.oturdugu_ev ?? '',
    oturdugu_ev_diger: b.oturdugu_ev_diger ?? '',
    kira_tutari: b.kira_tutari,
    calisan_fert_sayisi: b.calisan_fert_sayisi,
    anne_baba_birlikte: b.anne_baba_birlikte,
    baba_calisiyor: b.baba_calisiyor,
    baba_isi: b.baba_isi ?? '',
    baba_aylik_gelir: b.baba_aylik_gelir,
    anne_calisiyor: b.anne_calisiyor,
    anne_isi: b.anne_isi ?? '',
    anne_aylik_gelir: b.anne_aylik_gelir,
    diger_fertler: (b.diger_fertler ?? []).map((f) => ({ ...f })),
    bakmakla_yukumlu: (b.bakmakla_yukumlu ?? []).map((r) => ({ ...r })),
    beyan_onay: b.beyan_onay,
    basvuru_tarihi: b.basvuru_tarihi ?? undefined,
  }
}

/** Sosyal güvence listesinden “Diğer: …” satırlarını ayır */
function splitSosyal(list: string[]): { selected: string[]; digers: string[] } {
  const digers: string[] = []
  const selected: string[] = []
  for (const item of list) {
    if (item.startsWith('Diğer:')) {
      digers.push(item.replace(/^Diğer:\s*/, ''))
      if (!selected.includes('Diğer')) selected.push('Diğer')
    } else {
      selected.push(item)
    }
  }
  return { selected, digers: digers.length ? digers : [''] }
}

export default function BasvuruEditPage() {
  const { kayitNo: kayitNoParam } = useParams()
  const kayitNoKey = decodeKayitParam(kayitNoParam)
  const navigate = useNavigate()
  const { notify } = useToast()

  const [vaka, setVaka] = useState<Vaka | null>(null)
  const [formId, setFormId] = useState<string | null>(null)
  const [form, setForm] = useState<BasvuruSubmitPayload>(() => emptyBasvuruForm())
  const [sosyalDigerList, setSosyalDigerList] = useState<string[]>([''])
  const [baseline, setBaseline] = useState<{
    form: BasvuruSubmitPayload
    sosyalDigerList: string[]
  } | null>(null)
  const [draftRestored, setDraftRestored] = useState(false)
  const [prefilledFromTespit, setPrefilledFromTespit] = useState(false)
  const [draftReady, setDraftReady] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const draftKey = `uk-basvuru-edit-draft-v1:${kayitNoKey}`

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [kayitNoKey])

  useEffect(() => {
    if (!draftReady || loading || !baseline) return
    const timer = window.setTimeout(() => {
      try {
        const sameForm = JSON.stringify(form) === JSON.stringify(baseline.form)
        const sameSosyal =
          JSON.stringify(sosyalDigerList) === JSON.stringify(baseline.sosyalDigerList)
        if (sameForm && sameSosyal) {
          localStorage.removeItem(draftKey)
        } else {
          localStorage.setItem(draftKey, JSON.stringify({ form, sosyalDigerList }))
        }
      } catch {
        /* ignore */
      }
    }, 350)
    return () => window.clearTimeout(timer)
  }, [form, sosyalDigerList, baseline, draftKey, draftReady, loading])

  useEffect(() => {
    if (!draftRestored) return
    notify('Taslak geri yüklendi. Önceki yazdığınız bilgiler korunuyor.', 'info')
  }, [draftRestored, notify])

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!isSupabaseConfigured || !kayitNoKey) {
        setError('Kayıt bulunamadı')
        setLoading(false)
        return
      }
      const { data: vakaRow, error: vErr } = await supabase
        .from('vakalar')
        .select('*')
        .in('kayit_no', kayitNoLookupValues(kayitNoKey))
        .maybeSingle()
      if (cancelled) return
      if (vErr || !vakaRow) {
        setError(vErr?.message ?? 'Kayıt bulunamadı')
        setLoading(false)
        return
      }
      const v = vakaRow as Vaka
      setVaka(v)
      const { data: b } = await supabase
        .from('basvuru_formlari')
        .select('*')
        .eq('vaka_id', v.id)
        .maybeSingle()
      if (cancelled) return
      if (!b) {
        setError('1. form bulunamadı')
        setLoading(false)
        return
      }
      const row = b as BasvuruFormu
      setFormId(row.id)
      const payload = basvuruToPayload(row)
      const { selected, digers } = splitSosyal(payload.sosyal_guvence ?? [])
      payload.sosyal_guvence = selected

      // 1. form yer tutucu (2. formdan otomatik oluşturulmuş) ise 2. formdaki ortak bilgileri yansıt + bilgi şeridi göster
      const isPlaceholderBasvuru =
        (row.dilekce ?? '').trim() === PLACEHOLDER_TEXT && !row.beyan_onay
      if (isPlaceholderBasvuru) {
        const { data: tRow } = await supabase
          .from('tespit_formlari')
          .select('tc_kimlik, adi_soyadi, mahalle, telefon, ev_mulkiyet, ev_mulkiyet_diger, kira_tutari')
          .eq('vaka_id', v.id)
          .limit(1)
          .maybeSingle()
        if (!cancelled && tRow) {
          const t = tRow as Pick<
            TespitFormu,
            'tc_kimlik' | 'adi_soyadi' | 'mahalle' | 'telefon' | 'ev_mulkiyet' | 'ev_mulkiyet_diger' | 'kira_tutari'
          >
          if ((!payload.tc_kimlik || payload.tc_kimlik === PLACEHOLDER_TEXT) && t.tc_kimlik?.trim()) {
            payload.tc_kimlik = t.tc_kimlik.trim()
          }
          if ((!payload.adi || payload.adi === PLACEHOLDER_TEXT) && t.adi_soyadi?.trim()) {
            const sp = splitAdSoyad(t.adi_soyadi)
            payload.adi = sp.adi
            payload.soyadi = sp.soyadi
          }
          if ((!payload.mahalle || payload.mahalle === PLACEHOLDER_TEXT) && t.mahalle?.trim()) {
            payload.mahalle = t.mahalle.trim()
          }
          if ((!payload.telefon || payload.telefon === PLACEHOLDER_PHONE) && t.telefon?.trim()) {
            const cleanTel = clampPhoneInput(t.telefon)
            payload.telefon = cleanTel
            payload.cep = cleanTel
          }
          if ((!payload.oturdugu_ev || payload.oturdugu_ev === PLACEHOLDER_TEXT) && t.ev_mulkiyet?.trim()) {
            const evMapped = mapTespitEvToBasvuru(t.ev_mulkiyet, t.ev_mulkiyet_diger)
            payload.oturdugu_ev = evMapped.oturdugu_ev
            payload.oturdugu_ev_diger = evMapped.oturdugu_ev_diger ?? ''
            if (evMapped.oturdugu_ev === 'Kira' && t.kira_tutari) {
              payload.kira_tutari = t.kira_tutari
            }
          }
          setPrefilledFromTespit(true)
        }
      }

      setBaseline({ form: payload, sosyalDigerList: digers })

      let restored = false
      try {
        const raw = localStorage.getItem(draftKey)
        if (raw) {
          const parsed = JSON.parse(raw) as {
            form?: Partial<BasvuruSubmitPayload>
            sosyalDigerList?: string[]
          }
          if (parsed?.form) {
            setForm({ ...payload, ...parsed.form })
            setSosyalDigerList(
              Array.isArray(parsed.sosyalDigerList) && parsed.sosyalDigerList.length
                ? parsed.sosyalDigerList
                : digers,
            )
            restored = true
          }
        }
      } catch {
        /* ignore */
      }
      if (!restored) {
        setForm(payload)
        setSosyalDigerList(digers)
      }
      setDraftRestored(restored)
      setDraftReady(true)
      setLoading(false)
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [kayitNoKey])

  function buildSosyalPayload(): string[] {
    const selected = form.sosyal_guvence ?? []
    if (selected.includes('Yok')) return ['Yok']
    const fixed = selected.filter((x) => x !== 'Diğer')
    const digers = selected.includes('Diğer')
      ? sosyalDigerList.map((s) => s.trim()).filter(Boolean).map((s) => `Diğer: ${s}`)
      : []
    return [...fixed, ...digers]
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!formId || !vaka) return
    setError(null)

    if (!form.adi.trim() || !form.soyadi.trim()) {
      setError('Ad ve soyad zorunludur.')
      return
    }
    const telRaw = (form.telefon || form.cep || '').trim()
    if (!isValidMobilePhone(telRaw)) {
      setError(PHONE_FORMAT_HINT)
      return
    }
    const tel = normalizePhoneForStore(telRaw)
    const sosyal = buildSosyalPayload()

    setSaving(true)
    const bakmakla = (form.bakmakla_yukumlu ?? [])
      .map((r) => ({ ...r, adi_soyadi: r.adi_soyadi.trim() }))
      .filter((r) => r.adi_soyadi)

    const payload = {
      dilekce: form.dilekce?.trim() || null,
      tc_kimlik: form.tc_kimlik?.trim() || '',
      adi: form.adi.trim(),
      soyadi: form.soyadi.trim(),
      cinsiyet: form.cinsiyet || null,
      dogum_yeri: form.dogum_yeri?.trim() || null,
      dogum_tarihi: form.dogum_tarihi || null,
      medeni_hali: form.medeni_hali?.trim() || null,
      esinin_adi: form.esinin_adi?.trim() || null,
      esinin_tc: form.esinin_tc?.trim() || null,
      uyrugu: form.uyrugu?.trim() || null,
      aile_nufusu: form.aile_nufusu,
      kan_grubu: form.kan_grubu?.trim() || null,
      esi_hayatta: form.esi_hayatta,
      es_olum_tarihi: form.es_olum_tarihi || null,
      es_olum_nedeni: form.es_olum_nedeni?.trim() || null,
      ulke: form.ulke?.trim() || null,
      il: form.il?.trim() || null,
      ilce: form.ilce?.trim() || null,
      mahalle: form.mahalle?.trim() || null,
      cadde: form.cadde?.trim() || null,
      sokak: form.sokak?.trim() || null,
      blok_apt: form.blok_apt?.trim() || null,
      dis_kapi: form.dis_kapi?.trim() || null,
      daire_no: form.daire_no?.trim() || null,
      telefon: tel,
      cep: tel,
      email: form.email?.trim() || null,
      sosyal_guvence: sosyal,
      oturdugu_ev: form.oturdugu_ev || null,
      oturdugu_ev_diger: form.oturdugu_ev === 'Diğer' ? form.oturdugu_ev_diger?.trim() || null : null,
      kira_tutari: form.oturdugu_ev === 'Kira' ? Number(form.kira_tutari) || null : null,
      calisan_fert_sayisi: form.calisan_fert_sayisi,
      anne_baba_birlikte: form.anne_baba_birlikte,
      baba_calisiyor: form.baba_calisiyor,
      baba_isi: form.baba_calisiyor === true ? form.baba_isi?.trim() || null : null,
      baba_aylik_gelir: form.baba_calisiyor === true ? form.baba_aylik_gelir : null,
      anne_calisiyor: form.anne_calisiyor,
      anne_isi: form.anne_calisiyor === true ? form.anne_isi?.trim() || null : null,
      anne_aylik_gelir: form.anne_calisiyor === true ? form.anne_aylik_gelir : null,
      diger_fertler: (form.diger_fertler ?? []).map((f) => ({
        calisiyor: f.calisiyor,
        isi: f.calisiyor === true ? f.isi.trim() : '',
        aylik_gelir: f.calisiyor === true ? f.aylik_gelir : null,
      })),
      bakmakla_yukumlu: bakmakla,
      beyan_onay: form.beyan_onay,
      basvuru_tarihi: form.basvuru_tarihi,
      updated_at: new Date().toISOString(),
    }

    const { error: err } = await supabase.from('basvuru_formlari').update(payload).eq('id', formId)
    if (err) {
      setSaving(false)
      setError(explainSupabaseError(err.message).detail)
      notify(explainSupabaseError(err.message).title, 'error')
      return
    }

    await supabase
      .from('vakalar')
      .update({
        adi_soyadi: `${payload.adi} ${payload.soyadi}`.trim(),
        tc_kimlik: payload.tc_kimlik,
        telefon: tel,
        mahalle: payload.mahalle,
      })
      .eq('id', vaka.id)

    try {
      const { persistVakaIhtiyacSkoru } = await import('../../shared/utils/persistIhtiyacSkoru')
      await persistVakaIhtiyacSkoru(vaka.id)
    } catch {
      /* skor yazılamasa formu engelleme */
    }

    try {
      localStorage.removeItem(draftKey)
    } catch {
      /* ignore */
    }
    setSaving(false)
    notify('1. form güncellendi', 'success')
    navigate(basvuruPath(vaka.kayit_no))
  }

  if (loading) return <p className="text-[var(--uk-muted)]">Form yükleniyor…</p>
  if (error && !formId) {
    return (
      <div className="uk-card space-y-3 p-6">
        <p className="text-[var(--uk-danger)]">{error}</p>
        <Link to="/panel" className="uk-btn-primary inline-flex">
          Listeye dön
        </Link>
      </div>
    )
  }
  if (!vaka || !formId) return null

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-brand text-2xl font-bold text-[var(--uk-ink)]">1. formu düzenle</h2>
          <div className="uk-ornament mt-3 w-24" />
        </div>
        <Link
          to={basvuruPath(vaka.kayit_no)}
          className="text-sm font-semibold text-[var(--uk-green)] underline"
        >
          Detaya dön
        </Link>
      </div>

      {prefilledFromTespit && (
        <div className="rounded-2xl border border-[color-mix(in_srgb,var(--uk-gold)_40%,transparent)] bg-[color-mix(in_srgb,var(--uk-gold)_12%,var(--uk-surface))] px-4 py-3 text-sm leading-relaxed text-[var(--uk-ink)]">
          <strong className="text-[var(--uk-gold-text)]">2. formdan bilgiler aktarıldı:</strong>{' '}
          2. formdaki ortak bilgiler (T.C. Kimlik No, Adı Soyadı, Mahalle, Telefon No, Oturduğu Ev
          durumu ve kiraysa kira tutarı) ilgili alanlara otomatik yazıldı. İsterseniz
          değiştirebilirsiniz.
        </div>
      )}

      {draftRestored && baseline && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[color-mix(in_srgb,var(--uk-green)_28%,transparent)] bg-[color-mix(in_srgb,var(--uk-green)_10%,var(--uk-surface))] px-4 py-3 text-sm text-[var(--uk-ink)]">
          <span>
            <strong className="text-[var(--uk-green)]">Taslak geri yüklendi.</strong> Önceki
            yazdığınız bilgiler korunuyor.
          </span>
          <button
            type="button"
            onClick={() => {
              try {
                localStorage.removeItem(draftKey)
              } catch {
                /* ignore */
              }
              setForm(baseline.form)
              setSosyalDigerList(baseline.sosyalDigerList)
              setDraftRestored(false)
              notify('Taslak temizlendi, kayıtlı değerlere dönüldü.', 'info')
            }}
            className="uk-press rounded-lg border border-[color-mix(in_srgb,var(--uk-u1-text)_30%,transparent)] px-3 py-1.5 text-xs font-semibold text-[var(--uk-u1-text)] hover:bg-[var(--uk-u1-bg)]"
          >
            Formu temizle
          </button>
        </div>
      )}

      <BasvuruFormFields
        form={form}
        setForm={setForm}
        sosyalDigerList={sosyalDigerList}
        setSosyalDigerList={setSosyalDigerList}
        showBeyan
        lockBeyanDate
      />

      {error && (
        <div className="rounded-xl bg-[color-mix(in_srgb,var(--uk-danger)_12%,transparent)] px-4 py-3 text-sm font-semibold text-[var(--uk-danger)]">
          {error}
        </div>
      )}

      <div className="flex flex-col-reverse gap-3 border-t border-[color-mix(in_srgb,var(--uk-green)_12%,transparent)] pt-5 sm:flex-row sm:items-center sm:justify-end">
        <Link
          to={basvuruPath(vaka.kayit_no)}
          className="uk-btn-ghost w-full px-4 py-3.5 text-center text-sm sm:w-auto sm:min-w-36"
        >
          İptal
        </Link>
        <button
          type="submit"
          disabled={saving}
          className="uk-btn-primary w-full sm:w-auto sm:min-w-44"
        >
          {saving ? 'Kaydediliyor…' : 'Kaydet'}
        </button>
      </div>
    </form>
  )
}
