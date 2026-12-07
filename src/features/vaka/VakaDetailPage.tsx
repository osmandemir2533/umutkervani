import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { isSupabaseConfigured, supabase } from '../../lib/supabase'
import { UrgencyBadge } from '../../shared/components/UrgencyBadge'
import { useToast } from '../../shared/toast/ToastContext'
import { asStringArray } from '../../shared/utils/array'
import { formatKayitNo, kayitNoLookupValues } from '../../shared/utils/kayitNo'
import {
  basvuruPath,
  decodeKayitParam,
  tespitPath,
  tespitYeniForKayitPath,
} from '../../shared/utils/kayitPath'
import { ihtiyacSeviyeLabel } from '../../shared/utils/ihtiyacSkoru'
import { formatTl, netBakiye } from '../../shared/utils/money'
import { explainSupabaseError } from '../../shared/utils/supabaseError'
import type { BasvuruFormu, TespitFormu, Vaka } from '../../types/database'
import { VAKA_DURUM_OPTIONS } from '../basvuru/constants'
import { emptyGelir, emptyGider } from '../tespit/formDefaults'
import { DURUM_CHIP } from './durumStyles'

function Row({ label, value }: { label: string; value: ReactNode }) {
  const empty =
    value === null ||
    value === undefined ||
    value === '' ||
    (typeof value === 'string' && !value.trim())
  return (
    <div className="grid grid-cols-[7.5rem_1fr] gap-2 border-b border-[var(--uk-input-border)] py-2 text-sm last:border-0 sm:grid-cols-[10rem_1fr]">
      <dt className="font-medium text-[var(--uk-muted)]">{label}</dt>
      <dd className="min-w-0 break-words text-[var(--uk-ink)]">{empty ? '—' : value}</dd>
    </div>
  )
}

function Chips({ items }: { items: string[] }) {
  if (!items.length) return <span className="text-[var(--uk-muted)]">—</span>
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <span
          key={item}
          className="rounded-full bg-[color-mix(in_srgb,var(--uk-green)_14%,transparent)] px-2.5 py-1 text-xs text-[var(--uk-green)]"
        >
          {item}
        </span>
      ))}
    </div>
  )
}

export default function VakaDetailPage() {
  const { kayitNo: kayitNoParam } = useParams()
  const kayitNoKey = decodeKayitParam(kayitNoParam)
  const navigate = useNavigate()
  const { notify } = useToast()

  const [vaka, setVaka] = useState<Vaka | null>(null)
  const [basvuru, setBasvuru] = useState<BasvuruFormu | null>(null)
  const [tespit, setTespit] = useState<TespitFormu | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)

      if (!isSupabaseConfigured) {
        setError('Supabase ayarları eksik.')
        setLoading(false)
        return
      }
      if (!kayitNoKey) {
        setError('Kayıt numarası bulunamadı.')
        setLoading(false)
        return
      }

      const lookups = kayitNoLookupValues(kayitNoKey)
      const { data: vakaRow, error: vErr } = await supabase
        .from('vakalar')
        .select('*')
        .in('kayit_no', lookups)
        .maybeSingle()

      if (cancelled) return
      if (vErr || !vakaRow) {
        setError(vErr ? explainSupabaseError(vErr.message).detail : 'Kayıt bulunamadı.')
        setVaka(null)
        setLoading(false)
        return
      }

      const v = vakaRow as Vaka
      setVaka(v)

      const [{ data: b }, { data: t }] = await Promise.all([
        supabase.from('basvuru_formlari').select('*').eq('vaka_id', v.id).maybeSingle(),
        supabase
          .from('tespit_formlari')
          .select('*')
          .eq('vaka_id', v.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ])

      if (cancelled) return
      setBasvuru((b as BasvuruFormu) ?? null)
      setTespit((t as TespitFormu) ?? null)
      setLoading(false)
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [kayitNoKey])

  async function handleDeleteKayit() {
    if (!vaka) return
    const ok = window.confirm(
      `“${vaka.adi_soyadi || formatKayitNo(vaka.kayit_no)}” kaydı ve buna bağlı 1. / 2. formlar kalıcı olarak silinecek.\n\nTelefon numarası tekrar başvuruyu engellemek için sistemde tutulur.\n\nEmin misiniz?`,
    )
    if (!ok) return

    setDeleting(true)
    const { error: err } = await supabase.from('vakalar').delete().eq('id', vaka.id)
    setDeleting(false)
    if (err) {
      notify(explainSupabaseError(err.message).title, 'error')
      return
    }
    notify('Kayıt ve bağlı formlar silindi', 'success')
    navigate('/panel')
  }

  if (loading) {
    return <p className="py-10 text-center text-sm text-[var(--uk-muted)]">Kayıt yükleniyor…</p>
  }

  if (error || !vaka) {
    return (
      <div className="uk-card space-y-4 p-6 text-center">
        <p className="font-semibold text-[var(--uk-danger)]">{error ?? 'Kayıt bulunamadı'}</p>
        <button type="button" className="uk-btn-primary" onClick={() => navigate('/panel')}>
          Listeye dön
        </button>
      </div>
    )
  }

  const tespitKayit = tespit?.kayit_no || vaka.kayit_no
  const durumTitle = VAKA_DURUM_OPTIONS.find((o) => o.value === vaka.durum)?.title ?? vaka.durum

  const bakmaklaCount = (basvuru?.bakmakla_yukumlu ?? []).filter((r) => r.adi_soyadi?.trim()).length
  const oturduguEv =
    basvuru?.oturdugu_ev === 'Diğer'
      ? basvuru.oturdugu_ev_diger || 'Diğer'
      : basvuru?.oturdugu_ev

  const gelir = tespit ? { ...emptyGelir(), ...(tespit.gelir ?? {}) } : null
  const gider = tespit ? { ...emptyGider(), ...(tespit.gider ?? {}) } : null
  const net =
    tespit && gelir && gider ? netBakiye(gelir, gider, tespit.kira_tutari) : null
  const acilNeeds = tespit
    ? [...(tespit.acil_ihtiyac ?? []), ...asStringArray(tespit.acil_ihtiyac_diger)]
    : []
  const magduriyetOz = tespit
    ? [
        ...(tespit.magduriyet ?? []),
        ...(tespit.magduriyet_diger?.trim() ? [`Diğer: ${tespit.magduriyet_diger.trim()}`] : []),
      ]
    : []
  const eksikEsya = tespit
    ? [...(tespit.ev_esyalari ?? []), ...asStringArray(tespit.ev_esyalari_diger)]
    : []

  return (
    <div className="space-y-5">
      <div className="uk-fade-up flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link to="/panel" className="text-sm font-semibold text-[var(--uk-green)] hover:underline">
            ← Liste
          </Link>
          <h2 className="font-brand mt-2 text-2xl font-bold text-[var(--uk-ink)] sm:text-3xl">
            {vaka.adi_soyadi}
          </h2>
          <p className="mt-1 text-sm text-[var(--uk-muted)]">
            Kayıt no: {formatKayitNo(vaka.kayit_no)}
            {vaka.telefon ? ` · ${vaka.telefon}` : ''}
            {vaka.mahalle ? ` · ${vaka.mahalle}` : ''}
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <span
              className={[
                'rounded-xl border px-2.5 py-1 text-[11px] font-bold',
                DURUM_CHIP[vaka.durum],
              ].join(' ')}
            >
              {durumTitle}
            </span>
            {tespit ? (
              <UrgencyBadge value={tespit.aciliyet} short={false} />
            ) : (
              <span className="rounded-xl border border-[var(--uk-input-border)] bg-[var(--uk-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--uk-muted)]">
                2. form yok · aciliyet yok
              </span>
            )}
          </div>
          <div className="uk-ornament mt-3 w-28" />
        </div>
        <button
          type="button"
          disabled={deleting}
          onClick={() => void handleDeleteKayit()}
          className="uk-btn-danger shrink-0"
        >
          {deleting ? 'Siliniyor…' : 'Kaydı sil'}
        </button>
      </div>

      <section className="uk-card space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(15,74,56,0.1)] pb-2">
          <h3 className="font-brand text-lg font-semibold text-[var(--uk-green)]">
            1. form — Muhtaç Başvuru
          </h3>
          <span className="text-xs font-semibold text-[var(--uk-muted)]">
            {basvuru ? 'Dolduruldu' : 'Yok'}
          </span>
        </div>

        {!basvuru ? (
          <p className="text-sm text-[var(--uk-muted)]">Bu kayda bağlı başvuru formu bulunamadı.</p>
        ) : (
          <div className="space-y-3">
            <dl>
              <Row label="Ad soyad" value={`${basvuru.adi} ${basvuru.soyadi}`.trim()} />
              <Row label="Telefon" value={basvuru.telefon || basvuru.cep} />
              <Row label="TC" value={basvuru.tc_kimlik} />
              <Row
                label="Sosyal güvence"
                value={
                  (basvuru.sosyal_guvence ?? []).length
                    ? basvuru.sosyal_guvence.join(', ')
                    : null
                }
              />
              <Row
                label="Oturduğu ev"
                value={
                  oturduguEv
                    ? basvuru.oturdugu_ev === 'Kira' && basvuru.kira_tutari != null
                      ? `${oturduguEv} · ${basvuru.kira_tutari.toLocaleString('tr-TR')} ₺`
                      : oturduguEv
                    : null
                }
              />
              <Row label="Çalışan fert" value={basvuru.calisan_fert_sayisi} />
              <Row
                label="Bakmakla yükümlü"
                value={bakmaklaCount > 0 ? `${bakmaklaCount} kişi` : 'Yok'}
              />
            </dl>
            <div
              className="rounded-[1.1rem] border-2 border-[color-mix(in_srgb,var(--uk-gold)_55%,transparent)] p-3.5 sm:p-4"
              style={{
                background:
                  'linear-gradient(145deg, color-mix(in srgb, var(--uk-gold) 16%, var(--uk-surface)), var(--uk-surface))',
              }}
            >
              <p className="font-brand text-sm font-semibold text-[var(--uk-gold-text)]">Dilekçe</p>
              <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[var(--uk-ink)]">
                {basvuru.dilekce?.trim() || '—'}
              </p>
            </div>
            <p className="text-xs text-[var(--uk-muted)]">
              Durum değiştirmek ve tüm alanları görmek için 1. form detayına gidin.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link to={basvuruPath(vaka.kayit_no)} className="uk-btn-primary inline-flex">
                1. form detayı
              </Link>
              <Link
                to={basvuruPath(vaka.kayit_no, true)}
                className="rounded-xl border border-[var(--uk-input-border)] bg-[var(--uk-surface)] px-4 py-2.5 text-sm font-bold text-[var(--uk-ink)]"
              >
                Düzenle
              </Link>
            </div>
          </div>
        )}
      </section>

      <section className="uk-card space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(15,74,56,0.1)] pb-2">
          <h3 className="font-brand text-lg font-semibold text-[var(--uk-green)]">
            2. form — Ev ziyareti
          </h3>
          <span className="text-xs font-semibold text-[var(--uk-muted)]">
            {tespit ? 'Dolduruldu' : 'Bekliyor'}
          </span>
        </div>

        {tespit ? (
          <div className="space-y-3">
            <div
              className="rounded-[1.1rem] border-2 border-[color-mix(in_srgb,var(--uk-gold)_55%,transparent)] p-3.5 sm:p-4"
              style={{
                background:
                  'linear-gradient(145deg, color-mix(in srgb, var(--uk-gold) 16%, var(--uk-surface)), var(--uk-surface))',
              }}
            >
              <p className="font-brand text-sm font-semibold text-[var(--uk-gold-text)]">
                Düşünceler
              </p>
              <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[var(--uk-ink)]">
                {tespit.dusunceler?.trim() || '—'}
              </p>
            </div>
            {typeof vaka.ihtiyac_skoru === 'number' ? (
              <div className="rounded-[1.1rem] border-2 border-[color-mix(in_srgb,var(--uk-green)_45%,transparent)] bg-[color-mix(in_srgb,var(--uk-green)_10%,var(--uk-surface))] p-3.5 sm:p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--uk-green)]">
                  Aile Mağduriyet / Acil İhtiyaç Puanı
                </p>
                <p className="mt-1 font-brand text-3xl font-extrabold text-[var(--uk-green)]">
                  {vaka.ihtiyac_skoru}
                  <span className="ml-1 text-base font-bold text-[var(--uk-muted)]">/ 100</span>
                </p>
                <p className="mt-1 text-sm font-semibold text-[var(--uk-ink)]">
                  {ihtiyacSeviyeLabel(vaka.ihtiyac_skoru)}
                </p>
                <p className="mt-1 text-xs text-[var(--uk-muted)]">
                  1. form: {vaka.basvuru_ihtiyac_skoru ?? '—'} / 35 · 2. form:{' '}
                  {typeof vaka.basvuru_ihtiyac_skoru === 'number'
                    ? Math.max(0, vaka.ihtiyac_skoru - vaka.basvuru_ihtiyac_skoru)
                    : '—'}{' '}
                  / 65 · Bant: 70+ kritik · 55+ yüksek · 40+ öncelikli · 25+ orta
                </p>
              </div>
            ) : (
              <p className="text-xs text-[var(--uk-muted)]">
                İhtiyaç puanı henüz hesaplanmadı. 1. veya 2. formu kaydedince otomatik oluşur.
              </p>
            )}
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--uk-muted)]">Özet</p>
            <dl>
              <Row label="Kayıt no" value={formatKayitNo(tespit.kayit_no)} />
              <Row label="Ad soyad" value={tespit.adi_soyadi} />
              <Row label="Mahalle" value={tespit.mahalle} />
              <Row label="Telefon" value={tespit.telefon} />
              <Row label="Vakıf görevlisi" value={tespit.vakif_gorevlisi} />
              <Row label="Tespit tarihi" value={tespit.tespit_tarihi} />
              <Row label="Net bakiye" value={net != null ? formatTl(net) : null} />
              <Row
                label="Acil ihtiyaç"
                value={acilNeeds.length ? <Chips items={acilNeeds} /> : 'Belirtilmedi'}
              />
              <Row
                label="Mağduriyet"
                value={magduriyetOz.length ? <Chips items={magduriyetOz} /> : 'Belirtilmedi'}
              />
              <Row
                label="Evdeki eksik eşyalar"
                value={eksikEsya.length ? <Chips items={eksikEsya} /> : 'Belirtilmedi'}
              />
            </dl>
            <div className="flex flex-wrap gap-2">
              <Link to={tespitPath(tespitKayit)} className="uk-btn-primary">
                2. form detayı
              </Link>
              <Link
                to={tespitPath(tespitKayit, true)}
                className="rounded-xl border border-[var(--uk-input-border)] bg-[var(--uk-surface)] px-4 py-2.5 text-sm font-bold text-[var(--uk-ink)]"
              >
                Düzenle
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-[var(--uk-muted)]">
              Ev ziyareti henüz yapılmadı. 2. formu kaydedince durum otomatik “Ziyaret edildi”
              olur.
            </p>
            <Link
              to={tespitYeniForKayitPath(vaka.kayit_no)}
              className="uk-btn-primary inline-flex"
            >
              + 2. formu doldur
            </Link>
          </div>
        )}
      </section>
    </div>
  )
}

/*
 * وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَىٰ
 * "İyilik ve takva üzere yardımlaşın." (Mâide 5/2)
 */
