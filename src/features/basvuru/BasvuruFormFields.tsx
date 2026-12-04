import type { ReactNode } from 'react'
import type {
  BakmaklaYukumluKaydi,
  BasvuruSubmitPayload,
  DigerFertKaydi,
} from '../../types/database'
import { parseMoneyInput } from '../../shared/utils/money'
import { clampPhoneInput, phoneInputWarning, PHONE_FORMAT_HINT } from '../../shared/utils/phone'
import {
  BEYAN_METNI,
  CINSIYET_OPTIONS,
  OTURDUGU_EV_OPTIONS,
  SOSYAL_GUVENCE_OPTIONS,
} from './constants'
import { emptyBakmakla, emptyDigerFert } from './formDefaults'

function Section({
  title,
  required,
  children,
}: {
  title: string
  required?: boolean
  children: ReactNode
}) {
  return (
    <section className="uk-card space-y-4 p-4 sm:p-5">
      <h3 className="font-brand border-b border-[rgba(15,74,56,0.1)] pb-2 text-lg font-semibold text-[var(--uk-green)]">
        {title}
        {required ? <span className="text-[var(--uk-danger)]"> *</span> : null}
      </h3>
      {children}
    </section>
  )
}

function Field({
  label,
  children,
  required,
}: {
  label: string
  children: ReactNode
  required?: boolean
}) {
  return (
    <label className="block space-y-1.5">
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

function formatTrDate(iso: string) {
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return iso
  return `${d}/${m}/${y}`
}

type Props = {
  form: BasvuruSubmitPayload
  setForm: (updater: (prev: BasvuruSubmitPayload) => BasvuruSubmitPayload) => void
  sosyalDigerList: string[]
  setSosyalDigerList: (v: string[] | ((prev: string[]) => string[])) => void
  /** Panel düzenlemede beyan/tarih kilitli olabilir; alanlar yine görünür */
  showBeyan?: boolean
  lockBeyanDate?: boolean
}

/** Public başvuru + panel düzenle ortak alanlar (tüm maddeler). */
export default function BasvuruFormFields({
  form,
  setForm,
  sosyalDigerList,
  setSosyalDigerList,
  showBeyan = true,
  lockBeyanDate = false,
}: Props) {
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

  const sosyalOn = form.sosyal_guvence ?? []
  const digerFertler = form.diger_fertler ?? []
  const bakmakla = form.bakmakla_yukumlu ?? []
  const tel = form.telefon || form.cep || ''
  const phoneWarn = phoneInputWarning(tel)

  return (
    <>
      <Section title="Dilekçe">
        <Field label="Kısaca durumunuzu yazın">
          <textarea
            rows={4}
            className={inputClass}
            value={form.dilekce ?? ''}
            onChange={(e) => patch('dilekce', e.target.value)}
            placeholder="Yardım talebinizi ve aile durumunuzu özetleyin…"
          />
        </Field>
      </Section>

      <Section title="Kişi ve aile bilgileri">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="T.C. Kimlik No" required>
            <input
              className={inputClass}
              inputMode="numeric"
              maxLength={11}
              value={form.tc_kimlik ?? ''}
              onChange={(e) => patch('tc_kimlik', e.target.value.replace(/\D/g, '').slice(0, 11))}
            />
          </Field>
          <Field label="Cinsiyet" required>
            <select
              className={inputClass}
              value={form.cinsiyet ?? ''}
              onChange={(e) => patch('cinsiyet', e.target.value)}
            >
              <option value="">Seçin</option>
              {CINSIYET_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Adı" required>
            <input
              className={inputClass}
              required
              value={form.adi}
              onChange={(e) => patch('adi', e.target.value)}
            />
          </Field>
          <Field label="Soyadı" required>
            <input
              className={inputClass}
              required
              value={form.soyadi}
              onChange={(e) => patch('soyadi', e.target.value)}
            />
          </Field>
          <Field label="Doğum yeri" required>
            <input
              className={inputClass}
              value={form.dogum_yeri ?? ''}
              onChange={(e) => patch('dogum_yeri', e.target.value)}
            />
          </Field>
          <Field label="Doğum tarihi" required>
            <input
              type="date"
              className={inputClass}
              value={form.dogum_tarihi ?? ''}
              onChange={(e) => patch('dogum_tarihi', e.target.value)}
            />
          </Field>
          <Field label="Medeni hali" required>
            <input
              className={inputClass}
              value={form.medeni_hali ?? ''}
              onChange={(e) => patch('medeni_hali', e.target.value)}
              placeholder="Evli / Bekâr / Dul…"
            />
          </Field>
          <Field label="Uyruğu" required>
            <input
              className={inputClass}
              value={form.uyrugu ?? ''}
              onChange={(e) => patch('uyrugu', e.target.value)}
              placeholder="T.C."
            />
          </Field>
          <Field label="Aile nüfusu" required>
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
          <Field label="Kan grubu">
            <input
              className={inputClass}
              value={form.kan_grubu ?? ''}
              onChange={(e) => patch('kan_grubu', e.target.value)}
            />
          </Field>
          <Field label="Eşinin adı">
            <input
              className={inputClass}
              value={form.esinin_adi ?? ''}
              onChange={(e) => patch('esinin_adi', e.target.value)}
            />
          </Field>
          <Field label="Eşinin T.C. No">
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
          <p className="text-sm font-medium">Eşiniz hayatta mı?</p>
          <div className="flex flex-wrap gap-2">
            {[
              { v: true, label: 'Evet' },
              { v: false, label: 'Hayır' },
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
              <Field label="Ölüm tarihi">
                <input
                  type="date"
                  className={inputClass}
                  value={form.es_olum_tarihi ?? ''}
                  onChange={(e) => patch('es_olum_tarihi', e.target.value)}
                />
              </Field>
              <Field label="Ölüm nedeni">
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

      <Section title="İletişim bilgileri">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Ülke">
            <input
              className={inputClass}
              value={form.ulke ?? ''}
              onChange={(e) => patch('ulke', e.target.value)}
            />
          </Field>
          <Field label="İl" required>
            <input
              className={inputClass}
              value={form.il ?? ''}
              onChange={(e) => patch('il', e.target.value)}
            />
          </Field>
          <Field label="İlçe" required>
            <input
              className={inputClass}
              value={form.ilce ?? ''}
              onChange={(e) => patch('ilce', e.target.value)}
            />
          </Field>
          <Field label="Mahalle" required>
            <input
              className={inputClass}
              value={form.mahalle ?? ''}
              onChange={(e) => patch('mahalle', e.target.value)}
            />
          </Field>
          <Field label="Cadde">
            <input
              className={inputClass}
              value={form.cadde ?? ''}
              onChange={(e) => patch('cadde', e.target.value)}
            />
          </Field>
          <Field label="Sokak">
            <input
              className={inputClass}
              value={form.sokak ?? ''}
              onChange={(e) => patch('sokak', e.target.value)}
            />
          </Field>
          <Field label="Blok / Apt" required>
            <input
              className={inputClass}
              value={form.blok_apt ?? ''}
              onChange={(e) => patch('blok_apt', e.target.value)}
            />
          </Field>
          <Field label="Dış kapı">
            <input
              className={inputClass}
              value={form.dis_kapi ?? ''}
              onChange={(e) => patch('dis_kapi', e.target.value)}
            />
          </Field>
          <Field label="Daire no">
            <input
              className={inputClass}
              value={form.daire_no ?? ''}
              onChange={(e) => patch('daire_no', e.target.value)}
            />
          </Field>
          <Field label="Telefon no" required>
            <input
              className={inputClass}
              required
              inputMode="numeric"
              value={tel}
              onChange={(e) => {
                const v = clampPhoneInput(e.target.value)
                patch('telefon', v)
                patch('cep', v)
              }}
              maxLength={10}
              placeholder="5395555555"
            />
            <span className="mt-1 block text-xs text-[var(--uk-muted)]">{PHONE_FORMAT_HINT}</span>
            {phoneWarn && (
              <span className="mt-1 block text-xs font-semibold text-[var(--uk-danger)]">
                {phoneWarn}
              </span>
            )}
          </Field>
          <Field label="E-posta">
            <input
              type="email"
              className={inputClass}
              value={form.email ?? ''}
              onChange={(e) => patch('email', e.target.value)}
            />
          </Field>
        </div>
      </Section>

      <Section title="Sosyal güvence" required>
        <p className="text-xs text-[var(--uk-muted)]">
          En az bir seçenek zorunlu. Seçili birine tekrar tıklayınca işaret kalkar.
        </p>
        <div className="flex flex-wrap gap-2">
          {SOSYAL_GUVENCE_OPTIONS.map((o) => (
            <ToggleChip key={o} active={sosyalOn.includes(o)} onClick={() => toggleSosyal(o)}>
              {o}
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

      <Section title="Oturduğu ev" required>
        <p className="text-xs text-[var(--uk-muted)]">Seçim zorunlu. Tekrar tıklayınca seçim kalkar.</p>
        <div className="flex flex-wrap gap-2">
          {OTURDUGU_EV_OPTIONS.map((o) => (
            <ToggleChip
              key={o}
              active={form.oturdugu_ev === o}
              onClick={() => toggleOturduguEv(o)}
            >
              {o}
            </ToggleChip>
          ))}
        </div>
        {form.oturdugu_ev === 'Kira' && (
          <Field label="Kira tutarı (TL)">
            <input
              className={inputClass}
              inputMode="decimal"
              value={form.kira_tutari ?? ''}
              onChange={(e) => patch('kira_tutari', parseMoneyInput(e.target.value))}
            />
          </Field>
        )}
        {form.oturdugu_ev === 'Diğer' && (
          <Field label="Diğer (açıklayın)" required>
            <input
              className={inputClass}
              value={form.oturdugu_ev_diger ?? ''}
              onChange={(e) => patch('oturdugu_ev_diger', e.target.value)}
            />
          </Field>
        )}
      </Section>

      <Section title="Ailenin sosyo-ekonomik durumu">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Çalışan fert sayısı" required>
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
            <p className="mb-1.5 text-sm font-medium">Anne baba birlikte mi?</p>
            <div className="flex gap-2">
              {[
                { v: true, label: 'Evet' },
                { v: false, label: 'Hayır' },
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
            ['baba', 'Baba'],
            ['anne', 'Anne'],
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
                  { v: true, label: 'Çalışıyor' },
                  { v: false, label: 'Çalışmıyor' },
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
                          ...(nextVal !== true ? { [isiKey]: '', [gelKey]: null } : {}),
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
                  <Field label="İşi">
                    <input
                      className={inputClass}
                      value={form[isiKey] ?? ''}
                      onChange={(e) => patch(isiKey, e.target.value)}
                    />
                  </Field>
                  <Field label="Aylık net gelir (TL)">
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
            <p className="text-sm font-bold text-[var(--uk-green)]">Diğer fertler</p>
            <button
              type="button"
              className="uk-btn-ghost px-3 py-1.5 text-xs"
              onClick={() => patch('diger_fertler', [...digerFertler, emptyDigerFert()])}
            >
              + Diğer fert ekle
            </button>
          </div>
          {digerFertler.length === 0 ? (
            <p className="text-sm text-[var(--uk-muted)]">Eklenen diğer fert yok.</p>
          ) : (
            digerFertler.map((row, i) => (
              <div
                key={i}
                className="space-y-2 rounded-xl border border-[color-mix(in_srgb,var(--uk-green)_12%,transparent)] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[var(--uk-muted)]">Diğer fert {i + 1}</p>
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
                    Sil
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    { v: true, label: 'Çalışıyor' },
                    { v: false, label: 'Çalışmıyor' },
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
                    <Field label="İşi">
                      <input
                        className={inputClass}
                        value={row.isi}
                        onChange={(e) => updateDigerFert(i, { isi: e.target.value })}
                      />
                    </Field>
                    <Field label="Aylık net gelir (TL)">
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

      <Section title="Bakmakla yükümlü olduğu kişiler">
        <p className="text-xs text-[var(--uk-muted)]">
          Kişi yoksa boş bırakın; sistemde “yok” olarak kaydedilir.
        </p>
        <div className="space-y-4">
          {bakmakla.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[var(--uk-input-border)] px-3 py-4 text-center text-sm text-[var(--uk-muted)]">
              Bakmakla yükümlü kişi yok
            </p>
          ) : (
            bakmakla.map((row, i) => (
              <div
                key={i}
                className="space-y-2 rounded-xl border border-[color-mix(in_srgb,var(--uk-green)_12%,transparent)] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[var(--uk-muted)]">Kişi {i + 1}</p>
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
                    Sil
                  </button>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Field label="Adı soyadı">
                    <input
                      className={inputClass}
                      value={row.adi_soyadi}
                      onChange={(e) => updateBakmakla(i, 'adi_soyadi', e.target.value)}
                    />
                  </Field>
                  <Field label="Yakınlığı">
                    <input
                      className={inputClass}
                      value={row.yakinlik}
                      onChange={(e) => updateBakmakla(i, 'yakinlik', e.target.value)}
                    />
                  </Field>
                  <Field label="Cinsiyeti">
                    <input
                      className={inputClass}
                      value={row.cinsiyet}
                      onChange={(e) => updateBakmakla(i, 'cinsiyet', e.target.value)}
                    />
                  </Field>
                  <Field label="Yaşı">
                    <input
                      className={inputClass}
                      value={row.yas}
                      onChange={(e) => updateBakmakla(i, 'yas', e.target.value)}
                    />
                  </Field>
                  <Field label="Medeni hali">
                    <input
                      className={inputClass}
                      value={row.medeni_hali}
                      onChange={(e) => updateBakmakla(i, 'medeni_hali', e.target.value)}
                    />
                  </Field>
                  <Field label="Tahsili">
                    <input
                      className={inputClass}
                      value={row.tahsili}
                      onChange={(e) => updateBakmakla(i, 'tahsili', e.target.value)}
                    />
                  </Field>
                  <Field label="Sağlık durumu">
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
            + Kişi ekle
          </button>
        </div>
      </Section>

      {showBeyan && (
        <Section title="Beyan ve onay" required>
          <p className="text-sm leading-relaxed text-[var(--uk-ink)]">*{BEYAN_METNI}</p>
          <label className="mt-3 flex items-start gap-3 rounded-xl border border-[var(--uk-input-border)] bg-[var(--uk-surface)] px-3 py-3">
            <input
              type="checkbox"
              className="mt-1 size-4 accent-[var(--uk-green)]"
              checked={form.beyan_onay}
              onChange={(e) => patch('beyan_onay', e.target.checked)}
              disabled={lockBeyanDate}
            />
            <span className="text-sm font-medium">Beyanı okudum, onaylıyorum</span>
          </label>
          <div className="mt-3">
            <p className="text-sm font-medium text-[var(--uk-ink)]">Başvuru tarihi</p>
            {lockBeyanDate ? (
              <p className="mt-1 rounded-xl border border-[var(--uk-input-border)] bg-[color-mix(in_srgb,var(--uk-muted)_8%,var(--uk-surface))] px-3 py-2.5 font-mono text-sm">
                {form.basvuru_tarihi ? formatTrDate(form.basvuru_tarihi) : '—'}
              </p>
            ) : (
              <input
                type="date"
                className={`${inputClass} mt-1`}
                value={form.basvuru_tarihi ?? ''}
                onChange={(e) => patch('basvuru_tarihi', e.target.value)}
              />
            )}
          </div>
        </Section>
      )}
    </>
  )
}

/*
 * وَأَحْسِنُوا ۛ إِنَّ اللَّهَ يُحِبُّ الْمُحْسِنِينَ
 * "İyilik edin. Şüphesiz Allah iyilik edenleri sever." (Bakara 2/195)
 */
