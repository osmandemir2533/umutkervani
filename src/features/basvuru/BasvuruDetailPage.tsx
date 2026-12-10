import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { isSupabaseConfigured, supabase } from '../../lib/supabase'
import { useToast } from '../../shared/toast/ToastContext'
import { kayitNoLookupValues } from '../../shared/utils/kayitNo'
import { basvuruPath, decodeKayitParam, kayitPath } from '../../shared/utils/kayitPath'
import { maskAdSoyad, maskPersonName, maskSecret } from '../../shared/utils/maskPersonal'
import { explainSupabaseError } from '../../shared/utils/supabaseError'
import type { BasvuruFormu, Vaka, VakaDurum } from '../../types/database'
import { VAKA_DURUM_OPTIONS } from './constants'
import { downloadBasvuruPdf } from './printBasvuruPdf'
import { canSetDurum, DURUM_AKIS_NOTU } from '../vaka/durumFlow'
import { DURUM_CHIP } from '../vaka/durumStyles'

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="uk-card space-y-2 p-4 sm:p-5">
      <h3 className="font-brand border-b border-[rgba(15,74,56,0.1)] pb-2 text-lg font-semibold text-[var(--uk-green)]">
        {title}
      </h3>
      <dl>{children}</dl>
    </section>
  )
}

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

function boolLabel(v: boolean | null | undefined) {
  if (v === true) return 'Evet'
  if (v === false) return 'Hayır'
  return '—'
}

function money(v: number | null | undefined) {
  if (v == null || Number.isNaN(v)) return '—'
  return `${v.toLocaleString('tr-TR')} ₺`
}

export default function BasvuruDetailPage() {
  const { kayitNo: kayitNoParam } = useParams()
  const kayitNoKey = decodeKayitParam(kayitNoParam)
  const navigate = useNavigate()
  const { notify } = useToast()
  const [vaka, setVaka] = useState<Vaka | null>(null)
  const [basvuru, setBasvuru] = useState<BasvuruFormu | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [updating, setUpdating] = useState(false)
  const [pdfBusy, setPdfBusy] = useState(false)
  const [maskPersonal, setMaskPersonal] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)
      if (!isSupabaseConfigured || !kayitNoKey) {
        setError('Kayıt bulunamadı.')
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
        setError(vErr ? explainSupabaseError(vErr.message).detail : 'Kayıt bulunamadı.')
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
      setBasvuru((b as BasvuruFormu) ?? null)
      setLoading(false)
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [kayitNoKey])

  async function setDurum(durum: VakaDurum) {
    if (!vaka || !canSetDurum(vaka.durum, durum) || updating) return
    setUpdating(true)
    const prev = vaka.durum
    setVaka({ ...vaka, durum })
    const { error: err } = await supabase.from('vakalar').update({ durum }).eq('id', vaka.id)
    setUpdating(false)
    if (err) {
      setVaka({ ...vaka, durum: prev })
      notify(explainSupabaseError(err.message).title, 'error')
      return
    }
    const title = VAKA_DURUM_OPTIONS.find((o) => o.value === durum)?.title ?? durum
    notify(`Durum: ${title}`, 'success')
  }

  if (loading) {
    return <p className="py-10 text-center text-sm text-[var(--uk-muted)]">1. form yükleniyor…</p>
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
 
  if (!basvuru) {
    return (
      <div className="uk-card space-y-4 p-6 text-center">
        <p className="font-semibold text-[var(--uk-ink)]">1. form bulunamadı</p>
        <Link to={kayitPath(vaka.kayit_no)} className="uk-btn-primary inline-flex">
          Kayıt detayına dön
        </Link>
      </div>
    )
  }

  const m = maskPersonal
  const displayName = maskAdSoyad(basvuru.adi, basvuru.soyadi, m)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            to={kayitPath(vaka.kayit_no)}
            className="text-sm font-semibold text-[var(--uk-green)] hover:underline"
          >
            ← Kayıt detayı
          </Link>
          <h2 className="font-brand mt-2 text-2xl font-bold text-[var(--uk-ink)] sm:text-3xl">
            1. form — {displayName}
          </h2>
          <div className="uk-ornament mt-3 w-28" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 rounded-xl border border-[var(--uk-input-border)] bg-[var(--uk-surface)] px-3 py-2 text-xs font-semibold text-[var(--uk-ink)]">
            <input
              type="checkbox"
              className="size-4 accent-[var(--uk-green)]"
              checked={maskPersonal}
              onChange={(e) => setMaskPersonal(e.target.checked)}
            />
            Kişisel bilgileri gizle (****)
          </label>
          <button
            type="button"
            disabled={pdfBusy}
            className="uk-btn-pdf"
            onClick={() => {
              void (async () => {
                setPdfBusy(true)
                try {
                  await downloadBasvuruPdf(basvuru, vaka, { maskPersonal })
                  notify('PDF indirildi', 'success')
                } catch {
                  notify('PDF oluşturulamadı', 'error')
                } finally {
                  setPdfBusy(false)
                }
              })()
            }}
          >
            {pdfBusy ? 'PDF hazırlanıyor…' : 'PDF indir'}
          </button>
          <Link to={basvuruPath(vaka.kayit_no, true)} className="uk-btn-edit">
            Düzenle
          </Link>
        </div>
      </div>

      <section className="uk-card space-y-3 p-4 sm:p-5">
        <h3 className="font-brand text-lg font-semibold text-[var(--uk-green)]">Durum</h3>
        <p className="text-xs leading-relaxed text-[var(--uk-muted)]">{DURUM_AKIS_NOTU}</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {VAKA_DURUM_OPTIONS.map((o) => {
            const active = vaka.durum === o.value
            const clickable = canSetDurum(vaka.durum, o.value)
            return (
              <button
                key={o.value}
                type="button"
                disabled={updating || (!clickable && !active)}
                onClick={() => {
                  if (clickable) void setDurum(o.value)
                }}
                className={[
                  'rounded-2xl border-2 px-3 py-3 text-left transition',
                  active
                    ? `${DURUM_CHIP[o.value]} ring-2 ring-offset-2 ring-offset-[var(--uk-sand)]`
                    : clickable
                      ? 'uk-press border-[var(--uk-input-border)] bg-[var(--uk-surface)] text-[var(--uk-ink)]'
                      : 'cursor-not-allowed border-[var(--uk-input-border)] bg-[color-mix(in_srgb,var(--uk-muted)_8%,var(--uk-surface))] text-[var(--uk-muted)] opacity-70',
                ].join(' ')}
              >
                <span className="block text-xs font-bold">{o.title}</span>
                <span className="mt-0.5 block text-[10px] opacity-70">
                  {active ? 'Mevcut' : clickable ? 'Seç' : '—'}
                </span>
              </button>
            )
          })}
        </div>
        <p className="text-[11px] text-[var(--uk-muted)]">
          İstediğiniz duruma tıklayın. 2. form ilk kaydedilince otomatik “Ziyaret edildi” olur.
        </p>
      </section>

      <Block title="Dilekçe">
        <Row label="Metin" value={basvuru.dilekce} />
      </Block>

      <Block title="Kişi ve aile">
        <Row label="Ad soyad" value={displayName} />
        <Row label="TC" value={maskSecret(basvuru.tc_kimlik, m)} />
        <Row label="Cinsiyet" value={basvuru.cinsiyet} />
        <Row label="Doğum yeri" value={maskSecret(basvuru.dogum_yeri, m)} />
        <Row label="Doğum tarihi" value={maskSecret(basvuru.dogum_tarihi, m)} />
        <Row label="Medeni hali" value={basvuru.medeni_hali} />
        <Row label="Uyruğu" value={basvuru.uyrugu} />
        <Row label="Aile nüfusu" value={basvuru.aile_nufusu} />
        <Row label="Kan grubu" value={maskSecret(basvuru.kan_grubu, m)} />
        <Row label="Eşinin adı" value={maskSecret(basvuru.esinin_adi, m)} />
        <Row label="Eşinin TC" value={maskSecret(basvuru.esinin_tc, m)} />
        <Row label="Eş hayatta" value={boolLabel(basvuru.esi_hayatta)} />
        <Row label="Ölüm tarihi" value={maskSecret(basvuru.es_olum_tarihi, m)} />
        <Row label="Ölüm nedeni" value={maskSecret(basvuru.es_olum_nedeni, m)} />
      </Block>

      <Block title="İletişim">
        <Row label="Ülke" value={maskSecret(basvuru.ulke, m)} />
        <Row label="İl" value={maskSecret(basvuru.il, m)} />
        <Row label="İlçe" value={maskSecret(basvuru.ilce, m)} />
        <Row label="Mahalle" value={maskSecret(basvuru.mahalle, m)} />
        <Row label="Cadde" value={maskSecret(basvuru.cadde, m)} />
        <Row label="Sokak" value={maskSecret(basvuru.sokak, m)} />
        <Row label="Blok / Apt" value={maskSecret(basvuru.blok_apt, m)} />
        <Row label="Dış kapı" value={maskSecret(basvuru.dis_kapi, m)} />
        <Row label="Daire no" value={maskSecret(basvuru.daire_no, m)} />
        <Row label="Telefon" value={maskSecret(basvuru.telefon || basvuru.cep, m)} />
        <Row label="E-posta" value={maskSecret(basvuru.email, m)} />
      </Block>

      <Block title="Sosyal güvence / ev">
        <Row
          label="Sosyal güvence"
          value={(basvuru.sosyal_guvence ?? []).length ? basvuru.sosyal_guvence.join(', ') : '—'}
        />
        <Row
          label="Oturduğu ev"
          value={
            basvuru.oturdugu_ev === 'Diğer'
              ? basvuru.oturdugu_ev_diger || 'Diğer'
              : basvuru.oturdugu_ev
          }
        />
        <Row label="Kira" value={money(basvuru.kira_tutari)} />
      </Block>

      <Block title="Sosyo-ekonomik">
        <Row label="Çalışan fert" value={basvuru.calisan_fert_sayisi} />
        <Row label="Anne-baba birlikte" value={boolLabel(basvuru.anne_baba_birlikte)} />
        <Row label="Baba çalışıyor" value={boolLabel(basvuru.baba_calisiyor)} />
        <Row label="Baba işi" value={basvuru.baba_isi} />
        <Row label="Baba gelir" value={money(basvuru.baba_aylik_gelir)} />
        <Row label="Anne çalışıyor" value={boolLabel(basvuru.anne_calisiyor)} />
        <Row label="Anne işi" value={basvuru.anne_isi} />
        <Row label="Anne gelir" value={money(basvuru.anne_aylik_gelir)} />
        {(basvuru.diger_fertler ?? []).length === 0 ? (
          <Row label="Diğer fertler" value="—" />
        ) : (
          basvuru.diger_fertler.map((f, i) => (
            <Row
              key={i}
              label={`Diğer fert ${i + 1}`}
              value={
                f.calisiyor
                  ? [f.isi, money(f.aylik_gelir)].filter((x) => x && x !== '—').join(' · ') ||
                    'Çalışıyor'
                  : boolLabel(f.calisiyor)
              }
            />
          ))
        )}
      </Block>

      <Block title="Bakmakla yükümlü">
        {(basvuru.bakmakla_yukumlu ?? []).some((r) => r.adi_soyadi?.trim()) ? (
          basvuru.bakmakla_yukumlu
            .filter((r) => r.adi_soyadi?.trim())
            .map((r, i) => (
              <Row
                key={i}
                label={`Kişi ${i + 1}`}
                value={[
                  maskPersonName(r.adi_soyadi, m),
                  m ? maskSecret(r.yakinlik, true) : r.yakinlik,
                  m ? maskSecret(r.cinsiyet, true) : r.cinsiyet,
                  r.yas ? (m ? '****' : `yaş ${r.yas}`) : null,
                  m ? maskSecret(r.medeni_hali, true) : r.medeni_hali,
                  m ? maskSecret(r.tahsili, true) : r.tahsili,
                  m ? maskSecret(r.saglik_durumu, true) : r.saglik_durumu,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              />
            ))
        ) : (
          <Row label="Durum" value="Yok" />
        )}
      </Block>

      <Block title="Beyan">
        <Row label="Onay" value={basvuru.beyan_onay ? 'Onaylandı' : 'Yok'} />
        <Row label="Başvuru tarihi" value={basvuru.basvuru_tarihi} />
      </Block>
    </div>
  )
}

/*
 * وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَىٰ
 * "İyilik ve takva üzere yardımlaşın." (Mâide 5/2)
 */
