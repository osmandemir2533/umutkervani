import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'
import type { TespitFormu } from '../../types/database'
import { formatTl, netBakiye, sumRecord } from '../../shared/utils/money'
import { asStringArray } from '../../shared/utils/array'
import { formatKayitNo } from '../../shared/utils/kayitNo'
import { maskPersonName } from '../../shared/utils/maskPersonal'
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
  YARDIM_KURUM_OPTIONS,
  YARDIM_TURU_OPTIONS,
} from './constants'
import { emptyGelir, emptyGider, normalizeHastalar } from './formDefaults'

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function norm(s: string | null | undefined): string {
  return (s ?? '').trim().toLocaleLowerCase('tr-TR')
}

function personal(value: unknown, mask: boolean): string {
  const s = String(value ?? '').trim()
  if (!s) return ''
  return mask ? '****' : esc(s)
}

const CHECK_SVG = `<svg width="8" height="8" viewBox="0 0 10 10" style="display:block;"><path d="M1.5 5.2L3.9 7.8L8.6 2.2" fill="none" stroke="#0f4a38" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`

function cb(checked: boolean, label: string, extra?: string): string {
  return `<div class="cb-item"><span class="cb${checked ? ' on' : ''}">${checked ? CHECK_SVG : ''}</span><span class="cb-lbl">${esc(label)}${extra ? ` <span class="cb-ext">${esc(extra)}</span>` : ''}</span></div>`
}

function normalizeEvTags(durum: string[], ozellik: string[]) {
  const durumSet = new Set<string>(EV_DURUM_OPTIONS as unknown as string[])
  const ozellikSet = new Set<string>([
    ...(EV_OZELLIK_OPTIONS as unknown as string[]),
    'Bakımsız',
    'Mutfak yok',
    'Mutfaksız',
    'Eski bina',
    'Eski yapı',
    'Yeni bina',
    'Yeni yapı',
    'Kalorifer',
    'Kaloriferli',
    'Soba',
    'Sobalı',
    'Rutubetli',
    'Nemli',
  ])
  const tipSet = new Set<string>(EV_TIP_OPTIONS as unknown as string[])
  const durumOut: string[] = []
  const ozellikOut: string[] = []

  function place(item: string) {
    if (tipSet.has(item)) return
    if (ozellikSet.has(item)) {
      if (!ozellikOut.includes(item)) ozellikOut.push(item)
      return
    }
    if (durumSet.has(item)) {
      if (!durumOut.includes(item)) durumOut.push(item)
      return
    }
    if (!durumOut.includes(item)) durumOut.push(item)
  }

  for (const item of durum) place(item)
  for (const item of ozellik) place(item)
  return { durum: durumOut, ozellik: ozellikOut }
}

const PRINT_CSS = `
  * { box-sizing: border-box; }
  .uk-tespit-sheet {
    font-family: "Segoe UI", Arial, Helvetica, sans-serif;
    color: #111815;
    font-size: 8.5px;
    line-height: 1.24;
    width: 794px;
    min-height: 1122px;
    padding: 16px 20px 16px;
    background: #ffffff;
  }
  .hdr {
    display: grid;
    grid-template-columns: 1.15fr 1.25fr 1fr;
    align-items: center;
    gap: 8px;
    border-bottom: 2px solid #0f4a38;
    padding-bottom: 6px;
    margin-bottom: 7px;
  }
  .hdr-left {
    font-size: 7.5px;
    line-height: 1.28;
    color: #2b3a34;
  }
  .hdr-left strong {
    display: block;
    font-size: 8px;
    color: #0f4a38;
    margin-bottom: 1px;
  }
  .hdr-center { text-align: center; }
  .hdr-center h1 {
    margin: 0;
    font-size: 16px;
    font-weight: 800;
    letter-spacing: 0.4px;
    color: #0f4a38;
    line-height: 1.12;
  }
  .hdr-right {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 6px;
  }
  .hdr-right img {
    height: 30px;
    width: auto;
    object-fit: contain;
  }
  .hdr-right span {
    font-size: 11.5px;
    font-weight: 800;
    color: #0f4a38;
    letter-spacing: 0.3px;
  }
  .sec-title {
    display: block;
    font-size: 8.2px;
    font-weight: 800;
    color: #0f4a38;
    text-transform: uppercase;
    letter-spacing: 0.2px;
    line-height: 1.35;
    margin: 0 0 4px 2px;
  }
  .box {
    border: 1px solid #4b5c55;
    border-radius: 4px;
    padding: 6px 8px;
    background: #ffffff;
  }
  .row-gap { margin-bottom: 8px; }
  .top-grid {
    display: grid;
    grid-template-columns: 1.18fr 0.96fr 1fr;
    gap: 7px;
    align-items: stretch;
  }
  .top-grid > div {
    display: flex;
    flex-direction: column;
  }
  .top-grid .box { flex: 1; }
  .f-row {
    display: table;
    width: 100%;
    margin-bottom: 3px;
  }
  .f-row:last-child { margin-bottom: 0; }
  .f-lbl {
    display: table-cell;
    width: 68px;
    vertical-align: middle;
    font-size: 8px;
    font-weight: 600;
    color: #25332d;
    white-space: nowrap;
    padding-right: 4px;
    line-height: 1.3;
  }
  .f-val {
    display: table-cell;
    vertical-align: middle;
    border: 1px solid #8a9b94;
    padding: 2.5px 5px;
    font-size: 8.2px;
    font-weight: 600;
    color: #0d1713;
    line-height: 1.3;
    word-break: break-word;
    height: 18px;
  }
  .sub-head {
    text-align: center;
    font-size: 8.2px;
    font-weight: 800;
    color: #0f4a38;
    line-height: 1.35;
    margin: 6px 0 4px;
    padding-top: 5px;
    border-top: 1px dashed #b9c7c0;
  }
  .cb-item {
    display: table;
    margin-bottom: 2px;
    line-height: 1.3;
  }
  .cb {
    display: table-cell;
    vertical-align: middle;
    width: 11px;
    height: 11px;
    border: 1px solid #2b3a34;
    background: #ffffff;
    padding: 1px;
  }
  .cb.on {
    background: #e6f3ec;
    border-color: #0f4a38;
  }
  .cb-lbl {
    display: table-cell;
    vertical-align: middle;
    padding-left: 4px;
    font-size: 8px;
    color: #16221d;
    line-height: 1.28;
  }
  .cb-ext {
    font-weight: 700;
    color: #0f4a38;
  }
  .cb-inline {
    display: inline-block;
    margin-right: 8px;
    vertical-align: middle;
  }
  .cb-grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2px 6px;
  }
  .cb-grid-3 {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 2px 5px;
  }
  .cb-grid-4 {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 2px 4px;
  }
  .cb-col {
    display: block;
  }
  .extra-note {
    margin-top: 4px;
    padding-top: 3px;
    border-top: 1px dotted #b9c7c0;
    font-size: 7.7px;
    line-height: 1.32;
    color: #1c2c26;
  }
  .extra-note strong { color: #0f4a38; }
  .mid-grid-1 {
    display: grid;
    grid-template-columns: 2.15fr 0.85fr;
    gap: 7px;
    align-items: stretch;
  }
  .mid-grid-1 > div,
  .mid-grid-2 > div,
  .money-grid > div {
    display: flex;
    flex-direction: column;
  }
  .mid-grid-1 .box,
  .mid-grid-2 .box,
  .money-grid .box { flex: 1; }
  .yardim-cols {
    display: grid;
    grid-template-columns: 1.05fr 1fr;
    gap: 8px;
  }
  .yardim-sub {
    font-size: 7.6px;
    font-weight: 700;
    color: #4b5c55;
    line-height: 1.3;
    margin-bottom: 4px;
    border-bottom: 1px solid #e2eae5;
    padding-bottom: 2px;
  }
  .mid-grid-2 {
    display: grid;
    grid-template-columns: 1.15fr 1.85fr;
    gap: 7px;
    align-items: stretch;
  }
  .ev-4cols {
    display: grid;
    grid-template-columns: 1.15fr 0.9fr 0.95fr 1fr;
    gap: 6px;
  }
  .ev-col-title {
    font-size: 7.6px;
    font-weight: 700;
    color: #4b5c55;
    line-height: 1.3;
    border-bottom: 1px solid #e2eae5;
    padding-bottom: 2px;
    margin-bottom: 4px;
  }
  .money-grid {
    display: grid;
    grid-template-columns: 1.55fr 1fr;
    gap: 7px;
    align-items: stretch;
  }
  .m-cols-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2px 10px;
  }
  .m-row {
    display: table;
    width: 100%;
    font-size: 7.9px;
    margin-bottom: 2px;
  }
  .m-row > .cb-item {
    display: table-cell;
    vertical-align: middle;
  }
  .m-val {
    display: table-cell;
    vertical-align: middle;
    font-family: Consolas, monospace;
    font-weight: 700;
    color: #0f4a38;
    border-bottom: 1px dotted #8a9b94;
    width: 58px;
    text-align: right;
    padding: 0 2px;
  }
  .m-foot {
    margin-top: 4px;
    padding-top: 3px;
    border-top: 1px solid #d5dfd9;
    display: flex;
    justify-content: space-between;
    font-size: 8px;
    font-weight: 700;
    color: #0f4a38;
  }
  .health-grid {
    display: grid;
    grid-template-columns: 1.75fr 1fr;
    gap: 8px;
  }
  .health-right {
    border-left: 1px solid #d5dfd9;
    padding-left: 7px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .hr-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 4px;
    border-bottom: 1px dotted #cbd6d0;
    padding-bottom: 3px;
    font-size: 7.8px;
  }
  .hr-row:last-child { border-bottom: none; padding-bottom: 0; }
  .hasta-list {
    margin-top: 5px;
    padding-top: 4px;
    border-top: 1px solid #d5dfd9;
    font-size: 7.9px;
  }
  .hasta-item {
    margin-bottom: 2px;
  }
  .thoughts-box {
    border: 1px solid #4b5c55;
    border-radius: 4px;
    padding: 5px 8px;
    min-height: 48px;
    white-space: pre-wrap;
    font-size: 8.4px;
    line-height: 1.32;
    background: #fcfdfc;
  }
  .bottom-grid {
    display: grid;
    grid-template-columns: 1.65fr 1fr;
    gap: 8px;
    align-items: stretch;
  }
  .yetkili-box {
    border: 1px solid #4b5c55;
    border-radius: 4px;
    padding: 6px 8px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .yetkili-title {
    font-size: 8px;
    font-weight: 800;
    color: #0f4a38;
    text-decoration: underline;
    margin-bottom: 4px;
  }
  .imza-lbl {
    text-align: center;
    border-top: 1px dotted #4b5c55;
    width: 110px;
    margin: 12px auto 0;
    padding-top: 2px;
    font-size: 7.8px;
    font-weight: 700;
    color: #25332d;
  }
`

export function buildTespitPrintBody(
  row: TespitFormu,
  opts?: { maskPersonal?: boolean },
): { kayitNo: string; ad: string; html: string } {
  const mask = Boolean(opts?.maskPersonal)
  const logoUrl = `${import.meta.env.BASE_URL}logo.png`

  const gelir = { ...emptyGelir(), ...(row.gelir ?? {}) }
  const gider = { ...emptyGider(), ...(row.gider ?? {}) }
  if (row.ev_mulkiyet === 'Kira' && Number(row.kira_tutari) > 0 && !(Number(gider.kira) > 0)) {
    gider.kira = Number(row.kira_tutari)
  }
  const toplamGelir = sumRecord(gelir)
  const toplamGider = sumRecord(gider)
  const net = netBakiye(gelir, gider, row.kira_tutari)

  const evTags = normalizeEvTags(row.ev_durum ?? [], row.ev_ozellik ?? [])
  const hastalar = normalizeHastalar(row.hastalar, row)
  const kayitNo = formatKayitNo(row.kayit_no)
  const adFull = row.adi_soyadi?.trim() || 'İsimsiz kayıt'
  const ad = maskPersonName(row.adi_soyadi, mask)

  const magSet = new Set((row.magduriyet ?? []).map(norm))
  const acilSet = new Set((row.acil_ihtiyac ?? []).map(norm))
  const acilDiger = asStringArray(row.acil_ihtiyac_diger)
  const kurumSet = new Set((row.yardim_kurumlari ?? []).map(norm))
  const kurumDiger = asStringArray(row.yardim_kurumlari_diger)
  const turSet = new Set((row.yardim_turleri ?? []).map(norm))
  const turDiger = asStringArray(row.yardim_turleri_diger)
  const malSet = new Set((row.mal_varligi ?? []).map(norm))
  const malDiger = asStringArray(row.mal_varligi_diger)
  const esyaSet = new Set((row.ev_esyalari ?? []).map(norm))
  const esyaDiger = asStringArray(row.ev_esyalari_diger)
  const evDurumSet = new Set(evTags.durum.map(norm))
  const evOzellikSet = new Set(evTags.ozellik.map(norm))
  const saglikSet = new Set((row.saglik_durumlari ?? []).map(norm))
  const saglikDiger = asStringArray(row.saglik_diger)

  const giyimText =
    Array.isArray(row.giyim_bedenleri) && row.giyim_bedenleri.length > 0
      ? row.giyim_bedenleri
          .map(
            (g, i) =>
              `Kişi ${i + 1}: Ayk. ${g.ayakkabi_no || '—'}, Beden ${g.beden || '—'}`,
          )
          .join(' | ')
      : ''

  const html = `
  <div class="uk-tespit-sheet">
    <div class="hdr">
      <div class="hdr-left">
        <strong>Balıkesir Umut Kervanı Eğitim Kültür Yardımlaşma ve Dayanışma Derneği</strong>
        Telefon: 0551 170 25 88<br/>
        Adres: Ali Hikmet Paşa, İmam Hatip Cd. 11A, Karesi / BALIKESİR
      </div>
      <div class="hdr-center">
        <h1>MUHTAÇ<br/>TESPİT FORMU</h1>
      </div>
      <div class="hdr-right">
        <img src="${esc(logoUrl)}" alt="Umut Kervanı" />
        <span>UMUT KERVANI</span>
      </div>
    </div>

    <div class="top-grid row-gap">
      <div>
        <div class="sec-title">KİMLİK & GÖRÜŞÜLEN ŞAHIS</div>
        <div class="box">
          <div class="f-row"><span class="f-lbl">Kayıt No :</span><div class="f-val" style="font-family:Consolas,monospace;">${esc(kayitNo)}</div></div>
          <div class="f-row"><span class="f-lbl">T.C. Kimlik No :</span><div class="f-val">${personal(row.tc_kimlik, mask)}</div></div>
          <div class="f-row"><span class="f-lbl">Adı Soyadı :</span><div class="f-val">${esc(ad)}</div></div>
          <div class="f-row"><span class="f-lbl">Mahalle :</span><div class="f-val">${personal(row.mahalle, mask)}</div></div>
          <div class="f-row"><span class="f-lbl">Telefon :</span><div class="f-val">${personal(row.telefon, mask)}</div></div>

          <div class="sub-head">GÖRÜŞÜLEN ŞAHIS</div>
          <div class="f-row"><span class="f-lbl">Adı Soyadı :</span><div class="f-val">${esc(maskPersonName(row.gorusulen_kisi, mask))}</div></div>
          <div class="f-row"><span class="f-lbl">Yakınlığı :</span><div class="f-val">${esc(row.gorusulen_yakinlik || '')}</div></div>
          <div style="margin-top:5px;">
            <div style="font-size:8px;font-weight:600;color:#25332d;margin-bottom:4px;line-height:1.3;">Adres Durumu :</div>
            <div class="cb-grid-2">
              ${ADRES_DURUM_OPTIONS.map((opt) => cb(norm(row.adres_durumu) === norm(opt), opt)).join('')}
            </div>
          </div>
        </div>
      </div>

      <div>
        <div class="sec-title">1. MAĞDURİYETİ</div>
        <div class="box">
          <div class="cb-grid-2">
            ${MAGDURIYET_OPTIONS.map((opt) => cb(magSet.has(norm(opt)), opt)).join('')}
          </div>
          ${
            row.magduriyet_diger?.trim()
              ? `<div class="extra-note"><strong>Diğer:</strong> ${esc(row.magduriyet_diger.trim())}</div>`
              : ''
          }
        </div>
      </div>

      <div>
        <div class="sec-title">2. AİLENİN ACİL İHTİYACI</div>
        <div class="box">
          <div class="cb-grid-2">
            ${ACIL_IHTIYAC_OPTIONS.map((opt) => cb(acilSet.has(norm(opt)), opt)).join('')}
          </div>
          ${
            acilDiger.length > 0
              ? `<div class="extra-note"><strong>Diğer:</strong> ${esc(acilDiger.join(', '))}</div>`
              : ''
          }
          ${
            giyimText
              ? `<div class="extra-note"><strong>Giyim:</strong> ${esc(giyimText)}</div>`
              : ''
          }
        </div>
      </div>
    </div>

    <div class="mid-grid-1 row-gap">
      <div>
        <div class="sec-title">3. YARDIM ALDIĞI KURUM VE YARDIMLAR</div>
        <div class="box">
          <div class="yardim-cols">
            <div>
              <div class="yardim-sub">Kurumlar</div>
              <div class="cb-grid-2">
                ${YARDIM_KURUM_OPTIONS.map((opt) => {
                  const on = kurumSet.has(norm(opt))
                  const ext =
                    opt === STK_OPTION && on && row.yardim_stk_adi?.trim()
                      ? `(${row.yardim_stk_adi.trim()})`
                      : undefined
                  return cb(on, opt, ext)
                }).join('')}
              </div>
              ${
                kurumDiger.length > 0
                  ? `<div class="extra-note"><strong>Diğer:</strong> ${esc(kurumDiger.join(', '))}</div>`
                  : ''
              }
            </div>
            <div>
              <div class="yardim-sub">Yardım Türleri</div>
              <div class="cb-grid-2">
                ${YARDIM_TURU_OPTIONS.map((opt) => cb(turSet.has(norm(opt)), opt)).join('')}
              </div>
              ${
                turDiger.length > 0
                  ? `<div class="extra-note"><strong>Diğer:</strong> ${esc(turDiger.join(', '))}</div>`
                  : ''
              }
            </div>
          </div>
        </div>
      </div>

      <div>
        <div class="sec-title">4. MAL VARLIĞI</div>
        <div class="box">
          <div class="cb-grid-2">
            ${MAL_VARLIGI_OPTIONS.map((opt) => cb(malSet.has(norm(opt)), opt)).join('')}
          </div>
          ${
            malDiger.length > 0
              ? `<div class="extra-note"><strong>Diğer:</strong> ${esc(malDiger.join(', '))}</div>`
              : ''
          }
        </div>
      </div>
    </div>

    <div class="mid-grid-2 row-gap">
      <div>
        <div class="sec-title">5. EVDEKİ EKSİK EŞYALAR</div>
        <div class="box">
          <div class="cb-grid-2">
            ${EV_ESYALARI_OPTIONS.map((opt) => cb(esyaSet.has(norm(opt)), opt)).join('')}
          </div>
          ${
            esyaDiger.length > 0
              ? `<div class="extra-note"><strong>Diğer:</strong> ${esc(esyaDiger.join(', '))}</div>`
              : ''
          }
        </div>
      </div>

      <div>
        <div class="sec-title">6. OTURDUĞU EV VE FİZİKİ HALİ</div>
        <div class="box">
          <div class="ev-4cols">
            <div>
              <div class="ev-col-title">Mülkiyet</div>
              <div class="cb-col">
                ${EV_MULKIYET_OPTIONS.map((opt) => {
                  const on = norm(row.ev_mulkiyet) === norm(opt)
                  let ext: string | undefined
                  if (opt === 'Kira' && on && row.kira_tutari != null) {
                    ext = `(${Number(row.kira_tutari).toLocaleString('tr-TR')} TL)`
                  } else if (opt === 'Diğer' && on && row.ev_mulkiyet_diger?.trim()) {
                    ext = `(${row.ev_mulkiyet_diger.trim()})`
                  }
                  return cb(on, opt, ext)
                }).join('')}
                ${
                  row.ev_mulkiyet === 'Kira'
                    ? cb(Boolean(row.kira_ev_problemi), 'Kira/ev problemi var')
                    : ''
                }
              </div>
            </div>

            <div>
              <div class="ev-col-title">Durum</div>
              <div class="cb-col">
                ${EV_DURUM_OPTIONS.map((opt) => cb(evDurumSet.has(norm(opt)), opt)).join('')}
                ${
                  row.ev_durum_diger?.trim()
                    ? `<div class="extra-note">${esc(row.ev_durum_diger.trim())}</div>`
                    : ''
                }
              </div>
            </div>

            <div>
              <div class="ev-col-title">Ev Tipi</div>
              <div class="cb-col">
                ${EV_TIP_OPTIONS.map((opt) => {
                  const on = norm(row.ev_tipi) === norm(opt)
                  const ext =
                    opt === 'Diğer' && on && row.ev_tipi_diger?.trim()
                      ? `(${row.ev_tipi_diger.trim()})`
                      : undefined
                  return cb(on, opt, ext)
                }).join('')}
                <div class="extra-note"><strong>Oda:</strong> ${esc(row.oda_sayisi || '—')}</div>
              </div>
            </div>

            <div>
              <div class="ev-col-title">Özellik</div>
              <div class="cb-col">
                ${EV_OZELLIK_OPTIONS.map((opt) => cb(evOzellikSet.has(norm(opt)), opt)).join('')}
                ${
                  (row.ev_ozellik_diger ?? []).length > 0
                    ? `<div class="extra-note">${esc((row.ev_ozellik_diger ?? []).join(', '))}</div>`
                    : ''
                }
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="money-grid row-gap">
      <div>
        <div class="sec-title">7. GELİR DURUMU</div>
        <div class="box">
          <div class="m-cols-2">
            ${GELIR_ALANLARI.map((a) => {
              const amount = Number(gelir[a.key]) || 0
              return `<div class="m-row">
                ${cb(amount > 0, a.label)}
                <span class="m-val">${amount > 0 ? `${amount.toLocaleString('tr-TR')} TL` : '—'}</span>
              </div>`
            }).join('')}
          </div>
          <div class="m-foot">
            <span>Toplam Gelir</span>
            <span>${esc(formatTl(toplamGelir))}</span>
          </div>
        </div>
      </div>

      <div>
        <div class="sec-title">8. GİDER DURUMU</div>
        <div class="box">
          <div class="cb-col">
            ${GIDER_ALANLARI.map((a) => {
              const amount = Number(gider[a.key]) || 0
              return `<div class="m-row">
                ${cb(amount > 0, a.label)}
                <span class="m-val">${amount > 0 ? `${amount.toLocaleString('tr-TR')} TL` : '—'}</span>
              </div>`
            }).join('')}
          </div>
          <div class="m-foot">
            <span>Toplam Gider: ${esc(formatTl(toplamGider))}</span>
            <span>Net: ${esc(formatTl(net))}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="row-gap">
      <div class="sec-title">9. SAĞLIK DURUMU</div>
      <div class="box">
        <div class="health-grid">
          <div>
            <div class="cb-grid-4">
              ${SAGLIK_DURUM_OPTIONS.map((opt) => cb(saglikSet.has(norm(opt)), opt)).join('')}
            </div>
            ${
              saglikDiger.length > 0
                ? `<div class="extra-note"><strong>Diğer:</strong> ${esc(saglikDiger.join(', '))}</div>`
                : ''
            }
          </div>

          <div class="health-right">
            <div class="hr-row">
              <span>Tıbbi Malzeme / Cihaz İhtiyacı:</span>
              <span style="display:flex;gap:6px;">${cb(Boolean(row.tibbi_cihaz_gerekli), 'Evet')}${cb(!row.tibbi_cihaz_gerekli, 'Hayır')}</span>
            </div>
            <div class="hr-row">
              <span>Tıbbi Müdahale İhtiyacı:</span>
              <span style="display:flex;gap:6px;">${cb(Boolean(row.tibbi_mudahale_gerekli), 'Evet')}${cb(!row.tibbi_mudahale_gerekli, 'Hayır')}</span>
            </div>
            <div class="hr-row">
              <span>Hanedeki Devamlı Hasta Sayısı:</span>
              <strong>${esc(String(row.devamli_hasta_sayisi ?? row.kronik_hasta_sayisi ?? '—'))}</strong>
            </div>
          </div>
        </div>

        <div class="hasta-list">
          ${
            hastalar.length === 0
              ? '<strong>Hasta Adı / Açıklama:</strong> —'
              : hastalar
                  .map((h, i) => {
                    const name = h.adi ? maskPersonName(h.adi, mask) : `Hasta ${i + 1}`
                    const engel = h.engelli ? ` · Engel: %${h.engel_yuzdesi ?? '—'}` : ''
                    const aciklama = mask
                      ? personal(h.aciklama, true)
                      : esc(h.aciklama || '—')
                    return `<div class="hasta-item"><strong>${esc(name)}</strong>${esc(engel)}: ${aciklama}</div>`
                  })
                  .join('')
          }
        </div>
      </div>
    </div>

    <div class="row-gap">
      <div class="sec-title">DÜŞÜNCELER</div>
      <div class="thoughts-box">${esc(row.dusunceler || '—')}</div>
    </div>

    <div class="bottom-grid">
      <div>
        <div class="sec-title">YARDIM SÜRESİ (ACİLİYET DERECESİ)</div>
        <div class="box">
          <div class="cb-grid-2">
            ${ACILIYET_OPTIONS.map((o) =>
              cb(row.aciliyet === o.value, `${o.value}. ${o.title} — ${o.period}`),
            ).join('')}
          </div>
        </div>
      </div>

      <div class="yetkili-box">
        <div>
          <div class="yetkili-title">Tespiti Yapan Vakıf Yetkilisi</div>
          <div class="f-row"><span class="f-lbl">Adı Soyadı :</span><div class="f-val">${esc(row.vakif_gorevlisi || '')}</div></div>
          <div class="f-row"><span class="f-lbl">Tespit Tarihi :</span><div class="f-val">${esc(row.tespit_tarihi || '')}</div></div>
        </div>
        <div class="imza-lbl">İmza</div>
      </div>
    </div>
  </div>`

  return { kayitNo, ad: adFull, html }
}

/**
 * Kayda özel PDF’i tarayıcıda üretir ve doğrudan indirir.
 * Yeni sekme açmaz; Supabase Storage’a yazmaz.
 */
export async function downloadTespitPdf(
  row: TespitFormu,
  opts?: { maskPersonal?: boolean },
): Promise<void> {
  const { kayitNo, html } = buildTespitPrintBody(row, opts)

  const host = document.createElement('div')
  host.setAttribute('aria-hidden', 'true')
  host.style.cssText =
    'position:fixed;left:-10000px;top:0;width:794px;background:#fff;pointer-events:none;z-index:-1;'
  host.innerHTML = `<style>${PRINT_CSS}</style>${html}`
  document.body.appendChild(host)

  const root = host.querySelector('.uk-tespit-sheet') as HTMLElement
  try {
    const canvas = await html2canvas(root, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: 794,
    })

    const imgData = canvas.toDataURL('image/jpeg', 0.94)
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
    const pageWidth = pdf.internal.pageSize.getWidth()
    const pageHeight = pdf.internal.pageSize.getHeight()
    const imgWidth = pageWidth
    const imgHeight = (canvas.height * imgWidth) / canvas.width

    if (imgHeight <= pageHeight + 2) {
      pdf.addImage(imgData, 'JPEG', 0, 0, imgWidth, Math.min(imgHeight, pageHeight))
    } else {
      let heightLeft = imgHeight
      let position = 0
      pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight)
      heightLeft -= pageHeight

      while (heightLeft > 0.5) {
        position = heightLeft - imgHeight
        pdf.addPage()
        pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight)
        heightLeft -= pageHeight
      }
    }

    const safeName = (kayitNo !== '—' ? kayitNo : 'kayit').replace(/[^\w.-]+/g, '_')
    const suffix = opts?.maskPersonal ? 'maskeli' : 'tam'
    pdf.save(`umut-kervani-tespit-${safeName}-${suffix}.pdf`)
  } finally {
    host.remove()
  }
}
