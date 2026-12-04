import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'
import type { BasvuruFormu, Vaka } from '../../types/database'
import { formatKayitNo } from '../../shared/utils/kayitNo'
import { maskAdSoyad, maskPersonName, maskSecret } from '../../shared/utils/maskPersonal'
import { OTURDUGU_EV_OPTIONS, SOSYAL_GUVENCE_OPTIONS } from './constants'

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function val(value: unknown): string {
  const s = String(value ?? '').trim()
  return s ? esc(s) : ''
}

function personal(value: unknown, mask: boolean): string {
  const s = String(value ?? '').trim()
  if (!s) return ''
  return mask ? '****' : esc(s)
}

function moneyRaw(v: number | null | undefined): string {
  if (v == null || Number.isNaN(v)) return ''
  return v.toLocaleString('tr-TR')
}

const CHECK_SVG = `<svg width="8" height="8" viewBox="0 0 10 10" style="display:block;"><path d="M1.5 5.2L3.9 7.8L8.6 2.2" fill="none" stroke="#0f4a38" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`

function cb(checked: boolean, label: string): string {
  return `<span class="cb-item"><span class="cb${checked ? ' on' : ''}">${checked ? CHECK_SVG : ''}</span><span class="cb-lbl">${esc(label)}</span></span>`
}

function norm(s: string | null | undefined): string {
  return (s ?? '').trim().toLocaleLowerCase('tr-TR')
}

const PRINT_CSS = `
  * { box-sizing: border-box; }
  .uk-form-sheet {
    font-family: "Segoe UI", Arial, Helvetica, sans-serif;
    color: #111815;
    font-size: 9.2px;
    line-height: 1.28;
    width: 794px;
    min-height: 1122px;
    padding: 20px 24px 18px;
    background: #ffffff;
  }
  .hdr {
    display: grid;
    grid-template-columns: 1.15fr 1.25fr 1fr;
    align-items: center;
    gap: 8px;
    border-bottom: 2px solid #0f4a38;
    padding-bottom: 8px;
    margin-bottom: 8px;
  }
  .hdr-left {
    font-size: 7.8px;
    line-height: 1.3;
    color: #2b3a34;
  }
  .hdr-left strong {
    display: block;
    font-size: 8.2px;
    color: #0f4a38;
    margin-bottom: 2px;
  }
  .hdr-center {
    text-align: center;
  }
  .hdr-center h1 {
    margin: 0;
    font-size: 16.5px;
    font-weight: 800;
    letter-spacing: 0.4px;
    color: #0f4a38;
    line-height: 1.12;
  }
  .hdr-right {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 4px;
  }
  .hdr-brand {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .hdr-brand img {
    height: 30px;
    width: auto;
    object-fit: contain;
  }
  .hdr-brand span {
    font-size: 11.5px;
    font-weight: 800;
    color: #0f4a38;
    letter-spacing: 0.3px;
  }
  .kayit-box {
    font-size: 9.5px;
    font-weight: 700;
    color: #111815;
  }
  .kayit-box .val {
    display: inline-block;
    min-width: 78px;
    border-bottom: 1px dotted #33413c;
    padding: 0 4px;
    font-family: Consolas, monospace;
    text-align: center;
  }
  .dilekce-head {
    text-align: center;
    font-size: 10.2px;
    font-weight: 800;
    color: #111815;
    margin: 4px 0 2px;
    letter-spacing: 0.2px;
  }
  .dilekce-city {
    text-align: right;
    font-size: 9.5px;
    font-weight: 800;
    padding-right: 12px;
    margin-bottom: 4px;
  }
  .dilekce-box {
    border: 1px solid #4b5c55;
    border-radius: 5px;
    padding: 6px 9px;
    min-height: 58px;
    margin-bottom: 8px;
    background: #fcfdfc;
  }
  .dilekce-label {
    font-size: 8.2px;
    font-weight: 700;
    color: #3a4c45;
    margin-bottom: 3px;
  }
  .dilekce-text {
    white-space: pre-wrap;
    font-size: 9.2px;
    line-height: 1.38;
    min-height: 38px;
  }
  .sec-title {
    display: block;
    font-size: 8.6px;
    font-weight: 800;
    color: #0f4a38;
    text-transform: uppercase;
    letter-spacing: 0.25px;
    line-height: 1.35;
    margin: 0 0 4px 2px;
  }
  .box {
    border: 1px solid #4b5c55;
    border-radius: 5px;
    padding: 7px 8px;
    margin-bottom: 8px;
  }
  .grid-kisi {
    display: grid;
    grid-template-columns: 1.08fr 1.05fr 0.92fr;
    gap: 8px;
  }
  .f-row {
    display: table;
    width: 100%;
    margin-bottom: 3.5px;
  }
  .f-row:last-child { margin-bottom: 0; }
  .f-lbl {
    display: table-cell;
    width: 76px;
    vertical-align: middle;
    font-size: 8.4px;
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
    background: #ffffff;
    height: 18px;
    padding: 2.5px 5px;
    font-size: 8.6px;
    font-weight: 600;
    color: #0d1713;
    line-height: 1.3;
    word-break: break-word;
  }
  .f-line {
    display: table-cell;
    vertical-align: middle;
    border-bottom: 1px dotted #5b6d66;
    height: 17px;
    padding: 2px 4px;
    font-size: 8.6px;
    font-weight: 600;
    color: #0d1713;
    line-height: 1.3;
  }
  .cb-item {
    display: inline-table;
    margin-right: 7px;
    margin-bottom: 2px;
    vertical-align: middle;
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
    font-size: 8.4px;
    line-height: 1.28;
    color: #16221d;
  }
  .grid-mid {
    display: grid;
    grid-template-columns: 2.15fr 0.85fr 0.95fr;
    gap: 7px;
    margin-bottom: 7px;
  }
  .grid-mid .box {
    margin-bottom: 0;
    height: calc(100% - 14px);
  }
  .iletisim-cols {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .iletisim-cols .f-lbl {
    width: 54px;
  }
  .cb-list {
    display: block;
  }
  .cb-list .cb-item {
    display: table;
    margin-right: 0;
    margin-bottom: 3.5px;
  }
  .se-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding-bottom: 5px;
    margin-bottom: 5px;
    border-bottom: 1px solid #d5dfd9;
  }
  .se-row {
    display: grid;
    grid-template-columns: 54px 150px 1.15fr 0.9fr;
    align-items: center;
    gap: 6px;
    margin-bottom: 4px;
  }
  .se-row:last-child { margin-bottom: 0; }
  .se-who {
    font-weight: 700;
    font-size: 8.6px;
    color: #1a2923;
  }
  .se-inline {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 8.4px;
  }
  .se-inline .f-lbl {
    display: inline-block;
    width: auto;
  }
  .se-inline .f-line {
    display: inline-block;
    flex: 1;
  }
  table.bak-tbl {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 7px;
  }
  table.bak-tbl th,
  table.bak-tbl td {
    border: 1px solid #4b5c55;
    padding: 3.5px 5px;
    font-size: 8.5px;
    text-align: left;
    vertical-align: middle;
  }
  table.bak-tbl th {
    background: #eef4f0;
    color: #0f4a38;
    font-weight: 700;
    text-align: center;
  }
  table.bak-tbl td {
    height: 19px;
  }
  .beyan {
    font-size: 7.8px;
    line-height: 1.35;
    color: #25332d;
    margin: 5px 0 8px;
    text-align: justify;
  }
  .footer-grid {
    display: grid;
    grid-template-columns: 1.45fr 1fr;
    gap: 12px;
    align-items: end;
  }
  .belge-box {
    border: 1px solid #4b5c55;
    border-radius: 5px;
    padding: 6px 9px;
    font-size: 7.9px;
    line-height: 1.35;
  }
  .belge-box .b-title {
    font-weight: 800;
    text-decoration: underline;
    color: #0f4a38;
    margin-bottom: 3px;
    font-size: 8.4px;
  }
  .imza-box {
    text-align: center;
    font-size: 8.8px;
    padding-bottom: 4px;
  }
  .imza-date {
    margin-bottom: 18px;
    font-weight: 600;
  }
  .imza-line {
    border-top: 1px dotted #4b5c55;
    width: 150px;
    margin: 0 auto;
    padding-top: 3px;
    font-weight: 700;
    color: #25332d;
  }
`

export function buildBasvuruPrintBody(
  basvuru: BasvuruFormu,
  vaka: Vaka,
  opts?: { maskPersonal?: boolean },
): { kayitNo: string; ad: string; html: string } {
  const mask = Boolean(opts?.maskPersonal)
  const kayitNo = formatKayitNo(vaka.kayit_no)
  const adFull = `${basvuru.adi} ${basvuru.soyadi}`.trim() || vaka.adi_soyadi || 'İsimsiz'
  const adDisplay = maskAdSoyad(basvuru.adi, basvuru.soyadi, mask)
  const [adiOut, ...soyadiParts] = mask ? adDisplay.split(' ') : [basvuru.adi, basvuru.soyadi]
  const soyadiOut = mask ? soyadiParts.join(' ') : basvuru.soyadi

  const logoUrl = `${import.meta.env.BASE_URL}logo.png`

  const cins = norm(basvuru.cinsiyet)
  const isBay = cins === 'bay' || cins === 'erkek'
  const isBayan = cins === 'bayan' || cins === 'kadın' || cins === 'kadin'

  const sgSet = new Set((basvuru.sosyal_guvence ?? []).map(norm))
  const sgBase: string[] = [...SOSYAL_GUVENCE_OPTIONS]
  const sgExtras = (basvuru.sosyal_guvence ?? []).filter(
    (x) => x.trim() && !sgBase.some((b) => norm(b) === norm(x)),
  )
  const sgList = [...sgBase, ...sgExtras]

  const evVal = norm(basvuru.oturdugu_ev)
  const evList: string[] = [...OTURDUGU_EV_OPTIONS]

  const digerFertler =
    (basvuru.diger_fertler ?? []).length > 0
      ? basvuru.diger_fertler
      : [{ calisiyor: null, isi: '', aylik_gelir: null }]

  const bakmaklaRaw = (basvuru.bakmakla_yukumlu ?? []).filter(
    (r) =>
      r.adi_soyadi?.trim() ||
      r.yakinlik?.trim() ||
      r.yas?.trim() ||
      r.tahsili?.trim() ||
      r.saglik_durumu?.trim(),
  )
  const minBakRows = Math.max(5, bakmaklaRaw.length)
  const bakRowsHtml = Array.from({ length: minBakRows }, (_, i) => {
    const r = bakmaklaRaw[i]
    if (!r) {
      return `<tr><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>`
    }
    return `<tr>
      <td>${esc(maskPersonName(r.adi_soyadi, mask))}</td>
      <td>${esc(mask ? maskSecret(r.yakinlik, true) : r.yakinlik || '')}</td>
      <td>${esc(mask ? maskSecret(r.cinsiyet, true) : r.cinsiyet || '')}</td>
      <td style="text-align:center;">${esc(r.yas ? (mask ? '****' : r.yas) : '')}</td>
      <td>${esc(mask ? maskSecret(r.medeni_hali, true) : r.medeni_hali || '')}</td>
      <td>${esc(mask ? maskSecret(r.tahsili, true) : r.tahsili || '')}</td>
      <td>${esc(mask ? maskSecret(r.saglik_durumu, true) : r.saglik_durumu || '')}</td>
    </tr>`
  }).join('')

  const html = `
  <div class="uk-form-sheet">
    <div class="hdr">
      <div class="hdr-left">
        <strong>Balıkesir Umut Kervanı Eğitim Kültür Yardımlaşma ve Dayanışma Derneği</strong>
        Telefon: 0551 170 25 88<br/>
        Adres: Ali Hikmet Paşa, İmam Hatip Cd. 11A<br/>
        Karesi / BALIKESİR
      </div>
      <div class="hdr-center">
        <h1>MUHTAÇ<br/>BAŞVURU FORMU</h1>
      </div>
      <div class="hdr-right">
        <div class="hdr-brand">
          <img src="${esc(logoUrl)}" alt="Umut Kervanı" />
          <span>UMUT KERVANI</span>
        </div>
        <div class="kayit-box">KAYIT NO: <span class="val">${esc(kayitNo)}</span></div>
      </div>
    </div>

    <div class="dilekce-head">UMUT KERVANI İNSANİ YARDIM VE EĞİTİM KÜLTÜR DERNEĞİ'NE</div>
    <div class="dilekce-city">BALIKESİR</div>

    <div class="dilekce-box">
      <div class="dilekce-label">Dilekçe Bölümü:</div>
      <div class="dilekce-text">${val(basvuru.dilekce)}</div>
    </div>

    <div class="sec-title">1. KİŞİ VE AİLE BİLGİLERİ</div>
    <div class="box">
      <div class="grid-kisi">
        <div>
          <div class="f-row"><span class="f-lbl">T.C. Kimlik No :</span><div class="f-val">${personal(basvuru.tc_kimlik, mask)}</div></div>
          <div class="f-row"><span class="f-lbl">Adı :</span><div class="f-val">${esc(adiOut || '')}</div></div>
          <div class="f-row"><span class="f-lbl">Soyadı :</span><div class="f-val">${esc(soyadiOut || '')}</div></div>
          <div class="f-row">
            <span class="f-lbl">Cinsiyeti :</span>
            <div>${cb(isBay, 'Bay')}${cb(isBayan, 'Bayan')}</div>
          </div>
          <div class="f-row"><span class="f-lbl">Doğum Yeri :</span><div class="f-val">${personal(basvuru.dogum_yeri, mask)}</div></div>
          <div class="f-row"><span class="f-lbl">Doğum Tarihi :</span><div class="f-line">${personal(basvuru.dogum_tarihi, mask)}</div></div>
        </div>

        <div>
          <div class="f-row"><span class="f-lbl">Medeni Hali :</span><div class="f-val">${val(basvuru.medeni_hali)}</div></div>
          <div class="f-row"><span class="f-lbl">Eşinin Adı :</span><div class="f-val">${personal(basvuru.esinin_adi, mask)}</div></div>
          <div class="f-row"><span class="f-lbl">Eşinin T.C. No :</span><div class="f-val">${personal(basvuru.esinin_tc, mask)}</div></div>
          <div class="f-row"><span class="f-lbl">Uyruğu :</span><div class="f-val">${val(basvuru.uyrugu)}</div></div>
          <div class="f-row"><span class="f-lbl">Aile Nüfusu :</span><div class="f-val">${val(basvuru.aile_nufusu)}</div></div>
          <div class="f-row"><span class="f-lbl">Kan Grubu :</span><div class="f-val">${personal(basvuru.kan_grubu, mask)}</div></div>
        </div>

        <div>
          <div class="f-row" style="grid-template-columns: 74px 1fr;">
            <span class="f-lbl">Eşiniz<br/>Hayatta mı?</span>
            <div>${cb(basvuru.esi_hayatta === true, 'Evet')}${cb(basvuru.esi_hayatta === false, 'Hayır')}</div>
          </div>
          <div class="f-row" style="grid-template-columns: 68px 1fr; margin-top: 6px;">
            <span class="f-lbl">Ölüm Tarihi :</span>
            <div class="f-line">${personal(basvuru.es_olum_tarihi, mask)}</div>
          </div>
          <div style="margin-top: 6px;">
            <div class="f-lbl" style="margin-bottom: 2px;">Ölüm Nedeni :</div>
            <div class="f-val" style="min-height: 44px;">${personal(basvuru.es_olum_nedeni, mask)}</div>
          </div>
        </div>
      </div>
    </div>

    <div class="grid-mid">
      <div>
        <div class="sec-title">2. İLETİŞİM BİLGİLERİ</div>
        <div class="box">
          <div class="iletisim-cols">
            <div>
              <div class="f-row"><span class="f-lbl">Ülke :</span><div class="f-val">${personal(basvuru.ulke, mask)}</div></div>
              <div class="f-row"><span class="f-lbl">İl :</span><div class="f-val">${personal(basvuru.il, mask)}</div></div>
              <div class="f-row"><span class="f-lbl">İlçe :</span><div class="f-val">${personal(basvuru.ilce, mask)}</div></div>
              <div class="f-row"><span class="f-lbl">Mahalle :</span><div class="f-val">${personal(basvuru.mahalle, mask)}</div></div>
              <div class="f-row"><span class="f-lbl">Cadde :</span><div class="f-val">${personal(basvuru.cadde, mask)}</div></div>
              <div class="f-row"><span class="f-lbl">Sokak :</span><div class="f-val">${personal(basvuru.sokak, mask)}</div></div>
            </div>
            <div>
              <div class="f-row"><span class="f-lbl">Blok / Apt :</span><div class="f-val">${personal(basvuru.blok_apt, mask)}</div></div>
              <div class="f-row"><span class="f-lbl">Dış Kapı :</span><div class="f-val">${personal(basvuru.dis_kapi, mask)}</div></div>
              <div class="f-row"><span class="f-lbl">Daire No :</span><div class="f-val">${personal(basvuru.daire_no, mask)}</div></div>
              <div class="f-row"><span class="f-lbl">Telefon :</span><div class="f-val">${personal(basvuru.telefon, mask)}</div></div>
              <div class="f-row"><span class="f-lbl">Cep :</span><div class="f-val">${personal(basvuru.cep, mask)}</div></div>
              <div class="f-row"><span class="f-lbl">E-mail :</span><div class="f-val">${personal(basvuru.email, mask)}</div></div>
            </div>
          </div>
        </div>
      </div>

      <div>
        <div class="sec-title">3. SOSYAL GÜVENCE</div>
        <div class="box">
          <div class="cb-list">
            ${sgList.map((opt) => cb(sgSet.has(norm(opt)), opt)).join('')}
          </div>
        </div>
      </div>

      <div>
        <div class="sec-title">4. OTURDUĞU EV</div>
        <div class="box">
          <div class="cb-list">
            ${evList
              .map((opt) => {
                const isOn = evVal === norm(opt)
                if (norm(opt) === 'kira') {
                  const kiraTxt =
                    isOn && basvuru.kira_tutari != null
                      ? `Kira: ${moneyRaw(basvuru.kira_tutari)} TL`
                      : 'Kira ......... TL'
                  return cb(isOn, kiraTxt)
                }
                if (norm(opt) === 'diğer') {
                  const dTxt =
                    isOn && basvuru.oturdugu_ev_diger?.trim()
                      ? `Diğer: ${basvuru.oturdugu_ev_diger.trim()}`
                      : 'Diğer'
                  return cb(isOn, dTxt)
                }
                return cb(isOn, opt)
              })
              .join('')}
          </div>
        </div>
      </div>
    </div>

    <div class="sec-title">5. AİLENİN SOSYO-EKONOMİK DURUMU</div>
    <div class="box">
      <div class="se-top">
        <div class="se-inline" style="min-width: 190px;">
          <span class="f-lbl">Çalışan Fert Sayısı :</span>
          <span class="f-line" style="min-width: 50px;">${val(basvuru.calisan_fert_sayisi)}</span>
        </div>
        <div class="se-inline">
          <span class="f-lbl">Anne Baba Birlikte :</span>
          ${cb(basvuru.anne_baba_birlikte === true, 'Evet')}
          ${cb(basvuru.anne_baba_birlikte === false, 'Hayır')}
        </div>
      </div>

      <div class="se-row">
        <span class="se-who">Baba :</span>
        <div>${cb(basvuru.baba_calisiyor === true, 'Çalışıyor')}${cb(basvuru.baba_calisiyor === false, 'Çalışmıyor')}</div>
        <div class="se-inline"><span class="f-lbl">İşi :</span><span class="f-line">${val(basvuru.baba_isi)}</span></div>
        <div class="se-inline"><span class="f-lbl">Aylık Net Geliri :</span><span class="f-line">${moneyRaw(basvuru.baba_aylik_gelir)}</span><span>TL</span></div>
      </div>

      <div class="se-row">
        <span class="se-who">Anne :</span>
        <div>${cb(basvuru.anne_calisiyor === true, 'Çalışıyor')}${cb(basvuru.anne_calisiyor === false, 'Çalışmıyor')}</div>
        <div class="se-inline"><span class="f-lbl">İşi :</span><span class="f-line">${val(basvuru.anne_isi)}</span></div>
        <div class="se-inline"><span class="f-lbl">Aylık Net Geliri :</span><span class="f-line">${moneyRaw(basvuru.anne_aylik_gelir)}</span><span>TL</span></div>
      </div>

      ${digerFertler
        .map(
          (f, idx) => `
      <div class="se-row">
        <span class="se-who">${digerFertler.length > 1 ? `Diğer ${idx + 1} :` : 'Diğer :'}</span>
        <div>${cb(f.calisiyor === true, 'Çalışıyor')}${cb(f.calisiyor === false, 'Çalışmıyor')}</div>
        <div class="se-inline"><span class="f-lbl">İşi :</span><span class="f-line">${val(f.isi)}</span></div>
        <div class="se-inline"><span class="f-lbl">Aylık Net Geliri :</span><span class="f-line">${moneyRaw(f.aylik_gelir)}</span><span>TL</span></div>
      </div>`,
        )
        .join('')}
    </div>

    <div class="sec-title">6. BAKMAKLA YÜKÜMLÜ OLDUĞU KİŞİLER</div>
    <table class="bak-tbl">
      <thead>
        <tr>
          <th style="width:23%;">Adı ve Soyadı</th>
          <th style="width:13%;">Yakınlığı</th>
          <th style="width:10%;">Cinsiyeti</th>
          <th style="width:7%;">Yaşı</th>
          <th style="width:13%;">Medeni Hali</th>
          <th style="width:15%;">Tahsili</th>
          <th style="width:19%;">Sağlık Durumu</th>
        </tr>
      </thead>
      <tbody>
        ${bakRowsHtml}
      </tbody>
    </table>

    <div class="beyan">
      *Balıkesir Umut Kervanı Eğitim Kültür Yardımlaşma ve Dayanışma Derneğine yaptığım iş bu başvuruda fakir ve yardıma muhtaç olduğumuzu beyan eder, beyan edilen tüm bilgilerin doğru olduğunu, bunların doğruluğunun tespiti için Dernek hakkımda her türlü araştırmayı yapmasına, gerekirse bize ait yerlere girmesine, Dernek Amacı doğrultusunda bizlere ait çekilen fotoğraf ve videoları derneğin sitesinde, yazılı ve görsel medyada kullanmasına muvafakat ettiğimi, bilgilerin yanlış çıkması halinde tüm sorumluluğun tarafıma ait olacağını peşinen kabul ve beyan ederim.
      <span style="margin-left:6px;font-weight:700;">${cb(Boolean(basvuru.beyan_onay), 'Beyan Onaylandı')}</span>
    </div>

    <div class="footer-grid">
      <div class="belge-box">
        <div class="b-title">İstenen Belgeler</div>
        1. Başvuru Sahibinin Kimlik Fotokopisi (Yabancı İse Tüm Aile Bireylerinin Kimlik Fotokopisi)<br/>
        2. İkametgah + Aile Tablosu<br/>
        3. Özel Belge (Özürlü, Öğrenci, Tutuklu Ailesi, Rapor) Vb.
      </div>
      <div class="imza-box">
        <div class="imza-date">Tarih : ${val(basvuru.basvuru_tarihi) || '.... / .... / 20....'}</div>
        <div class="imza-line">İmza</div>
      </div>
    </div>
  </div>`

  return { kayitNo, ad: adFull, html }
}

export async function downloadBasvuruPdf(
  basvuru: BasvuruFormu,
  vaka: Vaka,
  opts?: { maskPersonal?: boolean },
): Promise<void> {
  const { kayitNo, html } = buildBasvuruPrintBody(basvuru, vaka, opts)

  const host = document.createElement('div')
  host.setAttribute('aria-hidden', 'true')
  host.style.cssText =
    'position:fixed;left:-10000px;top:0;width:794px;background:#fff;pointer-events:none;z-index:-1;'
  host.innerHTML = `<style>${PRINT_CSS}</style>${html}`
  document.body.appendChild(host)

  const root = host.querySelector('.uk-form-sheet') as HTMLElement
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
    pdf.save(`umut-kervani-basvuru-${safeName}-${suffix}.pdf`)
  } finally {
    host.remove()
  }
}

/*
 * وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَىٰ
 * "İyilik ve takva üzere yardımlaşın." (Mâide 5/2)
 */
