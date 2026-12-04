import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { supabase, isSupabaseConfigured } from '../../lib/supabase'
import { useAuth } from '../auth/AuthContext'
import { kayitPath } from '../../shared/utils/kayitPath'
import type {
  BakmaklaYukumluKaydi,
  BasvuruSubmitPayload,
  DigerFertKaydi,
} from '../../types/database'
import { parseMoneyInput } from '../../shared/utils/money'
import {
  clampPhoneInput,
  isValidMobilePhone,
  normalizePhoneForStore,
  phoneInputWarning,
  PHONE_FORMAT_HINT,
} from '../../shared/utils/phone'
import { scrollToField } from '../../shared/utils/scrollToField'
import { useToast } from '../../shared/toast/ToastContext'
import ScrollToTopButton from '../../shared/components/ScrollToTopButton'
import PublicTopBar from '../site/PublicTopBar'
import { useLocale } from '../site/i18n'
import { BASVURU_I18N } from './basvuruI18n'
import {
  BELGE_ILETISIM_TELEFON,
  CINSIYET_OPTIONS,
  OTURDUGU_EV_OPTIONS,
  SOSYAL_GUVENCE_OPTIONS,
} from './constants'
import { emptyBakmakla, emptyBasvuruForm, emptyDigerFert } from './formDefaults'

const PUBLIC_BASVURU_DRAFT_KEY = 'uk-basvuru-public-draft-v1'

type PublicBasvuruDraft = {
  form: BasvuruSubmitPayload
  sosyalDigerList: string[]
}

function loadPublicBasvuruDraft(): PublicBasvuruDraft | null {
  try {
    const raw = localStorage.getItem(PUBLIC_BASVURU_DRAFT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as PublicBasvuruDraft
    if (!parsed?.form || typeof parsed.form !== 'object') return null
    return {
      form: {
        ...emptyBasvuruForm(),
        ...parsed.form,
        ulke: 'Türkiye',
        il: 'Balıkesir',
      },
      sosyalDigerList: Array.isArray(parsed.sosyalDigerList) && parsed.sosyalDigerList.length
        ? parsed.sosyalDigerList
        : [''],
    }
  } catch {
    return null
  }
}

function savePublicBasvuruDraft(form: BasvuruSubmitPayload, sosyalDigerList: string[]) {
  try {
    localStorage.setItem(PUBLIC_BASVURU_DRAFT_KEY, JSON.stringify({ form, sosyalDigerList }))
  } catch {
    // ignore
  }
}

function clearPublicBasvuruDraft() {
  try {
    localStorage.removeItem(PUBLIC_BASVURU_DRAFT_KEY)
  } catch {
    // ignore
  }
}

function Section({
  id,
  title,
  required,
  children,
}: {
  id?: string
  title: string
  required?: boolean
  children: ReactNode
}) {
  return (
    <section id={id} className="uk-card space-y-4 p-4 sm:p-5">
      <h3 className="font-brand border-b border-[rgba(15,74,56,0.1)] pb-2 text-lg font-semibold text-[var(--uk-green)]">
        {title}
        {required ? <span className="text-[var(--uk-danger)]"> *</span> : null}
      </h3>
      {children}
    </section>
  )
}

function Field({
  id,
  label,
  children,
  required,
}: {
  id?: string
  label: string
  children: ReactNode
  required?: boolean
}) {
  return (
    <label id={id} className="block space-y-1.5">
      <span className="text-sm font-medium text-[var(--uk-ink)]">
        {label}
        {required ? <span className="text-[var(--uk-danger)]"> *</span> : null}
      </span>
      {children}
    </label>
  )
}

function ToggleChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'rounded-full border px-3 py-1.5 text-sm font-semibold transition',
        active
          ? 'border-[var(--uk-green)] bg-[var(--uk-green)] text-white'
          : 'border-[var(--uk-input-border)] bg-[var(--uk-surface)] text-[var(--uk-ink)]',
      ].join(' ')}
    >
      {children}
    </button>
  )
}

const inputClass = 'uk-input text-base'

function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

function formatTrDate(iso: string) {
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return iso
  return `${d}/${m}/${y}`
}

export default function BasvuruPublicPage() {
  const { user } = useAuth()
  const { notify } = useToast()
  const { locale, t, dir } = useLocale()
  const bt = BASVURU_I18N[locale]
  const initialDraft = loadPublicBasvuruDraft()
  const [form, setForm] = useState<BasvuruSubmitPayload>(() =>
    initialDraft
      ? initialDraft.form
      : { ...emptyBasvuruForm(), ulke: 'Türkiye', il: 'Balıkesir' },
  )
  const [sosyalDigerList, setSosyalDigerList] = useState<string[]>(
    () => initialDraft?.sosyalDigerList ?? [''],
  )
  const [draftRestored, setDraftRestored] = useState(() => Boolean(initialDraft))
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<{ kayit_no: string } | null>(null)
  const [duplicatePhone, setDuplicatePhone] = useState(false)

  /** Sayfa her açıldığında en yukarıdan başla */
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [])

  /** Otomatik taslak — sekme kapansa veya siteye dönülse bile bilgiler kalır */
  useEffect(() => {
    if (done) return
    const timer = window.setTimeout(() => {
      savePublicBasvuruDraft(form, sosyalDigerList)
    }, 350)
    return () => window.clearTimeout(timer)
  }, [form, sosyalDigerList, done])

  function resetDraft() {
    clearPublicBasvuruDraft()
    setForm({ ...emptyBasvuruForm(), ulke: 'Türkiye', il: 'Balıkesir' })
    setSosyalDigerList([''])
    setDraftRestored(false)
    setError(null)
    notify('Form temizlendi', 'info')
  }

  function patch<K extends keyof BasvuruSubmitPayload>(key: K, value: BasvuruSubmitPayload[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function toggleBool(
    key: 'esi_hayatta' | 'anne_baba_birlikte' | 'baba_calisiyor' | 'anne_calisiyor',
    value: boolean,
  ) {
    setForm((prev) => ({
      ...prev,
      [key]: prev[key] === value ? null : value,
    }))
  }

  function toggleSosyal(item: string) {
    const cur = form.sosyal_guvence ?? []
    let next: string[]
    if (item === 'Yok') {
      next = cur.includes('Yok') ? [] : ['Yok']
    } else {
      const withoutYok = cur.filter((x) => x !== 'Yok')
      next = withoutYok.includes(item)
        ? withoutYok.filter((x) => x !== item)
        : [...withoutYok, item]
    }
    patch('sosyal_guvence', next)
    if (!next.includes('Diğer')) setSosyalDigerList([''])
  }

  function toggleOturduguEv(value: string) {
    setForm((prev) => {
      const next = prev.oturdugu_ev === value ? '' : value
      return {
        ...prev,
        oturdugu_ev: next,
        kira_tutari: next === 'Kira' ? prev.kira_tutari : null,
        oturdugu_ev_diger: next === 'Diğer' ? prev.oturdugu_ev_diger : '',
      }
    })
  }

  function updateBakmakla(index: number, key: keyof BakmaklaYukumluKaydi, value: string) {
    setForm((prev) => {
      const list = [...(prev.bakmakla_yukumlu ?? [])]
      list[index] = { ...list[index], [key]: value }
      return { ...prev, bakmakla_yukumlu: list }
    })
  }

  function updateDigerFert(index: number, patchRow: Partial<DigerFertKaydi>) {
    setForm((prev) => {
      const list = [...(prev.diger_fertler ?? [])]
      const next = { ...list[index], ...patchRow }
      if (patchRow.calisiyor === false) {
        next.isi = ''
        next.aylik_gelir = null
      }
      list[index] = next
      return { ...prev, diger_fertler: list }
    })
  }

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
    setError(null)

    function failField(fieldId: string, msg: string) {
      setError(msg)
      notify(msg, 'error')
      scrollToField(fieldId)
    }

    if (!isSupabaseConfigured) {
      setError('Sistem ayarları eksik. Lütfen daha sonra tekrar deneyin.')
      return
    }
    // Yukarıdan aşağı zorunlu alan sırası
    if (!form.tc_kimlik?.trim()) {
      failField('bf-tc', 'T.C. Kimlik No zorunludur.')
      return
    }
    if (!form.cinsiyet?.trim()) {
      failField('bf-cinsiyet', 'Cinsiyet seçimi zorunludur.')
      return
    }
    if (!form.adi.trim()) {
      failField('bf-adi', 'Adı zorunludur.')
      return
    }
    if (!form.soyadi.trim()) {
      failField('bf-soyadi', 'Soyadı zorunludur.')
      return
    }
    if (!form.dogum_yeri?.trim()) {
      failField('bf-dogum-yeri', 'Doğum yeri zorunludur.')
      return
    }
    if (!form.dogum_tarihi?.trim()) {
      failField('bf-dogum-tarihi', 'Doğum tarihi zorunludur.')
      return
    }
    if (!form.medeni_hali?.trim()) {
      failField('bf-medeni-hali', 'Medeni hali zorunludur.')
      return
    }
    if (!form.uyrugu?.trim()) {
      failField('bf-uyrugu', 'Uyruğu zorunludur.')
      return
    }
    if (form.aile_nufusu == null || Number.isNaN(form.aile_nufusu)) {
      failField('bf-aile-nufusu', 'Aile nüfusu zorunludur.')
      return
    }
    if (!form.ilce?.trim()) {
      failField('bf-ilce', 'İlçe zorunludur.')
      return
    }
    if (!form.mahalle?.trim()) {
      failField('bf-mahalle', 'Mahalle zorunludur.')
      return
    }
    if (!form.blok_apt?.trim()) {
      failField('bf-blok', 'Blok / Apt zorunludur.')
      return
    }
    if (!form.telefon?.trim()) {
      failField('bf-telefon', 'Telefon no zorunludur.')
      return
    }
    if (!isValidMobilePhone(form.telefon)) {
      failField('bf-telefon', PHONE_FORMAT_HINT)
      return
    }
    const sosyal = buildSosyalPayload()
    if (sosyal.length === 0) {
      failField('bf-sosyal', 'Sosyal güvence seçimi zorunludur.')
      return
    }
    if ((form.sosyal_guvence ?? []).includes('Diğer') && !sosyal.some((s) => s.startsWith('Diğer:'))) {
      failField('bf-sosyal', 'Sosyal güvence “Diğer” için en az bir açıklama yazın.')
      return
    }
    if (!form.oturdugu_ev?.trim()) {
      failField('bf-oturdugu-ev', 'Oturduğu ev seçimi zorunludur.')
      return
    }
    if (form.oturdugu_ev === 'Diğer' && !form.oturdugu_ev_diger?.trim()) {
      failField('bf-oturdugu-ev', 'Oturduğu ev “Diğer” için açıklama yazın.')
      return
    }
    if (form.calisan_fert_sayisi == null || Number.isNaN(form.calisan_fert_sayisi)) {
      failField('bf-calisan-fert', 'Çalışan fert sayısı zorunludur.')
      return
    }
    if (!form.beyan_onay) {
      failField('bf-beyan', 'Başvuru için beyanı onaylamanız gerekir.')
      return
    }

    const bakmakla = (form.bakmakla_yukumlu ?? [])
      .map((r) => ({
        ...r,
        adi_soyadi: r.adi_soyadi.trim(),
      }))
      .filter((r) => r.adi_soyadi)

    const tel = normalizePhoneForStore(form.telefon)
    const digerFertler = (form.diger_fertler ?? []).map((f) => ({
      calisiyor: f.calisiyor,
      isi: f.calisiyor === true ? f.isi.trim() : '',
      aylik_gelir: f.calisiyor === true ? f.aylik_gelir : null,
    }))

    const payload: BasvuruSubmitPayload = {
      ...form,
      adi: form.adi.trim(),
      soyadi: form.soyadi.trim(),
      tc_kimlik: form.tc_kimlik?.trim() || '',
      dilekce: form.dilekce?.trim() || '',
      dogum_yeri: form.dogum_yeri.trim(),
      medeni_hali: form.medeni_hali.trim(),
      uyrugu: form.uyrugu?.trim() || '',
      ulke: 'Türkiye',
      il: 'Balıkesir',
      ilce: form.ilce.trim(),
      mahalle: form.mahalle.trim(),
      blok_apt: form.blok_apt?.trim() || '',
      telefon: tel,
      cep: tel,
      sosyal_guvence: sosyal,
      bakmakla_yukumlu: bakmakla,
      diger_fertler: digerFertler,
      baba_isi: form.baba_calisiyor === true ? form.baba_isi?.trim() || '' : '',
      baba_aylik_gelir: form.baba_calisiyor === true ? form.baba_aylik_gelir : null,
      anne_isi: form.anne_calisiyor === true ? form.anne_isi?.trim() || '' : '',
      anne_aylik_gelir: form.anne_calisiyor === true ? form.anne_aylik_gelir : null,
      kira_tutari: form.oturdugu_ev === 'Kira' ? Number(form.kira_tutari) || null : null,
      beyan_onay: true,
      basvuru_tarihi: form.basvuru_tarihi || todayIso(),
    }

    setSubmitting(true)
    const { data, error: err } = await supabase.rpc('submit_muhtac_basvuru', {
      p: payload,
    })
    setSubmitting(false)

    if (err) {
      setError(err.message || 'Başvuru gönderilemedi. Lütfen tekrar deneyin.')
      return
    }

    const result = data as { ok?: boolean; kayit_no?: string; reason?: string } | null

    if (result?.reason === 'duplicate_phone' || result?.ok === false) {
      setDuplicatePhone(true)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    if (!result?.ok || !result.kayit_no) {
      setError('Başvuru gönderilemedi. Lütfen tekrar deneyin veya derneği arayın.')
      return
    }
    clearPublicBasvuruDraft()
    setDone({ kayit_no: result.kayit_no })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (duplicatePhone) {
    return (
      <div className="min-h-screen bg-[var(--uk-sand)] px-4 py-10">
        <div className="mx-auto max-w-lg uk-card space-y-4 p-6 text-center sm:p-8">
          <h1 className="font-brand text-2xl font-bold text-[var(--uk-ink)]">Kaydınız zaten var</h1>
          <div className="rounded-2xl border border-[color-mix(in_srgb,var(--uk-gold)_45%,transparent)] bg-[color-mix(in_srgb,var(--uk-gold)_10%,transparent)] px-4 py-4 text-left text-sm leading-relaxed text-[var(--uk-ink)]">
            Bu telefon numarası ile daha önce muhtaç başvuru formu doldurulmuş. Başka bir sorunuz
            varsa lütfen şu numarayla iletişime geçiniz:
            <p className="mt-3 font-mono text-lg font-bold text-[var(--uk-green)]">
              {BELGE_ILETISIM_TELEFON}
            </p>
          </div>
          <button
            type="button"
            className="uk-btn-primary w-full"
            onClick={() => setDuplicatePhone(false)}
          >
            Forma dön
          </button>
        </div>
      </div>
    )
  }

  if (done) {
    return (
      <div className="min-h-screen bg-[var(--uk-sand)] px-4 py-10">
        <div className="mx-auto max-w-lg uk-card space-y-4 p-6 text-center sm:p-8">
          <p className="font-arabic text-xl text-[var(--uk-green)]" dir="rtl" lang="ar">
            الحَمْدُ لِلَّهِ
          </p>
          <h1 className="font-brand text-2xl font-bold text-[var(--uk-green)]">
            Başvurunuz gönderildi
          </h1>
          <div className="rounded-2xl border border-[color-mix(in_srgb,var(--uk-green)_25%,transparent)] bg-[color-mix(in_srgb,var(--uk-green)_8%,transparent)] px-4 py-4 text-left text-sm leading-relaxed text-[var(--uk-ink)]">
            Başvurunuz gönderildi. Ekiplerimiz tarafından incelenmektedir; olumlu olur ise sizlere
            dönüş yapılacaktır.
          </div>
          <div className="rounded-2xl bg-[color-mix(in_srgb,var(--uk-green)_10%,transparent)] px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--uk-muted)]">
              Kayıt no
            </p>
            <p className="mt-1 font-mono text-xl font-bold text-[var(--uk-green)]">{done.kayit_no}</p>
          </div>
          <div className="rounded-2xl border border-[var(--uk-input-border)] px-4 py-3 text-left text-sm">
            <p className="font-semibold text-[var(--uk-ink)]">Belgeler için</p>
            <p className="mt-1 text-[var(--uk-muted)]">
              İstenen belgeleri şu numarayla iletişime geçerek iletin:
            </p>
            <p className="mt-2 font-mono text-lg font-bold text-[var(--uk-green)]">
              {BELGE_ILETISIM_TELEFON}
            </p>
          </div>
          <div className="space-y-2.5">
            {user && done.kayit_no && (
              <Link
                to={kayitPath(done.kayit_no)}
                className="uk-btn-primary inline-flex w-full items-center justify-center gap-2"
              >
                <span>Kayıt sayfasına git</span>
                <span aria-hidden>→</span>
              </Link>
            )}
            <button
              type="button"
              className={user ? 'uk-btn-ghost w-full py-3 text-sm font-bold' : 'uk-btn-primary w-full'}
              onClick={() => {
                setDone(null)
                setForm(emptyBasvuruForm())
                setSosyalDigerList([''])
              }}
            >
              Yeni başvuru
            </button>
          </div>
        </div>
      </div>
    )
  }

  const sosyalOn = form.sosyal_guvence ?? []
  const digerFertler = form.diger_fertler ?? []
  const bakmakla = form.bakmakla_yukumlu ?? []

  return (
    <div className="min-h-screen bg-[var(--uk-sand)]" dir={dir}>
      <div className="sticky top-0 z-50">
        <PublicTopBar showBackToSite />
      </div>

      <header
        className="px-4 pb-8 pt-10 text-white"
        style={{
          background: 'linear-gradient(165deg, #0a2f24 0%, #0f4a38 45%, #1a6b52 100%)',
        }}
      >
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-arabic text-2xl text-[#e8d5a3]" dir="rtl" lang="ar">
            بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
          </p>
          <p className="mt-4 text-xs font-medium uppercase tracking-[0.2em] text-white/70">
            Balıkesir
          </p>
          <h1 className="mt-1 font-brand text-3xl font-bold sm:text-4xl">Umut Kervanı</h1>
          <p className="mt-2 text-sm text-white/85">{bt.formTitle}</p>
        </div>
      </header>

      <form
        noValidate
        onSubmit={(e) => void handleSubmit(e)}
        className="mx-auto max-w-2xl space-y-5 px-4 py-6 pb-16"
      >
        {draftRestored && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[color-mix(in_srgb,var(--uk-green)_25%,transparent)] bg-[color-mix(in_srgb,var(--uk-green)_8%,var(--uk-surface))] px-4 py-3 text-sm text-[var(--uk-ink)]">
            <span>
              <strong className="text-[var(--uk-green)]">{bt.draftRestoredTitle}</strong>{' '}
              {bt.draftRestoredDesc}
            </span>
            <button
              type="button"
              onClick={resetDraft}
              className="rounded-lg border border-[var(--uk-input-border)] bg-[var(--uk-surface)] px-3 py-1 text-xs font-bold text-[var(--uk-danger)] hover:bg-[var(--uk-sand)]"
            >
              {bt.clearForm}
            </button>
          </div>
        )}
        <Section title={bt.secDilekce}>
          <Field label={bt.dilekceLabel}>
            <textarea
              rows={4}
              className={inputClass}
              value={form.dilekce ?? ''}
              onChange={(e) => patch('dilekce', e.target.value)}
              placeholder={bt.dilekcePlaceholder}
            />
          </Field>
        </Section>

        <Section title={bt.secKisiAile}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="bf-tc" label={bt.tcKimlik} required>
              <input
                className={inputClass}
                inputMode="numeric"
                maxLength={11}
                value={form.tc_kimlik ?? ''}
                onChange={(e) => patch('tc_kimlik', e.target.value.replace(/\D/g, '').slice(0, 11))}
              />
            </Field>
            <Field id="bf-cinsiyet" label={bt.cinsiyet} required>
              <select
                className={inputClass}
                value={form.cinsiyet ?? ''}
                onChange={(e) => patch('cinsiyet', e.target.value)}
              >
                <option value="">{bt.secin}</option>
                {CINSIYET_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {bt.optLabels[c] ?? c}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="bf-adi" label={bt.adi} required>
              <input
                className={inputClass}
                value={form.adi}
                onChange={(e) => patch('adi', e.target.value)}
              />
            </Field>
            <Field id="bf-soyadi" label={bt.soyadi} required>
              <input
                className={inputClass}
                value={form.soyadi}
                onChange={(e) => patch('soyadi', e.target.value)}
              />
            </Field>
            <Field id="bf-dogum-yeri" label={bt.dogumYeri} required>
              <input
                className={inputClass}
                value={form.dogum_yeri ?? ''}
                onChange={(e) => patch('dogum_yeri', e.target.value)}
              />
            </Field>
            <Field id="bf-dogum-tarihi" label={bt.dogumTarihi} required>
              <input
                type="date"
                className={inputClass}
                value={form.dogum_tarihi ?? ''}
                onChange={(e) => patch('dogum_tarihi', e.target.value)}
              />
            </Field>
            <Field id="bf-medeni-hali" label={bt.medeniHali} required>
              <input
                className={inputClass}
                value={form.medeni_hali ?? ''}
                onChange={(e) => patch('medeni_hali', e.target.value)}
                placeholder={bt.medeniHaliPh}
              />
            </Field>
            <Field id="bf-uyrugu" label={bt.uyrugu} required>
              <input
                className={inputClass}
                value={form.uyrugu ?? ''}
                onChange={(e) => patch('uyrugu', e.target.value)}
                placeholder="T.C."
              />
            </Field>
            <Field id="bf-aile-nufusu" label={bt.aileNufusu} required>
              <input
                type="number"
                min={0}
                className={inputClass}
                value={form.aile_nufusu ?? ''}
                onChange={(e) =>
                  patch('aile_nufusu', e.target.value === '' ? null : Number(e.target.value))
                }
              />
            </Field>
            <Field label={bt.kanGrubu}>
              <input
                className={inputClass}
                value={form.kan_grubu ?? ''}
                onChange={(e) => patch('kan_grubu', e.target.value)}
              />
            </Field>
            <Field label={bt.esininAdi}>
              <input
                className={inputClass}
                value={form.esinin_adi ?? ''}
                onChange={(e) => patch('esinin_adi', e.target.value)}
              />
            </Field>
            <Field label={bt.esininTc}>
              <input
                className={inputClass}
                inputMode="numeric"
                maxLength={11}
                value={form.esinin_tc ?? ''}
                onChange={(e) => patch('esinin_tc', e.target.value.replace(/\D/g, '').slice(0, 11))}
              />
            </Field>
          </div>

          <div className="mt-2 space-y-3">
            <p className="text-sm font-medium">{bt.esiHayattaMi}</p>
            <div className="flex flex-wrap gap-2">
              {[
                { v: true, label: bt.evet },
                { v: false, label: bt.hayir },
              ].map((o) => (
                <ToggleChip
                  key={String(o.v)}
                  active={form.esi_hayatta === o.v}
                  onClick={() => toggleBool('esi_hayatta', o.v)}
                >
                  {o.label}
                </ToggleChip>
              ))}
            </div>
            {form.esi_hayatta === false && (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={bt.esOlumTarihi}>
                  <input
                    type="date"
                    className={inputClass}
                    value={form.es_olum_tarihi ?? ''}
                    onChange={(e) => patch('es_olum_tarihi', e.target.value)}
                  />
                </Field>
                <Field label={bt.esOlumNedeni}>
                  <input
                    className={inputClass}
                    value={form.es_olum_nedeni ?? ''}
                    onChange={(e) => patch('es_olum_nedeni', e.target.value)}
                  />
                </Field>
              </div>
            )}
          </div>
        </Section>

        <Section title={bt.secIletisim}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={bt.ulke}>
              <input
                className={`${inputClass} cursor-not-allowed opacity-75`}
                value="Türkiye"
                readOnly
                aria-readonly="true"
              />
            </Field>
            <Field label={bt.il} required>
              <input
                className={`${inputClass} cursor-not-allowed opacity-75`}
                value="Balıkesir"
                readOnly
                aria-readonly="true"
              />
            </Field>
            <Field id="bf-ilce" label={bt.ilce} required>
              <input
                className={inputClass}
                value={form.ilce ?? ''}
                onChange={(e) => patch('ilce', e.target.value)}
              />
            </Field>
            <Field id="bf-mahalle" label={bt.mahalle} required>
              <input
                className={inputClass}
                value={form.mahalle ?? ''}
                onChange={(e) => patch('mahalle', e.target.value)}
              />
            </Field>
            <Field label={bt.cadde}>
              <input
                className={inputClass}
                value={form.cadde ?? ''}
                onChange={(e) => patch('cadde', e.target.value)}
              />
            </Field>
            <Field label={bt.sokak}>
              <input
                className={inputClass}
                value={form.sokak ?? ''}
                onChange={(e) => patch('sokak', e.target.value)}
              />
            </Field>
            <Field id="bf-blok" label={bt.blokApt} required>
              <input
                className={inputClass}
                value={form.blok_apt ?? ''}
                onChange={(e) => patch('blok_apt', e.target.value)}
              />
            </Field>
            <Field label={bt.disKapi}>
              <input
                className={inputClass}
                value={form.dis_kapi ?? ''}
                onChange={(e) => patch('dis_kapi', e.target.value)}
              />
            </Field>
            <Field label={bt.daireNo}>
              <input
                className={inputClass}
                value={form.daire_no ?? ''}
                onChange={(e) => patch('daire_no', e.target.value)}
              />
            </Field>
            <Field id="bf-telefon" label={bt.telefonNo} required>
              <input
                className={inputClass}
                inputMode="numeric"
                value={form.telefon ?? ''}
                onChange={(e) => patch('telefon', clampPhoneInput(e.target.value))}
                maxLength={10}
                placeholder="5395555555"
              />
              <span className="mt-1 block text-xs text-[var(--uk-muted)]">{bt.telefonHint}</span>
              {phoneInputWarning(form.telefon ?? '') && (
                <span className="mt-1 block text-xs font-semibold text-[var(--uk-danger)]">
                  {phoneInputWarning(form.telefon ?? '')}
                </span>
              )}
            </Field>
            <Field label={bt.email}>
              <input
                type="email"
                className={inputClass}
                value={form.email ?? ''}
                onChange={(e) => patch('email', e.target.value)}
              />
            </Field>
          </div>
        </Section>

        <Section id="bf-sosyal" title={bt.secSosyal} required>
          <p className="text-xs text-[var(--uk-muted)]">
            {bt.sosyalHint}
          </p>
          <div className="flex flex-wrap gap-2">
            {SOSYAL_GUVENCE_OPTIONS.map((o) => (
              <ToggleChip key={o} active={sosyalOn.includes(o)} onClick={() => toggleSosyal(o)}>
                {bt.optLabels[o] ?? o}
              </ToggleChip>
            ))}
          </div>
          {sosyalOn.includes('Diğer') && (
            <div className="space-y-2 rounded-xl border border-[color-mix(in_srgb,var(--uk-green)_12%,transparent)] p-3">
              <p className="text-xs font-bold text-[var(--uk-muted)]">Diğer açıklamaları</p>
              {sosyalDigerList.map((val, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    className={inputClass}
                    value={val}
                    onChange={(e) => {
                      const next = [...sosyalDigerList]
                      next[i] = e.target.value
                      setSosyalDigerList(next)
                    }}
                    placeholder={`Diğer ${i + 1}`}
                  />
                  <button
                    type="button"
                    className="shrink-0 rounded-xl border border-[var(--uk-input-border)] px-3 text-xs font-bold text-[var(--uk-danger)]"
                    onClick={() =>
                      setSosyalDigerList((list) =>
                        list.length <= 1 ? [''] : list.filter((_, j) => j !== i),
                      )
                    }
                  >
                    Sil
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="uk-btn-ghost w-full py-2 text-sm"
                onClick={() => setSosyalDigerList((list) => [...list, ''])}
              >
                + Diğer ekle
              </button>
            </div>
          )}
        </Section>

        <Section id="bf-oturdugu-ev" title={bt.secEv} required>
          <p className="text-xs text-[var(--uk-muted)]">
            {bt.evHint}
          </p>
          <div className="flex flex-wrap gap-2">
            {OTURDUGU_EV_OPTIONS.map((o) => (
              <ToggleChip
                key={o}
                active={form.oturdugu_ev === o}
                onClick={() => toggleOturduguEv(o)}
              >
                {bt.optLabels[o] ?? o}
              </ToggleChip>
            ))}
          </div>
          {form.oturdugu_ev === 'Kira' && (
            <Field label={bt.kiraTutari}>
              <input
                className={inputClass}
                inputMode="decimal"
                value={form.kira_tutari ?? ''}
                onChange={(e) => patch('kira_tutari', parseMoneyInput(e.target.value))}
              />
            </Field>
          )}
          {form.oturdugu_ev === 'Diğer' && (
            <Field label={bt.digerBelirtin} required>
              <input
                className={inputClass}
                required
                value={form.oturdugu_ev_diger ?? ''}
                onChange={(e) => patch('oturdugu_ev_diger', e.target.value)}
              />
            </Field>
          )}
        </Section>

        <Section title={bt.secSosyoEkonomik}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="bf-calisan-fert" label={bt.calisanFertSayisi} required>
              <input
                type="number"
                min={0}
                className={inputClass}
                value={form.calisan_fert_sayisi ?? ''}
                onChange={(e) =>
                  patch(
                    'calisan_fert_sayisi',
                    e.target.value === '' ? null : Number(e.target.value),
                  )
                }
              />
            </Field>
            <div>
              <p className="mb-1.5 text-sm font-medium">{bt.anneBabaBirlikteMi}</p>
              <div className="flex gap-2">
                {[
                  { v: true, label: bt.evet },
                  { v: false, label: bt.hayir },
                ].map((o) => (
                  <ToggleChip
                    key={String(o.v)}
                    active={form.anne_baba_birlikte === o.v}
                    onClick={() => toggleBool('anne_baba_birlikte', o.v)}
                  >
                    {o.label}
                  </ToggleChip>
                ))}
              </div>
            </div>
          </div>

          {(
            [
              ['baba', bt.baba],
              ['anne', bt.anne],
            ] as const
          ).map(([key, label]) => {
            const calKey = `${key}_calisiyor` as 'baba_calisiyor' | 'anne_calisiyor'
            const isiKey = `${key}_isi` as 'baba_isi' | 'anne_isi'
            const gelKey = `${key}_aylik_gelir` as 'baba_aylik_gelir' | 'anne_aylik_gelir'
            const calisiyor = form[calKey]
            return (
              <div
                key={key}
                className="rounded-xl border border-[color-mix(in_srgb,var(--uk-green)_12%,transparent)] p-3"
              >
                <p className="mb-2 text-sm font-bold text-[var(--uk-green)]">{label}</p>
                <div className="mb-2 flex gap-2">
                  {[
                    { v: true, label: bt.calisiyor },
                    { v: false, label: bt.calismiyor },
                  ].map((o) => (
                    <ToggleChip
                      key={String(o.v)}
                      active={calisiyor === o.v}
                      onClick={() => {
                        setForm((prev) => {
                          const nextVal = prev[calKey] === o.v ? null : o.v
                          return {
                            ...prev,
                            [calKey]: nextVal,
                            ...(nextVal !== true
                              ? { [isiKey]: '', [gelKey]: null }
                              : {}),
                          }
                        })
                      }}
                    >
                      {o.label}
                    </ToggleChip>
                  ))}
                </div>
                {calisiyor === true && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Field label={bt.isi}>
                      <input
                        className={inputClass}
                        value={form[isiKey] ?? ''}
                        onChange={(e) => patch(isiKey, e.target.value)}
                      />
                    </Field>
                    <Field label={bt.aylikGelir}>
                      <input
                        className={inputClass}
                        inputMode="decimal"
                        value={form[gelKey] ?? ''}
                        onChange={(e) => patch(gelKey, parseMoneyInput(e.target.value))}
                      />
                    </Field>
                  </div>
                )}
              </div>
            )
          })}

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-[var(--uk-green)]">{bt.digerFertler}</p>
              <button
                type="button"
                className="uk-btn-ghost px-3 py-1.5 text-xs"
                onClick={() => patch('diger_fertler', [...digerFertler, emptyDigerFert()])}
              >
                {bt.digerFertEkle}
              </button>
            </div>
            {digerFertler.length === 0 ? (
              <p className="text-sm text-[var(--uk-muted)]">—</p>
            ) : (
              digerFertler.map((row, i) => (
                <div
                  key={i}
                  className="space-y-2 rounded-xl border border-[color-mix(in_srgb,var(--uk-green)_12%,transparent)] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[var(--uk-muted)]">{bt.digerFert} {i + 1}</p>
                    <button
                      type="button"
                      className="text-xs font-bold text-[var(--uk-danger)]"
                      onClick={() =>
                        patch(
                          'diger_fertler',
                          digerFertler.filter((_, j) => j !== i),
                        )
                      }
                    >
                      {bt.sil}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { v: true, label: bt.calisiyor },
                      { v: false, label: bt.calismiyor },
                    ].map((o) => (
                      <ToggleChip
                        key={String(o.v)}
                        active={row.calisiyor === o.v}
                        onClick={() =>
                          updateDigerFert(i, {
                            calisiyor: row.calisiyor === o.v ? null : o.v,
                          })
                        }
                      >
                        {o.label}
                      </ToggleChip>
                    ))}
                  </div>
                  {row.calisiyor === true && (
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Field label={bt.isi}>
                        <input
                          className={inputClass}
                          value={row.isi}
                          onChange={(e) => updateDigerFert(i, { isi: e.target.value })}
                        />
                      </Field>
                      <Field label={bt.aylikGelir}>
                        <input
                          className={inputClass}
                          inputMode="decimal"
                          value={row.aylik_gelir ?? ''}
                          onChange={(e) =>
                            updateDigerFert(i, { aylik_gelir: parseMoneyInput(e.target.value) })
                          }
                        />
                      </Field>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </Section>

        <Section title={bt.secBakmakla}>
          <p className="text-xs text-[var(--uk-muted)]">
            {bt.bakmaklaHint}
          </p>
          <div className="space-y-4">
            {bakmakla.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[var(--uk-input-border)] px-3 py-4 text-center text-sm text-[var(--uk-muted)]">
                —
              </p>
            ) : (
              bakmakla.map((row, i) => (
                <div
                  key={i}
                  className="space-y-2 rounded-xl border border-[color-mix(in_srgb,var(--uk-green)_12%,transparent)] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[var(--uk-muted)]">{bt.kisi} {i + 1}</p>
                    <button
                      type="button"
                      className="text-xs font-bold text-[var(--uk-danger)]"
                      onClick={() =>
                        patch(
                          'bakmakla_yukumlu',
                          bakmakla.filter((_, j) => j !== i),
                        )
                      }
                    >
                      {bt.sil}
                    </button>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Field label={bt.adiSoyadi}>
                      <input
                        className={inputClass}
                        value={row.adi_soyadi}
                        onChange={(e) => updateBakmakla(i, 'adi_soyadi', e.target.value)}
                      />
                    </Field>
                    <Field label={bt.yakinligi}>
                      <input
                        className={inputClass}
                        value={row.yakinlik}
                        onChange={(e) => updateBakmakla(i, 'yakinlik', e.target.value)}
                      />
                    </Field>
                    <Field label={bt.cinsiyeti}>
                      <input
                        className={inputClass}
                        value={row.cinsiyet}
                        onChange={(e) => updateBakmakla(i, 'cinsiyet', e.target.value)}
                      />
                    </Field>
                    <Field label={bt.yasi}>
                      <input
                        className={inputClass}
                        value={row.yas}
                        onChange={(e) => updateBakmakla(i, 'yas', e.target.value)}
                      />
                    </Field>
                    <Field label={bt.medeniHali}>
                      <input
                        className={inputClass}
                        value={row.medeni_hali}
                        onChange={(e) => updateBakmakla(i, 'medeni_hali', e.target.value)}
                      />
                    </Field>
                    <Field label={bt.tahsili}>
                      <input
                        className={inputClass}
                        value={row.tahsili}
                        onChange={(e) => updateBakmakla(i, 'tahsili', e.target.value)}
                      />
                    </Field>
                    <Field label={bt.saglikDurumu}>
                      <input
                        className={inputClass}
                        value={row.saglik_durumu}
                        onChange={(e) => updateBakmakla(i, 'saglik_durumu', e.target.value)}
                      />
                    </Field>
                  </div>
                </div>
              ))
            )}
            <button
              type="button"
              className="uk-btn-ghost w-full py-2.5 text-sm"
              onClick={() => patch('bakmakla_yukumlu', [...bakmakla, emptyBakmakla()])}
            >
              {bt.kisiEkle}
            </button>
          </div>
        </Section>

        <Section id="bf-beyan" title={bt.secBeyan} required>
          <p className="text-sm leading-relaxed text-[var(--uk-ink)]">{bt.beyanMetni}</p>
          <label className="mt-3 flex items-start gap-3 rounded-xl border border-[var(--uk-input-border)] bg-[var(--uk-surface)] px-3 py-3">
            <input
              type="checkbox"
              className="mt-1 size-4 accent-[var(--uk-green)]"
              checked={form.beyan_onay}
              onChange={(e) => patch('beyan_onay', e.target.checked)}
            />
            <span className="text-sm font-medium">
              {bt.beyanOnayLabel} <span className="text-[var(--uk-danger)]">*</span>
            </span>
          </label>
          <div className="mt-3">
            <p className="text-sm font-medium text-[var(--uk-ink)]">{bt.tarih}</p>
            <p className="mt-1 rounded-xl border border-[var(--uk-input-border)] bg-[color-mix(in_srgb,var(--uk-muted)_8%,var(--uk-surface))] px-3 py-2.5 font-mono text-sm text-[var(--uk-ink)]">
              {formatTrDate(form.basvuru_tarihi || todayIso())}
            </p>
          </div>
        </Section>

        <Section title={bt.secBelgeler}>
          <ul className="space-y-2 text-sm text-[var(--uk-ink)]">
            <li className="rounded-xl border border-[color-mix(in_srgb,var(--uk-green)_12%,transparent)] px-3 py-2.5">
              <p className="font-semibold">{bt.belge1Baslik}</p>
              <p className="mt-0.5 text-xs text-[var(--uk-muted)]">{bt.belge1Alt}</p>
            </li>
            <li className="rounded-xl border border-[color-mix(in_srgb,var(--uk-green)_12%,transparent)] px-3 py-2.5">
              <p className="font-semibold">{bt.belge2Baslik}</p>
            </li>
            <li className="rounded-xl border border-[color-mix(in_srgb,var(--uk-green)_12%,transparent)] px-3 py-2.5">
              <p className="font-semibold">{bt.belge3Baslik}</p>
            </li>
          </ul>
          <div className="rounded-xl bg-[color-mix(in_srgb,var(--uk-green)_10%,transparent)] px-3 py-3 text-sm">
            <p className="font-semibold text-[var(--uk-green)]">{bt.belgeNasilBaslik}</p>
            <p className="mt-1 text-[var(--uk-ink)]">{bt.belgeNasilMetin}</p>
            <p className="mt-2 font-mono text-base font-bold text-[var(--uk-green)]">
              {BELGE_ILETISIM_TELEFON}
            </p>
          </div>
        </Section>

        {error && (
          <div className="rounded-xl bg-[color-mix(in_srgb,var(--uk-danger)_12%,transparent)] px-4 py-3 text-sm font-semibold text-[var(--uk-danger)]">
            {error}
          </div>
        )}

        <button type="submit" disabled={submitting} className="uk-btn-primary w-full text-base">
          {submitting ? bt.submittingBtn : bt.submitBtn}
        </button>

        <p className="text-center text-xs text-[var(--uk-muted)]">
          Umut Kervanı İnsani Yardım ve Eğitim Kültür Derneği · Balıkesir
        </p>
      </form>

      <ScrollToTopButton label={t('yukariCik')} dir={dir} />
    </div>
  )
}
