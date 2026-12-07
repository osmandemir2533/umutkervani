import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../auth/AuthContext'
import { CheckboxGroup } from '../../shared/components/CheckboxGroup'
import { mapBasvuruEvToTespit } from '../../shared/utils/formSync'
import { formatTl, netBakiye, parseMoneyInput, sumRecord, toplamGider } from '../../shared/utils/money'
import { formatKayitNo, generateKayitNo, kayitNoLookupValues } from '../../shared/utils/kayitNo'
import { decodeKayitParam, kayitPath, looksLikeUuid, tespitPath } from '../../shared/utils/kayitPath'
import {
  isValidMobilePhone,
  normalizePhoneForStore,
  phoneInputWarning,
  clampPhoneInput,
  PHONE_FORMAT_HINT,
} from '../../shared/utils/phone'
import { explainSupabaseError } from '../../shared/utils/supabaseError'
import { scrollToField } from '../../shared/utils/scrollToField'
import { asStringArray } from '../../shared/utils/array'
import { useToast } from '../../shared/toast/ToastContext'
import type {
  GelirDurumu,
  GiderDurumu,
  GiyimBedenKaydi,
  HastaKaydi,
  TespitFormu,
  TespitFormuInsert,
} from '../../types/database'
import {
  ACILIYET_OPTIONS,
  ACIL_IHTIYAC_OPTIONS,
  ADRES_DURUM_OPTIONS,
  EV_DURUM_OPTIONS,
  EV_ESYALARI_OPTIONS,
  EV_MULKIYET_OPTIONS,
  EV_OZELLIK_OPTIONS,
  EV_TIP_OPTIONS,
  GELIR_ALANLARI,
  GIDER_ALANLARI,
  MAGDURIYET_OPTIONS,
  MAL_VARLIGI_OPTIONS,
  SAGLIK_DURUM_OPTIONS,
  STK_OPTION,
  YAKINLIK_OPTIONS,
  YARDIM_KURUM_OPTIONS,
  YARDIM_TURU_OPTIONS,
} from './constants'
import {
  emptyGelir,
  emptyGider,
  emptyGiyimBeden,
  emptyHasta,
  emptyTespitForm,
  normalizeGiyimBedenleri,
  normalizeHastalar,
} from './formDefaults'
import {
  clearFormDraft,
  loadFormDraft,
  resolveDraftScope,
  saveFormDraft,
  type DraftScope,
} from './formDraft'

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
  required,
  children,
}: {
  id?: string
  label: string
  required?: boolean
  children: ReactNode
}) {
  return (
    <label id={id} className="block space-y-1.5">
      <span className="text-sm font-medium">
        {label}
        {required ? <span className="text-[var(--uk-danger)]"> *</span> : null}
      </span>
      {children}
    </label>
  )
}

const inputClass = 'uk-input text-base'

type BaselineSnap = {
  form: TespitFormuInsert
  yakinlikSecim: string
  yakinlikDiger: string
}

function rowToForm(row: TespitFormu): {
  form: TespitFormuInsert
  yakinlikSecim: string
  yakinlikDiger: string
} {
  const yakinlik = row.gorusulen_yakinlik ?? ''
  const yakinlikList = YAKINLIK_OPTIONS as readonly string[]
  let yakinlikSecim = ''
  let yakinlikDiger = ''
  if (yakinlik && yakinlikList.includes(yakinlik) && yakinlik !== 'Diğer') {
    yakinlikSecim = yakinlik
  } else if (yakinlik) {
    yakinlikSecim = 'Diğer'
    yakinlikDiger = yakinlik.startsWith('Diğer:') ? yakinlik.slice(6).trim() : yakinlik
  }

  return {
    yakinlikSecim,
    yakinlikDiger,
    form: {
      ...emptyTespitForm(),
      ...row,
      kayit_no: formatKayitNo(row.kayit_no) === '—' ? '' : formatKayitNo(row.kayit_no),
      telefon: row.telefon ?? '',
      magduriyet_diger: row.magduriyet_diger ?? '',
      acil_ihtiyac_diger: asStringArray(row.acil_ihtiyac_diger),
      giyim_bedenleri: normalizeGiyimBedenleri(row.giyim_bedenleri),
      yardim_stk_adi: row.yardim_stk_adi ?? '',
      yardim_kurumlari_diger: asStringArray(row.yardim_kurumlari_diger),
      yardim_turleri_diger: asStringArray(row.yardim_turleri_diger),
      mal_varligi_diger: asStringArray(row.mal_varligi_diger),
      ev_esyalari_diger: asStringArray(row.ev_esyalari_diger),
      ev_mulkiyet_diger: row.ev_mulkiyet_diger ?? '',
      kira_ev_problemi: Boolean(row.kira_ev_problemi),
      ev_durum_diger: row.ev_durum_diger ?? '',
      ev_tipi_diger: row.ev_tipi_diger ?? '',
      ev_ozellik_diger: asStringArray(row.ev_ozellik_diger),
      oda_sayisi: row.oda_sayisi != null ? String(row.oda_sayisi) : '',
      gelir: { ...emptyGelir(), ...(row.gelir ?? {}) },
      gider: { ...emptyGider(), ...(row.gider ?? {}) },
      saglik_diger: asStringArray(row.saglik_diger),
      hastalar: normalizeHastalar(row.hastalar, row),
      devamli_hasta_sayisi: row.devamli_hasta_sayisi ?? row.kronik_hasta_sayisi ?? null,
      tespit_tarihi: row.tespit_tarihi?.slice(0, 10) ?? '',
    },
  }
}

export default function TespitFormPage() {
  const { kayitNo: kayitNoParam } = useParams()
  const { pathname } = useLocation()
  const [searchParams] = useSearchParams()
  const vakaIdParam = searchParams.get('vaka')?.trim() || null
  const kayitNoKey = decodeKayitParam(kayitNoParam)
  const isNewForKayit = Boolean(kayitNoKey) && pathname.endsWith('/tespit/yeni')
  const isEdit = Boolean(kayitNoKey) && !isNewForKayit
  const linkedKayitScope = isNewForKayit ? kayitNoKey : vakaIdParam
  const draftScope: DraftScope = useMemo(
    () =>
      resolveDraftScope({
        isEdit,
        kayitNoKey,
        vakaId: linkedKayitScope,
      }),
    [isEdit, kayitNoKey, linkedKayitScope],
  )
  const navigate = useNavigate()
  const { user } = useAuth()
  const { notify } = useToast()

  const initialDraft = !isEdit ? loadFormDraft(draftScope) : null

  const [form, setForm] = useState<TespitFormuInsert>(() => {
    if (isEdit) {
      return { ...emptyTespitForm(), kayit_no: null }
    }
    if (initialDraft?.form) {
      return {
        ...emptyTespitForm(),
        ...initialDraft.form,
        kayit_no: initialDraft.form.kayit_no || (isNewForKayit ? kayitNoKey : generateKayitNo()),
      }
    }
    return { ...emptyTespitForm(), kayit_no: isNewForKayit ? kayitNoKey : generateKayitNo() }
  })
  const [recordId, setRecordId] = useState<string | null>(null)
  const [yakinlikSecim, setYakinlikSecim] = useState(() => initialDraft?.yakinlikSecim ?? '')
  const [yakinlikDiger, setYakinlikDiger] = useState(() => initialDraft?.yakinlikDiger ?? '')
  const [loading, setLoading] = useState(isEdit || isNewForKayit)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [draftRestored, setDraftRestored] = useState(() => Boolean(initialDraft))
  const [prefilledFromBasvuru, setPrefilledFromBasvuru] = useState(false)
  const [baseline, setBaseline] = useState<BaselineSnap>(() => {
    if (isEdit) {
      return {
        form: { ...emptyTespitForm(), kayit_no: null },
        yakinlikSecim: '',
        yakinlikDiger: '',
      }
    }
    const fresh = { ...emptyTespitForm(), kayit_no: isNewForKayit ? kayitNoKey : generateKayitNo() }
    return {
      form: {
        ...fresh,
        kayit_no: initialDraft?.form?.kayit_no || fresh.kayit_no,
        vaka_id: initialDraft?.form?.vaka_id ?? null,
      },
      yakinlikSecim: '',
      yakinlikDiger: '',
    }
  })
  const [draftReady, setDraftReady] = useState(!isEdit && !isNewForKayit)
  const autoFilledGorevliRef = useRef(false)

  /** Oturumdaki kullanıcının adını Vakıf Görevlisi alanına otomatik doldur (boşsa, düzeltilebilir) */
  useEffect(() => {
    if (loading || autoFilledGorevliRef.current || !user) return
    const meta = (user.user_metadata ?? {}) as Record<string, unknown>
    const rawName =
      (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
      (typeof meta.name === 'string' && meta.name.trim()) ||
      (typeof meta.display_name === 'string' && meta.display_name.trim()) ||
      (user.email ? user.email.split('@')[0] : '')
    if (!rawName) return
    autoFilledGorevliRef.current = true
    setForm((prev) =>
      prev.vakif_gorevlisi?.trim() ? prev : { ...prev, vakif_gorevlisi: rawName },
    )
  }, [loading, user])

  /** Tüm 2. formlar: yazılanlar localStorage’a (sekme kapanınca geri gelsin) */
  useEffect(() => {
    if (!draftReady || loading) return
    const timer = window.setTimeout(() => {
      saveFormDraft(draftScope, form, yakinlikSecim, yakinlikDiger)
    }, 400)
    return () => window.clearTimeout(timer)
  }, [form, yakinlikSecim, yakinlikDiger, draftScope, draftReady, loading])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [kayitNoKey, vakaIdParam])

  useEffect(() => {
    if (!draftRestored) return
    notify('Taslak geri yüklendi. Önceki yazdığınız bilgiler korunuyor.', 'info')
  }, [draftRestored, notify])

  /** Yeni kayıt (mevcut 1. form altında): /panel/kayit/:kayitNo/tespit/yeni veya ?vaka=uuid → 1. formdan ortak bilgileri ön doldur */
  useEffect(() => {
    if (isEdit) return
    if (!isNewForKayit && (!vakaIdParam || !looksLikeUuid(vakaIdParam))) return
    let cancelled = false

    async function prefillFromVaka() {
      const vakaQuery = isNewForKayit
        ? supabase
            .from('vakalar')
            .select('id, kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle')
            .in('kayit_no', kayitNoLookupValues(kayitNoKey))
            .limit(1)
            .maybeSingle()
        : supabase
            .from('vakalar')
            .select('id, kayit_no, adi_soyadi, tc_kimlik, telefon, mahalle')
            .eq('id', vakaIdParam!)
            .maybeSingle()

      const { data: vaka, error: vErr } = await vakaQuery
      if (cancelled) return
      if (vErr || !vaka) {
        if (isNewForKayit) setError('Kayıt bulunamadı')
        setLoading(false)
        setDraftReady(true)
        return
      }

      const { data: basvuru } = await supabase
        .from('basvuru_formlari')
        .select('tc_kimlik, adi, soyadi, telefon, cep, mahalle, oturdugu_ev, oturdugu_ev_diger, kira_tutari')
        .eq('vaka_id', vaka.id)
        .maybeSingle()

      if (cancelled) return

      const evMapped = mapBasvuruEvToTespit(basvuru?.oturdugu_ev, basvuru?.oturdugu_ev_diger)
      const isKira = evMapped.ev_mulkiyet === 'Kira'
      const kiraNum = isKira && basvuru?.kira_tutari ? Number(basvuru.kira_tutari) : null
      const telRaw = basvuru?.telefon || basvuru?.cep || vaka.telefon || ''

      const prefilled: TespitFormuInsert = {
        ...emptyTespitForm(),
        vaka_id: vaka.id,
        kayit_no: vaka.kayit_no || kayitNoKey || generateKayitNo(),
        adi_soyadi:
          [basvuru?.adi, basvuru?.soyadi].filter(Boolean).join(' ') ||
          vaka.adi_soyadi ||
          '',
        tc_kimlik: basvuru?.tc_kimlik || vaka.tc_kimlik || '',
        telefon: clampPhoneInput(telRaw),
        mahalle: basvuru?.mahalle || vaka.mahalle || '',
        ev_mulkiyet: evMapped.ev_mulkiyet || null,
        ev_mulkiyet_diger: evMapped.ev_mulkiyet_diger,
        kira_tutari: kiraNum,
        gider: {
          ...emptyGider(),
          kira: kiraNum || 0,
        },
      }

      setBaseline({ form: prefilled, yakinlikSecim: '', yakinlikDiger: '' })
      setPrefilledFromBasvuru(true)

      if (initialDraft?.form) {
        setForm((prev) => ({
          ...prefilled,
          ...prev,
          vaka_id: vaka.id,
          kayit_no: prefilled.kayit_no,
        }))
      } else {
        setForm(prefilled)
      }
      setLoading(false)
      setDraftReady(true)
    }

    void prefillFromVaka()
    return () => {
      cancelled = true
    }
    // initialDraft yalnızca mount için
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEdit, isNewForKayit, kayitNoKey, vakaIdParam])

  useEffect(() => {
    if (!isEdit || !kayitNoKey) return
    let cancelled = false

    async function load() {
      let data: TespitFormu | null = null
      let errMsg: string | null = null

      if (looksLikeUuid(kayitNoKey)) {
        const res = await supabase.from('tespit_formlari').select('*').eq('id', kayitNoKey).maybeSingle()
        data = (res.data as TespitFormu | null) ?? null
        errMsg = res.error?.message ?? null
      } else {
        const res = await supabase
          .from('tespit_formlari')
          .select('*')
          .in('kayit_no', kayitNoLookupValues(kayitNoKey))
          .limit(1)
          .maybeSingle()
        data = (res.data as TespitFormu | null) ?? null
        errMsg = res.error?.message ?? null
      }

      if (cancelled) return
      if (errMsg || !data) {
        setError(errMsg ?? 'Kayıt bulunamadı')
        setLoading(false)
        return
      }

      const mapped = rowToForm(data)
      setRecordId(data.id)
      setBaseline(mapped)

      const draft = loadFormDraft({ kind: 'edit', kayitKey: kayitNoKey })
      if (draft?.form) {
        setForm({ ...emptyTespitForm(), ...draft.form })
        setYakinlikSecim(draft.yakinlikSecim ?? '')
        setYakinlikDiger(draft.yakinlikDiger ?? '')
        setDraftRestored(true)
      } else {
        setForm(mapped.form)
        setYakinlikSecim(mapped.yakinlikSecim)
        setYakinlikDiger(mapped.yakinlikDiger)
      }

      setDraftReady(true)
      setLoading(false)
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [kayitNoKey])

  function patch<K extends keyof TespitFormuInsert>(key: K, value: TespitFormuInsert[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function patchGelir(key: keyof GelirDurumu, raw: string) {
    setForm((prev) => ({ ...prev, gelir: { ...prev.gelir, [key]: parseMoneyInput(raw) } }))
  }

  function patchGider(key: keyof GiderDurumu, raw: string) {
    setForm((prev) => ({ ...prev, gider: { ...prev.gider, [key]: parseMoneyInput(raw) } }))
  }

  function setKiraTutari(value: number | null) {
    setForm((prev) => ({
      ...prev,
      kira_tutari: value,
      gider: {
        ...prev.gider,
        kira: value ?? 0,
      },
    }))
  }

  function patchHasta(index: number, next: Partial<HastaKaydi>) {
    setForm((prev) => {
      const hastalar = [...(prev.hastalar ?? [])]
      hastalar[index] = { ...hastalar[index], ...next }
      if (next.engelli === false) hastalar[index].engel_yuzdesi = null
      return { ...prev, hastalar }
    })
  }

  function addHasta() {
    setForm((prev) => ({ ...prev, hastalar: [...(prev.hastalar ?? []), emptyHasta()] }))
  }

  function removeHasta(index: number) {
    setForm((prev) => ({
      ...prev,
      hastalar: (prev.hastalar ?? []).filter((_, i) => i !== index),
    }))
  }

  /** 5. bölümde 'Yok' dışında madde veya dolu 'Diğer' var mı? */
  const hasEksikEsyaSelection = useMemo(() => {
    const items = form.ev_esyalari ?? []
    if (items.includes('Yok')) return false
    const hasNormal = items.some((x) => x !== 'Yok' && x !== 'Diğer')
    const hasDigerText =
      items.includes('Diğer') && (form.ev_esyalari_diger ?? []).some((s) => s.trim().length > 0)
    return hasNormal || hasDigerText
  }, [form.ev_esyalari, form.ev_esyalari_diger])

  /** 5. bölümde eksik eşya seçiliyse 2. bölümde 'Ev eşyası' otomatik işaretlenir */
  useEffect(() => {
    if (!hasEksikEsyaSelection) return
    setForm((prev) => {
      if (prev.acil_ihtiyac.includes('Ev eşyası')) return prev
      return { ...prev, acil_ihtiyac: [...prev.acil_ihtiyac, 'Ev eşyası'] }
    })
  }, [hasEksikEsyaSelection])

  function handleAcilIhtiyacChange(next: string[]) {
    const enforced =
      hasEksikEsyaSelection && !next.includes('Ev eşyası') ? [...next, 'Ev eşyası'] : next
    setForm((prev) => {
      const hasGiyim = enforced.includes('Giyim')
      const nextBedenler = hasGiyim
        ? prev.giyim_bedenleri && prev.giyim_bedenleri.length > 0
          ? prev.giyim_bedenleri
          : [emptyGiyimBeden()]
        : []
      return {
        ...prev,
        acil_ihtiyac: enforced,
        giyim_bedenleri: nextBedenler,
      }
    })
  }

  function patchGiyimBeden(index: number, next: Partial<GiyimBedenKaydi>) {
    setForm((prev) => {
      const list = [...(prev.giyim_bedenleri ?? [])]
      list[index] = { ...(list[index] ?? emptyGiyimBeden()), ...next }
      return { ...prev, giyim_bedenleri: list }
    })
  }

  function addGiyimBeden() {
    setForm((prev) => ({
      ...prev,
      giyim_bedenleri: [...(prev.giyim_bedenleri ?? []), emptyGiyimBeden()],
    }))
  }

  function removeGiyimBeden(index: number) {
    setForm((prev) => {
      const list = (prev.giyim_bedenleri ?? []).filter((_, i) => i !== index)
      return {
        ...prev,
        giyim_bedenleri: list.length > 0 ? list : [emptyGiyimBeden()],
      }
    })
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    function failField(fieldId: string, msg: string) {
      setError(msg)
      notify(msg, 'error')
      scrollToField(fieldId)
    }

    const cleanList = (items: string[]) => items.map((s) => s.trim()).filter(Boolean)

    // --- Yukarıdan aşağı zorunlu alan kontrolleri ---
    if (!form.tc_kimlik?.trim()) {
      failField('tf-tc', 'TC Kimlik No zorunludur.')
      return
    }
    if (!form.adi_soyadi?.trim()) {
      failField('tf-adi', 'Adı Soyadı zorunludur.')
      return
    }
    if (!form.telefon?.trim()) {
      failField('tf-telefon', 'Telefon zorunludur.')
      return
    }
    if (!isValidMobilePhone(form.telefon)) {
      failField('tf-telefon', PHONE_FORMAT_HINT)
      return
    }
    if (!form.mahalle?.trim()) {
      failField('tf-mahalle', 'Mahalle zorunludur.')
      return
    }
    if (!form.gorusulen_kisi?.trim()) {
      failField('tf-gorusulen', 'Görüşülen şahıs zorunludur.')
      return
    }
    if (!yakinlikSecim) {
      failField('tf-yakinlik', 'Yakınlığı seçimi zorunludur.')
      return
    }
    if (yakinlikSecim === 'Diğer' && !yakinlikDiger.trim()) {
      failField('tf-yakinlik-diger', 'Yakınlık “Diğer” açıklaması zorunludur.')
      return
    }
    if (!form.adres_durumu?.trim()) {
      failField('tf-adres-durumu', 'Adres durumu seçimi zorunludur.')
      return
    }

    // 1. Mağduriyet
    if (form.magduriyet.length === 0) {
      failField('tf-magduriyet', '1. Mağduriyet alanında en az bir seçim yapın.')
      return
    }
    if (form.magduriyet.includes('Diğer') && !form.magduriyet_diger?.trim()) {
      failField('tf-magduriyet', '1. Mağduriyet “Diğer” açıklaması zorunludur.')
      return
    }

    // 2. Ailenin Acil İhtiyacı
    if (form.acil_ihtiyac.length === 0) {
      failField('tf-acil-ihtiyac', '2. Ailenin Acil İhtiyacı alanında en az bir seçim yapın.')
      return
    }
    if (
      form.acil_ihtiyac.includes('Diğer') &&
      cleanList(form.acil_ihtiyac_diger).length === 0
    ) {
      failField('tf-acil-ihtiyac', '2. Ailenin Acil İhtiyacı “Diğer” açıklaması zorunludur.')
      return
    }

    const giyimBedenleri: GiyimBedenKaydi[] = form.acil_ihtiyac.includes('Giyim')
      ? (form.giyim_bedenleri ?? []).map((g) => ({
          ayakkabi_no: (g.ayakkabi_no ?? '').trim(),
          beden: (g.beden ?? '').trim(),
        }))
      : []

    if (form.acil_ihtiyac.includes('Giyim')) {
      if (giyimBedenleri.length === 0) {
        failField('tf-giyim-bedenleri', 'Giyim seçildiğinde en az bir kişi için ayakkabı no ve beden girin.')
        return
      }
      for (let i = 0; i < giyimBedenleri.length; i++) {
        if (!giyimBedenleri[i].ayakkabi_no || !giyimBedenleri[i].beden) {
          failField(
            'tf-giyim-bedenleri',
            `Giyim — Kişi ${i + 1} için ayakkabı no ve beden no zorunludur.`,
          )
          return
        }
      }
    }

    // 3. Yardım Aldığı Kurum ve Yardımlar
    if (form.yardim_kurumlari.length === 0) {
      failField('tf-yardim-kurumlari', '3. Yardım aldığı kurumlar zorunludur (yoksa “Yok” seçin).')
      return
    }
    if (form.yardim_kurumlari.includes(STK_OPTION) && !form.yardim_stk_adi?.trim()) {
      failField('tf-yardim-kurumlari', 'Hangi STK / Dernek olduğunu yazın.')
      return
    }
    if (
      form.yardim_kurumlari.includes('Diğer') &&
      cleanList(form.yardim_kurumlari_diger).length === 0
    ) {
      failField('tf-yardim-kurumlari', 'Yardım kurumları “Diğer” açıklaması zorunludur.')
      return
    }
    if (form.yardim_turleri.length === 0) {
      failField('tf-yardim-turleri', '3. Aldığı yardım türleri zorunludur (yoksa “Yok” seçin).')
      return
    }
    if (
      form.yardim_turleri.includes('Diğer') &&
      cleanList(form.yardim_turleri_diger).length === 0
    ) {
      failField('tf-yardim-turleri', 'Yardım türleri “Diğer” açıklaması zorunludur.')
      return
    }

    // 4. Mal Varlığı
    if (form.mal_varligi.length === 0) {
      failField('tf-mal-varligi', '4. Mal Varlığı zorunludur (yoksa “Yok” seçin).')
      return
    }
    if (
      form.mal_varligi.includes('Diğer') &&
      cleanList(form.mal_varligi_diger).length === 0
    ) {
      failField('tf-mal-varligi', '4. Mal Varlığı “Diğer” açıklaması zorunludur.')
      return
    }

    // 5. Evdeki Eksik Eşyalar
    if (form.ev_esyalari.length === 0) {
      failField('tf-ev-esyalari', '5. Evdeki Eksik Eşyalar zorunludur (yoksa “Yok” seçin).')
      return
    }
    if (
      form.ev_esyalari.includes('Diğer') &&
      cleanList(form.ev_esyalari_diger).length === 0
    ) {
      failField('tf-ev-esyalari', '5. Evdeki Eksik Eşyalar “Diğer” açıklaması zorunludur.')
      return
    }

    // 6. Oturduğu Ev ve Fiziki Hali (Özellikler hariç zorunlu)
    if (!form.ev_mulkiyet?.trim()) {
      failField('tf-ev-mulkiyet', '6. Ev mülkiyeti seçimi zorunludur.')
      return
    }
    if (form.ev_mulkiyet === 'Kira' && (form.kira_tutari == null || Number.isNaN(form.kira_tutari))) {
      failField('tf-kira-tutari', 'Kira tutarı zorunludur.')
      return
    }
    if (form.ev_mulkiyet === 'Diğer' && !form.ev_mulkiyet_diger?.trim()) {
      failField('tf-ev-mulkiyet-diger', 'Mülkiyet “Diğer” açıklaması zorunludur.')
      return
    }
    if (!form.ev_tipi?.trim()) {
      failField('tf-ev-tipi', '6. Ev tipi seçimi zorunludur.')
      return
    }
    if (form.ev_tipi === 'Diğer' && !form.ev_tipi_diger?.trim()) {
      failField('tf-ev-tipi-diger', 'Ev tipi “Diğer” açıklaması zorunludur.')
      return
    }
    if (!form.oda_sayisi?.trim()) {
      failField('tf-oda-sayisi', '6. Oda sayısı zorunludur.')
      return
    }
    if (form.ev_durum.length === 0) {
      failField('tf-ev-durum', '6. Evin fiziki durumu zorunludur.')
      return
    }
    if (form.ev_durum.includes('Diğer') && !form.ev_durum_diger?.trim()) {
      failField('tf-ev-durum', 'Fiziki durum “Diğer” açıklaması zorunludur.')
      return
    }

    // 9. Sağlık — hasta girildiyse kendi alanları
    const hastalar = (form.hastalar ?? [])
      .map((h) => ({
        adi: h.adi.trim(),
        aciklama: h.aciklama.trim(),
        engelli: Boolean(h.engelli),
        engel_yuzdesi: h.engelli
          ? h.engel_yuzdesi == null
            ? null
            : Number(h.engel_yuzdesi)
          : null,
      }))
      .filter((h) => h.adi || h.aciklama || h.engelli)

    for (const h of hastalar) {
      if (!h.adi) {
        failField('tf-saglik', 'Her hasta için isim zorunludur.')
        return
      }
      if (!h.aciklama) {
        failField('tf-saglik', `“${h.adi}” için hastalık açıklaması zorunludur.`)
        return
      }
      if (h.engelli && (h.engel_yuzdesi == null || Number.isNaN(h.engel_yuzdesi))) {
        failField('tf-saglik', `“${h.adi}” için engel yüzdesi girin.`)
        return
      }
    }

    // Düşünceler ve Aciliyet
    if (!form.dusunceler?.trim()) {
      failField('tf-dusunceler', 'Düşünceler alanı zorunludur.')
      return
    }
    if (form.aciliyet == null || Number.isNaN(form.aciliyet)) {
      failField('tf-aciliyet', 'Yardım süresi (Aciliyet) zorunludur.')
      return
    }
    if (!form.vakif_gorevlisi?.trim()) {
      failField('tf-vakif-gorevlisi', 'Vakıf görevlisi zorunludur.')
      return
    }
    if (!form.tespit_tarihi?.trim()) {
      failField('tf-tespit-tarihi', 'Tespit tarihi zorunludur.')
      return
    }

    setSaving(true)

    let yakinlik: string | null = null
    if (yakinlikSecim === 'Diğer') {
      yakinlik = yakinlikDiger.trim() ? `Diğer: ${yakinlikDiger.trim()}` : 'Diğer'
    } else if (yakinlikSecim) {
      yakinlik = yakinlikSecim
    }

    const kiraTutari = form.ev_mulkiyet === 'Kira' ? form.kira_tutari : null
    const gider = {
      ...form.gider,
      kira: form.ev_mulkiyet === 'Kira' ? Number(kiraTutari) || 0 : Number(form.gider.kira) || 0,
    }

    const payload: TespitFormuInsert = {
      ...form,
      vaka_id: form.vaka_id || vakaIdParam || null,
      tc_kimlik: form.tc_kimlik.trim() || '',
      adi_soyadi: form.adi_soyadi.trim() || '',
      mahalle: form.mahalle?.trim() || null,
      telefon: form.telefon?.trim()
        ? normalizePhoneForStore(form.telefon)
        : null,
      kayit_no: formatKayitNo(form.kayit_no?.trim() || '') === '—'
        ? generateKayitNo()
        : formatKayitNo(form.kayit_no),
      gorusulen_yakinlik: yakinlik,
      oda_sayisi: form.oda_sayisi?.trim() || null,
      dusunceler: form.dusunceler.trim(),
      vakif_gorevlisi: form.vakif_gorevlisi?.trim() || null,
      gelir: { ...emptyGelir(), ...form.gelir },
      gider,
      magduriyet_diger: form.magduriyet.includes('Diğer')
        ? form.magduriyet_diger?.trim() || null
        : null,
      acil_ihtiyac_diger: form.acil_ihtiyac.includes('Diğer')
        ? cleanList(form.acil_ihtiyac_diger)
        : [],
      giyim_bedenleri: giyimBedenleri,
      yardim_stk_adi: form.yardim_kurumlari.includes(STK_OPTION)
        ? form.yardim_stk_adi?.trim() || null
        : null,
      yardim_kurumlari_diger: form.yardim_kurumlari.includes('Diğer')
        ? cleanList(form.yardim_kurumlari_diger)
        : [],
      yardim_turleri_diger: form.yardim_turleri.includes('Diğer')
        ? cleanList(form.yardim_turleri_diger)
        : [],
      mal_varligi_diger: form.mal_varligi.includes('Diğer')
        ? cleanList(form.mal_varligi_diger)
        : [],
      ev_esyalari_diger: form.ev_esyalari.includes('Diğer')
        ? cleanList(form.ev_esyalari_diger)
        : [],
      ev_mulkiyet_diger:
        form.ev_mulkiyet === 'Diğer' ? form.ev_mulkiyet_diger?.trim() || null : null,
      kira_ev_problemi: form.ev_mulkiyet === 'Kira' ? Boolean(form.kira_ev_problemi) : false,
      ev_tipi_diger: form.ev_tipi === 'Diğer' ? form.ev_tipi_diger?.trim() || null : null,
      ev_durum_diger: form.ev_durum.includes('Diğer')
        ? form.ev_durum_diger?.trim() || null
        : null,
      ev_ozellik_diger: form.ev_ozellik.includes('Diğer')
        ? cleanList(form.ev_ozellik_diger)
        : [],
      saglik_diger: form.saglik_durumlari.includes('Diğer')
        ? cleanList(form.saglik_diger)
        : [],
      hastalar,
      devamli_hasta_sayisi: form.devamli_hasta_sayisi,
      hasta_adi: null,
      saglik_aciklama: null,
      engel_yuzdesi: null,
      kronik_hasta_sayisi: null,
      kira_tutari: kiraTutari,
      created_by: form.created_by ?? user?.id ?? null,
      updated_at: new Date().toISOString(),
    }

    if (isEdit && recordId) {
      const { error: err } = await supabase
        .from('tespit_formlari')
        .update(payload)
        .eq('id', recordId)
      setSaving(false)
      if (err) {
        const explained = explainSupabaseError(err.message)
        setError(`${explained.title}: ${explained.detail}`)
        notify(explained.title, 'error')
        return
      }
      // Düzenlemede durum otomatik değişmez — sadece ilk kayıtta ziyaret_edildi
      if (payload.vaka_id) {
        try {
          const { persistVakaIhtiyacSkoru } = await import('../../shared/utils/persistIhtiyacSkoru')
          await persistVakaIhtiyacSkoru(payload.vaka_id)
        } catch {
          /* skor yazılamasa formu engelleme */
        }
      }
      clearFormDraft(draftScope)
      notify('Kayıt güncellendi', 'success')
      navigate(tespitPath(payload.kayit_no))
      return
    }

    // 1. form yoksa (acil tespit): otomatik vaka + 1. form oluştur (ortak alanları aktararak)
    if (!payload.vaka_id) {
      const { createPlaceholderVakaBasvuru } = await import('../../shared/utils/createPlaceholderVaka')
      const created = await createPlaceholderVakaBasvuru({
        kayitNo: payload.kayit_no || generateKayitNo(),
        adiSoyadi: payload.adi_soyadi || 'boş',
        tcKimlik: payload.tc_kimlik,
        mahalle: payload.mahalle,
        telefon: payload.telefon,
        evMulkiyet: payload.ev_mulkiyet,
        evMulkiyetDiger: payload.ev_mulkiyet_diger,
        kiraTutari: payload.kira_tutari,
      })
      if (created.error || !created.vakaId) {
        setSaving(false)
        setError(created.error || 'Otomatik 1. form oluşturulamadı')
        notify(created.error || 'Otomatik başvuru oluşturulamadı', 'error')
        return
      }
      payload.vaka_id = created.vakaId
      if (created.kayitNo) {
        payload.kayit_no = created.kayitNo
      }
    }

    const { data, error: err } = await supabase
      .from('tespit_formlari')
      .insert(payload)
      .select('kayit_no')
      .single()

    setSaving(false)
    if (err) {
      const explained = explainSupabaseError(err.message)
      setError(`${explained.title}: ${explained.detail}`)
      notify(explained.title, 'error')
      return
    }
    clearFormDraft(draftScope)

    if (payload.vaka_id) {
      await supabase
        .from('vakalar')
        .update({ durum: 'ziyaret_edildi' })
        .eq('id', payload.vaka_id)
        .neq('durum', 'ret')
      try {
        const { persistVakaIhtiyacSkoru } = await import('../../shared/utils/persistIhtiyacSkoru')
        await persistVakaIhtiyacSkoru(payload.vaka_id)
      } catch {
        /* skor yazılamasa formu engelleme */
      }
    }

    notify('Kayıt kaydedildi · durum: Ziyaret edildi', 'success')
    const savedKayit = (data as { kayit_no: string | null }).kayit_no ?? payload.kayit_no
    if (payload.vaka_id) {
      const { data: vakaRow } = await supabase
        .from('vakalar')
        .select('kayit_no')
        .eq('id', payload.vaka_id)
        .maybeSingle()
      const vakaKayit = (vakaRow as { kayit_no: string | null } | null)?.kayit_no
      if (vakaKayit) {
        navigate(kayitPath(vakaKayit))
        return
      }
    }
    navigate(tespitPath(savedKayit))
  }

  function leaveForm() {
    if (isEdit) {
      if (form.kayit_no || kayitNoKey) navigate(tespitPath(form.kayit_no || kayitNoKey))
      else navigate(-1)
      return
    }
    if (isNewForKayit && (form.kayit_no || kayitNoKey)) {
      navigate(kayitPath(form.kayit_no || kayitNoKey))
      return
    }
    if (vakaIdParam && form.kayit_no) {
      navigate(kayitPath(form.kayit_no))
      return
    }
    navigate('/panel')
  }

  function handleClearDraft() {
    clearFormDraft(draftScope)
    setForm({ ...baseline.form })
    setYakinlikSecim(baseline.yakinlikSecim)
    setYakinlikDiger(baseline.yakinlikDiger)
    setError(null)
    setDraftRestored(false)
    notify(
      isEdit ? 'Taslak temizlendi, kayıtlı değerlere dönüldü.' : 'Form temizlendi.',
      'info',
    )
  }

  const gelirToplam = sumRecord(form.gelir)
  const giderToplam = toplamGider(form.gider, form.kira_tutari)
  const net = netBakiye(form.gelir, form.gider, form.kira_tutari)

  if (loading) {
    return <p className="text-[var(--uk-muted)]">Form yükleniyor…</p>
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {isEdit ? (
          <div>
            <h2 className="font-brand text-2xl font-bold text-[var(--uk-ink)]">Formu Düzenle</h2>
            <div className="uk-ornament mt-3 w-24" />
          </div>
        ) : isNewForKayit ? (
          <Link
            to={kayitPath(form.kayit_no || kayitNoKey)}
            className="text-sm font-semibold text-[var(--uk-green)] hover:underline"
          >
            ← Kayıt sayfasına dön ({formatKayitNo(form.kayit_no || kayitNoKey)})
          </Link>
        ) : (
          <Link to="/panel" className="text-sm font-semibold text-[var(--uk-green)]">
            ← Kayıtlara dön
          </Link>
        )}
        {isEdit && (
          <Link
            to={tespitPath(form.kayit_no || kayitNoKey)}
            className="text-sm font-semibold text-[var(--uk-green)] underline"
          >
            Detaya dön
          </Link>
        )}
      </div>

      {error && (
        <p className="rounded-xl bg-[var(--uk-u1-bg)] px-4 py-3 text-sm text-[var(--uk-u1-text)]">{error}</p>
      )}

      {!isEdit && !isNewForKayit && !vakaIdParam && (
        <div className="rounded-xl border border-[color-mix(in_srgb,var(--uk-gold)_40%,transparent)] bg-[color-mix(in_srgb,var(--uk-gold)_12%,var(--uk-surface))] px-4 py-3 text-sm leading-relaxed text-[var(--uk-ink)]">
          <span className="font-semibold text-[var(--uk-gold-text)]">Acil tespit / yeni kayıt:</span>{' '}
          Kaydettiğinizde aynı kayıt no altında 1. form otomatik oluşur ve ortak bilgiler (T.C., Ad
          Soyad, Mahalle, Telefon, Ev durumu / Kira) 1. forma otomatik aktarılır. Sonra 1. formu
          düzenleyebilirsiniz.
        </div>
      )}

      {prefilledFromBasvuru && (
        <div className="rounded-2xl border border-[color-mix(in_srgb,var(--uk-gold)_40%,transparent)] bg-[color-mix(in_srgb,var(--uk-gold)_12%,var(--uk-surface))] px-4 py-3 text-sm leading-relaxed text-[var(--uk-ink)]">
          <strong className="text-[var(--uk-gold-text)]">1. formdan bilgiler aktarıldı:</strong>{' '}
          1. formdaki ortak bilgiler (T.C. Kimlik No, Adı Soyadı, Mahalle, Telefon No, Oturduğu Ev
          durumu ve kiraysa kira tutarı) ilgili alanlara otomatik yazıldı. İsterseniz
          değiştirebilirsiniz.
        </div>
      )}

      {draftRestored && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[color-mix(in_srgb,var(--uk-green)_28%,transparent)] bg-[color-mix(in_srgb,var(--uk-green)_10%,var(--uk-surface))] px-4 py-3 text-sm text-[var(--uk-ink)]">
          <span>
            <strong className="text-[var(--uk-green)]">Taslak geri yüklendi.</strong> Önceki
            yazdığınız bilgiler korunuyor.
          </span>
          <button
            type="button"
            onClick={handleClearDraft}
            className="uk-press rounded-lg border border-[color-mix(in_srgb,var(--uk-u1-text)_30%,transparent)] px-3 py-1.5 text-xs font-semibold text-[var(--uk-u1-text)] hover:bg-[var(--uk-u1-bg)]"
          >
            Formu temizle
          </button>
        </div>
      )}

      <Section title="Üst Bilgiler" required>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Kayıt No (otomatik)" required>
            <input
              className={inputClass}
              value={form.kayit_no ?? ''}
              readOnly
              onChange={(e) => patch('kayit_no', e.target.value)}
            />
          </Field>
          <Field id="tf-tc" label="TC Kimlik No" required>
            <input
              className={inputClass}
              inputMode="numeric"
              maxLength={11}
              value={form.tc_kimlik}
              onChange={(e) => patch('tc_kimlik', e.target.value.replace(/\D/g, ''))}
            />
          </Field>
          <Field id="tf-adi" label="Adı Soyadı" required>
            <input
              className={inputClass}
              value={form.adi_soyadi}
              onChange={(e) => patch('adi_soyadi', e.target.value)}
            />
          </Field>
          <Field id="tf-telefon" label="Telefon" required>
            <input
              className={inputClass}
              inputMode="numeric"
              value={form.telefon ?? ''}
              placeholder="5395555555"
              onChange={(e) => patch('telefon', clampPhoneInput(e.target.value))}
              maxLength={10}
            />
            <span className="mt-1 block text-xs text-[var(--uk-muted)]">{PHONE_FORMAT_HINT}</span>
            {phoneInputWarning(form.telefon ?? '') && (
              <span className="mt-1 block text-xs font-semibold text-[var(--uk-danger)]">
                {phoneInputWarning(form.telefon ?? '')}
              </span>
            )}
          </Field>
          <Field id="tf-mahalle" label="Mahalle" required>
            <input className={inputClass} value={form.mahalle ?? ''} onChange={(e) => patch('mahalle', e.target.value)} />
          </Field>
          <Field id="tf-gorusulen" label="Görüşülen şahıs" required>
            <input
              className={inputClass}
              value={form.gorusulen_kisi ?? ''}
              onChange={(e) => patch('gorusulen_kisi', e.target.value)}
            />
          </Field>
          <div className="space-y-2">
            <Field id="tf-yakinlik" label="Yakınlığı" required>
              <select
                className={inputClass}
                value={yakinlikSecim}
                onChange={(e) => {
                  setYakinlikSecim(e.target.value)
                  if (e.target.value !== 'Diğer') setYakinlikDiger('')
                }}
              >
                <option value="">Seçiniz</option>
                {YAKINLIK_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </Field>
            {yakinlikSecim === 'Diğer' && (
              <Field id="tf-yakinlik-diger" label="Yakınlık — diğer" required>
                <input
                  className={inputClass}
                  value={yakinlikDiger}
                  placeholder="Yakınlığı yazın"
                  onChange={(e) => setYakinlikDiger(e.target.value)}
                />
              </Field>
            )}
          </div>
          <Field id="tf-adres-durumu" label="Adres durumu" required>
            <select
              className={inputClass}
              value={form.adres_durumu ?? ''}
              onChange={(e) => patch('adres_durumu', e.target.value)}
            >
              <option value="">Seçiniz</option>
              {ADRES_DURUM_OPTIONS.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </Section>

      <Section id="tf-magduriyet" title="1. Mağduriyet" required>
        <CheckboxGroup
          label="Mağduriyet türleri"
          required
          options={MAGDURIYET_OPTIONS}
          values={form.magduriyet}
          onChange={(v) => patch('magduriyet', v)}
          otherText={form.magduriyet_diger ?? ''}
          onOtherTextChange={(v) => patch('magduriyet_diger', v)}
        />
      </Section>

      <Section id="tf-acil-ihtiyac" title="2. Ailenin Acil İhtiyacı" required>
        <CheckboxGroup
          label="Acil ihtiyaçlar"
          required
          options={ACIL_IHTIYAC_OPTIONS}
          values={form.acil_ihtiyac}
          onChange={handleAcilIhtiyacChange}
          lockedOptions={hasEksikEsyaSelection ? ['Ev eşyası'] : []}
          multiOther={form.acil_ihtiyac_diger.length ? form.acil_ihtiyac_diger : ['']}
          onMultiOtherChange={(v) => patch('acil_ihtiyac_diger', v)}
          renderAfterOption={{
            Giyim: (
              <div
                id="tf-giyim-bedenleri"
                className="space-y-3 rounded-2xl border border-[var(--uk-green)]/30 bg-[color-mix(in_srgb,var(--uk-green)_8%,var(--uk-surface))] p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-[var(--uk-green)]">
                    Giyim — Ayakkabı &amp; Beden Bilgileri <span className="text-[var(--uk-danger)]">*</span>
                  </p>
                  <button
                    type="button"
                    onClick={addGiyimBeden}
                    className="rounded-xl border border-[var(--uk-green)] bg-[var(--uk-surface)] px-3 py-1.5 text-xs font-bold text-[var(--uk-green)] transition hover:bg-[var(--uk-green)] hover:text-white"
                  >
                    + Kişi ekle
                  </button>
                </div>
                <div className="space-y-2.5">
                  {(form.giyim_bedenleri?.length ? form.giyim_bedenleri : [emptyGiyimBeden()]).map(
                    (row, idx, arr) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-[var(--uk-input-border)] bg-[var(--uk-surface)] p-3"
                      >
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[var(--uk-green)]">
                            Kişi {idx + 1}
                          </span>
                          {arr.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeGiyimBeden(idx)}
                              className="text-xs font-semibold text-[var(--uk-danger)] hover:underline"
                            >
                              Kaldır
                            </button>
                          )}
                        </div>
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          <Field label="Ayakkabı no" required>
                            <input
                              className={inputClass}
                              value={row.ayakkabi_no}
                              placeholder="örn. 41"
                              onChange={(e) =>
                                patchGiyimBeden(idx, { ayakkabi_no: e.target.value })
                              }
                            />
                          </Field>
                          <Field label="Beden no" required>
                            <input
                              className={inputClass}
                              value={row.beden}
                              placeholder="örn. M / L / 38"
                              onChange={(e) => patchGiyimBeden(idx, { beden: e.target.value })}
                            />
                          </Field>
                        </div>
                      </div>
                    ),
                  )}
                </div>
              </div>
            ),
          }}
        />
      </Section>

      <Section title="3. Yardım Aldığı Kurum ve Yardımlar" required>
        <CheckboxGroup
          id="tf-yardim-kurumlari"
          label="Kurumlar"
          required
          options={YARDIM_KURUM_OPTIONS}
          values={form.yardim_kurumlari}
          onChange={(v) => patch('yardim_kurumlari', v)}
          exclusiveYok
          multiOther={form.yardim_kurumlari_diger.length ? form.yardim_kurumlari_diger : ['']}
          onMultiOtherChange={(v) => patch('yardim_kurumlari_diger', v)}
          extraFields={[
            {
              when: STK_OPTION,
              label: 'Hangi STK / Dernek?',
              value: form.yardim_stk_adi ?? '',
              onChange: (v) => patch('yardim_stk_adi', v),
              placeholder: 'Dernek / STK adını yazın',
            },
          ]}
        />
        <CheckboxGroup
          id="tf-yardim-turleri"
          label="Aldığı yardım türleri"
          required
          options={YARDIM_TURU_OPTIONS}
          values={form.yardim_turleri}
          onChange={(v) => patch('yardim_turleri', v)}
          exclusiveYok
          multiOther={form.yardim_turleri_diger.length ? form.yardim_turleri_diger : ['']}
          onMultiOtherChange={(v) => patch('yardim_turleri_diger', v)}
        />
      </Section>

      <Section id="tf-mal-varligi" title="4. Mal Varlığı" required>
        <CheckboxGroup
          label="Mal varlığı"
          required
          options={MAL_VARLIGI_OPTIONS}
          values={form.mal_varligi}
          onChange={(v) => patch('mal_varligi', v)}
          exclusiveYok
          multiOther={form.mal_varligi_diger.length ? form.mal_varligi_diger : ['']}
          onMultiOtherChange={(v) => patch('mal_varligi_diger', v)}
        />
      </Section>

      <Section id="tf-ev-esyalari" title="5. Evdeki Eksik Eşyalar" required>
        <CheckboxGroup
          label="Eksik eşyalar"
          required
          options={EV_ESYALARI_OPTIONS}
          values={form.ev_esyalari}
          onChange={(v) => patch('ev_esyalari', v)}
          exclusiveYok
          multiOther={
            form.ev_esyalari_diger.length ? form.ev_esyalari_diger : ['']
          }
          onMultiOtherChange={(v) => patch('ev_esyalari_diger', v)}
        />
      </Section>

      <Section title="6. Oturduğu Ev ve Fiziki Hali" required>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Field id="tf-ev-mulkiyet" label="Mülkiyet" required>
              <select
                className={inputClass}
                value={form.ev_mulkiyet ?? ''}
                onChange={(e) => {
                  const value = e.target.value || null
                  setForm((prev) => ({
                    ...prev,
                    ev_mulkiyet: value,
                    kira_tutari: value === 'Kira' ? prev.kira_tutari : null,
                    kira_ev_problemi: value === 'Kira' ? prev.kira_ev_problemi : false,
                    gider: {
                      ...prev.gider,
                      kira: value === 'Kira' ? prev.gider.kira : 0,
                    },
                    ev_mulkiyet_diger: value === 'Diğer' ? prev.ev_mulkiyet_diger : '',
                  }))
                }}
              >
                <option value="">Seçiniz</option>
                {EV_MULKIYET_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </Field>
            {form.ev_mulkiyet === 'Kira' && (
              <>
                <Field id="tf-kira-tutari" label="Kira tutarı (TL)" required>
                  <input
                    inputMode="decimal"
                    className={inputClass}
                    placeholder="örn. 1.000 veya 1000"
                    value={form.kira_tutari ?? ''}
                    onChange={(e) =>
                      setKiraTutari(
                        e.target.value === '' ? null : parseMoneyInput(e.target.value),
                      )
                    }
                  />
                  <p className="text-xs text-[var(--uk-muted)]">
                    Bu tutar giderdeki kira alanına otomatik yazılır.
                  </p>
                </Field>
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--uk-input-border)] bg-[color-mix(in_srgb,var(--uk-gold)_8%,var(--uk-surface))] px-3 py-2.5 text-sm font-medium text-[var(--uk-ink)]">
                  <input
                    type="checkbox"
                    className="mt-0.5 size-4 shrink-0 accent-[var(--uk-green)]"
                    checked={Boolean(form.kira_ev_problemi)}
                    onChange={(e) => patch('kira_ev_problemi', e.target.checked)}
                  />
                  <span>Kira fiyatı ve ev ile ilgili probleminiz var mı?</span>
                </label>
              </>
            )}
            {form.ev_mulkiyet === 'Diğer' && (
              <Field id="tf-ev-mulkiyet-diger" label="Mülkiyet — diğer açıklama" required>
                <input
                  className={inputClass}
                  value={form.ev_mulkiyet_diger ?? ''}
                  placeholder="Diğer nedir?"
                  onChange={(e) => patch('ev_mulkiyet_diger', e.target.value)}
                />
              </Field>
            )}
          </div>

          <div className="space-y-2">
            <Field id="tf-ev-tipi" label="Ev tipi" required>
              <select
                className={inputClass}
                value={form.ev_tipi ?? ''}
                onChange={(e) => {
                  const value = e.target.value || null
                  patch('ev_tipi', value)
                  if (value !== 'Diğer') patch('ev_tipi_diger', '')
                }}
              >
                <option value="">Seçiniz</option>
                {EV_TIP_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </Field>
            {form.ev_tipi === 'Diğer' && (
              <Field id="tf-ev-tipi-diger" label="Ev tipi — diğer açıklama" required>
                <input
                  className={inputClass}
                  value={form.ev_tipi_diger ?? ''}
                  placeholder="Diğer nedir?"
                  onChange={(e) => patch('ev_tipi_diger', e.target.value)}
                />
              </Field>
            )}
          </div>

          <Field id="tf-oda-sayisi" label="Oda sayısı" required>
            <input
              type="text"
              className={inputClass}
              placeholder=""
              value={form.oda_sayisi ?? ''}
              onChange={(e) => patch('oda_sayisi', e.target.value)}
            />
          </Field>
        </div>
        <CheckboxGroup
          id="tf-ev-durum"
          label="Fiziki durum"
          required
          options={EV_DURUM_OPTIONS}
          values={form.ev_durum}
          onChange={(v) => patch('ev_durum', v)}
          otherText={form.ev_durum_diger ?? ''}
          onOtherTextChange={(v) => patch('ev_durum_diger', v)}
        />
        <CheckboxGroup
          label="Özellikler (isteğe bağlı)"
          options={EV_OZELLIK_OPTIONS}
          values={form.ev_ozellik}
          onChange={(v) => patch('ev_ozellik', v)}
          multiOther={form.ev_ozellik_diger.length ? form.ev_ozellik_diger : ['']}
          onMultiOtherChange={(v) => patch('ev_ozellik_diger', v)}
        />
      </Section>

      <Section title="7. Gelir Durumu (aylık TL)">
        <div className="grid gap-3 sm:grid-cols-2">
          {GELIR_ALANLARI.map((alan) => (
            <Field key={alan.key} label={alan.label}>
              <input
                inputMode="decimal"
                className={inputClass}
                placeholder="0"
                value={form.gelir[alan.key] || ''}
                onChange={(e) => patchGelir(alan.key, e.target.value)}
              />
            </Field>
          ))}
        </div>
        <p className="text-sm font-medium text-[var(--uk-green-dark)]">
          Toplam gelir: {formatTl(gelirToplam)}
        </p>
      </Section>

      <Section title="8. Gider Durumu (aylık TL)">
        <div className="grid gap-3 sm:grid-cols-2">
          {GIDER_ALANLARI.map((alan) => {
            const isKira = alan.key === 'kira'
            const kiraFromEv = form.ev_mulkiyet === 'Kira'
            const value = isKira
              ? kiraFromEv
                ? form.kira_tutari || ''
                : ''
              : form.gider[alan.key] || ''
            return (
              <Field key={alan.key} label={alan.label}>
                <input
                  inputMode="decimal"
                  className={`${inputClass}${isKira ? ' cursor-not-allowed opacity-80' : ''}`}
                  placeholder={isKira ? (kiraFromEv ? '0' : 'Ev bölümünden kira seçin') : '0'}
                  value={value}
                  readOnly={isKira}
                  tabIndex={isKira ? -1 : undefined}
                  onChange={(e) => {
                    if (isKira) return
                    patchGider(alan.key, e.target.value)
                  }}
                />
                {isKira && (
                  <p className="text-xs text-[var(--uk-muted)]">
                    {kiraFromEv
                      ? 'Ev kira tutarıyla aynı (otomatik)'
                      : 'Yalnızca “Kira” seçilip tutar girilince dolar — elle yazılamaz'}
                  </p>
                )}
              </Field>
            )
          })}
        </div>
        <p className="text-sm font-medium text-[var(--uk-green-dark)]">
          Toplam gider (kira dahil): {formatTl(giderToplam)} · Net: {formatTl(net)}
        </p>
      </Section>

      <Section id="tf-saglik" title="9. Sağlık Durumu">
        <CheckboxGroup
          label="Hastalık durumu"
          options={SAGLIK_DURUM_OPTIONS}
          values={form.saglik_durumlari}
          onChange={(v) => patch('saglik_durumlari', v)}
          multiOther={form.saglik_diger.length ? form.saglik_diger : ['']}
          onMultiOtherChange={(v) => patch('saglik_diger', v)}
        />

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium">Hastalar</p>
            <button
              type="button"
              onClick={addHasta}
              className="rounded-xl border border-[var(--uk-green)] px-3 py-1.5 text-xs font-bold text-[var(--uk-green)]"
            >
              + Hasta ekle
            </button>
          </div>

          {(form.hastalar ?? []).length === 0 && (
            <p className="rounded-xl border border-dashed border-[var(--uk-input-border)] px-3 py-4 text-sm text-[var(--uk-muted)]">
              Henüz hasta eklenmedi. Gerekirse “Hasta ekle” ile ekleyin.
            </p>
          )}

          {(form.hastalar ?? []).map((hasta, index) => (
            <div
              key={index}
              className="space-y-3 rounded-2xl border border-[var(--uk-input-border)] bg-[color-mix(in_srgb,var(--uk-green)_4%,var(--uk-surface))] p-3 sm:p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[var(--uk-green)]">Hasta {index + 1}</p>
                <button
                  type="button"
                  onClick={() => removeHasta(index)}
                  className="text-xs font-semibold text-[var(--uk-danger)]"
                >
                  Kaldır
                </button>
              </div>
              <Field label="Hasta adı">
                <input
                  className={inputClass}
                  value={hasta.adi}
                  onChange={(e) => patchHasta(index, { adi: e.target.value })}
                  placeholder="Ad soyad"
                />
              </Field>
              <Field label="Hastalık açıklaması (zorunlu)">
                <textarea
                  rows={2}
                  className={inputClass}
                  value={hasta.aciklama}
                  onChange={(e) => patchHasta(index, { aciklama: e.target.value })}
                  placeholder="Hastalık / durum açıklaması"
                />
              </Field>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-[var(--uk-green)]"
                  checked={hasta.engelli}
                  onChange={(e) => patchHasta(index, { engelli: e.target.checked })}
                />
                Engel durumu var mı?
              </label>
              {hasta.engelli && (
                <Field label="Engel yüzdesi (%)">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    className={inputClass}
                    value={hasta.engel_yuzdesi ?? ''}
                    onChange={(e) =>
                      patchHasta(index, {
                        engel_yuzdesi:
                          e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                  />
                </Field>
              )}
            </div>
          ))}
        </div>

        <Field label="Hanedeki devamlı hasta sayısı">
          <input
            type="number"
            min={0}
            className={inputClass}
            value={form.devamli_hasta_sayisi ?? ''}
            onChange={(e) =>
              patch(
                'devamli_hasta_sayisi',
                e.target.value === '' ? null : Number(e.target.value),
              )
            }
          />
        </Field>

        <div className="flex flex-col gap-2 sm:flex-row sm:gap-6">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-[var(--uk-green)]"
              checked={form.tibbi_cihaz_gerekli}
              onChange={(e) => patch('tibbi_cihaz_gerekli', e.target.checked)}
            />
            Tıbbi cihaz gerekli mi?
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-[var(--uk-green)]"
              checked={form.tibbi_mudahale_gerekli}
              onChange={(e) => patch('tibbi_mudahale_gerekli', e.target.checked)}
            />
            Tıbbi müdahale gerekli mi?
          </label>
        </div>
      </Section>

      <Section title="Düşünceler ve Aciliyet" required>
        <Field id="tf-dusunceler" label="Düşünceler / gözlemler" required>
          <textarea
            rows={5}
            className={inputClass}
            value={form.dusunceler ?? ''}
            onChange={(e) => patch('dusunceler', e.target.value)}
            placeholder="Gözlemlerinizi yazın — bu alan zorunludur"
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id="tf-aciliyet" label="Yardım süresi (Aciliyet)" required>
            <select
              className={inputClass}
              value={form.aciliyet}
              onChange={(e) => patch('aciliyet', Number(e.target.value))}
            >
              {ACILIYET_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </Field>
          <Field id="tf-vakif-gorevlisi" label="Vakıf görevlisi" required>
            <input
              className={inputClass}
              value={form.vakif_gorevlisi ?? ''}
              onChange={(e) => patch('vakif_gorevlisi', e.target.value)}
              placeholder="Görevi yapan kişinin adı"
            />
          </Field>
          <Field id="tf-tespit-tarihi" label="Tespit tarihi" required>
            <input
              type="date"
              className={inputClass}
              value={form.tespit_tarihi ?? ''}
              onChange={(e) => patch('tespit_tarihi', e.target.value)}
            />
          </Field>
        </div>
      </Section>

      <div className="flex flex-col-reverse gap-3 border-t border-[color-mix(in_srgb,var(--uk-green)_12%,transparent)] pt-5 sm:flex-row sm:items-center sm:justify-end">
        <button
          type="button"
          onClick={leaveForm}
          className="uk-btn-ghost w-full px-4 py-3.5 text-sm sm:w-auto sm:min-w-36"
        >
          İptal
        </button>
        <button
          type="submit"
          disabled={saving}
          className="uk-btn-primary w-full sm:w-auto sm:min-w-44"
        >
          {saving ? 'Kaydediliyor…' : isEdit ? 'Güncelle' : 'Kaydet'}
        </button>
      </div>
    </form>
  )
}

/*
 * وَمَا تُنفِقُوا مِنْ خَيْرٍ فَلِأَنفُسِكُمْ
 * "Hayır olarak ne infak ederseniz kendi hayrınızadır." (Bakara 2/272)
 */
