import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'
import { formatKayitNo } from '../../shared/utils/kayitNo'
import { maskPersonName } from '../../shared/utils/maskPersonal'
import { ACILIYET_OPTIONS } from '../tespit/constants'
import type { VakaListItem } from './vakaFilterTypes'

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function maskPhone(raw: string | null | undefined, mask: boolean): string {
  const s = (raw ?? '').trim()
  if (!s) return '—'
  if (!mask) return s
  const digits = s.replace(/\D/g, '')
  if (digits.length < 3) return '****'
  return `${digits.slice(0, 2)}${'*'.repeat(Math.max(5, digits.length - 2))}`
}

function aciliyetTitle(val: number | null | undefined): string {
  if (val == null) return '—'
  return ACILIYET_OPTIONS.find((o) => o.value === val)?.title ?? `${val}. derece`
}

export async function downloadYetimListPdf(
  rows: VakaListItem[],
  maskPersonal: boolean,
): Promise<void> {
  const todayStr = new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date())

  const trRows = rows
    .map((row, idx) => {
      const t = row.tespit_formlari?.[0]
      const name = maskPersonName(t?.adi_soyadi || row.adi_soyadi, maskPersonal)
      const tel = maskPhone(t?.telefon || row.telefon, maskPersonal)
      const mah = (t?.mahalle || row.mahalle || '—').trim()
      const kayit = formatKayitNo(t?.kayit_no || row.kayit_no)
      const acil = aciliyetTitle(t?.aciliyet)
      return `
        <tr>
          <td style="text-align:center;font-weight:700;">${idx + 1}</td>
          <td style="font-family:monospace;">${esc(kayit)}</td>
          <td style="font-weight:600;">${esc(name)}</td>
          <td style="font-family:monospace;">${esc(tel)}</td>
          <td>${esc(mah)}</td>
          <td>${esc(acil)}</td>
        </tr>
      `
    })
    .join('')

  const logoUrl = `${import.meta.env.BASE_URL}logo.png`

  const host = document.createElement('div')
  host.style.position = 'fixed'
  host.style.left = '-99999px'
  host.style.top = '0'
  host.style.width = '794px'
  host.style.background = '#ffffff'
  host.style.color = '#14251f'
  host.style.fontFamily = "'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif"
  host.style.padding = '32px'
  host.innerHTML = `
    <div style="border-bottom:2px solid #0f4a38;padding-bottom:14px;margin-bottom:18px;display:flex;justify-content:space-between;align-items:center;gap:14px;">
      <div style="display:flex;align-items:center;gap:14px;">
        <img src="${esc(logoUrl)}" alt="Balıkesir Umut Kervanı" style="height:56px;width:auto;object-fit:contain;" />
        <div>
          <div style="font-size:20px;font-weight:800;color:#0f4a38;">Balıkesir Umut Kervanı</div>
          <div style="font-size:14px;font-weight:700;color:#33413c;margin-top:3px;">Yetim Listesi</div>
        </div>
      </div>
      <div style="text-align:right;font-size:11px;color:#5b6b64;">
        <div>Tarih: <strong>${esc(todayStr)}</strong></div>
        <div>Toplam kayıt: <strong>${rows.length}</strong></div>
      </div>
    </div>
    <table style="width:100%;border-collapse:collapse;font-size:11.5px;">
      <thead>
        <tr style="background:#0f4a38;color:#ffffff;">
          <th style="padding:8px 6px;border:1px solid #0f4a38;width:36px;">#</th>
          <th style="padding:8px 8px;border:1px solid #0f4a38;text-align:left;">Kayıt No</th>
          <th style="padding:8px 8px;border:1px solid #0f4a38;text-align:left;">Adı Soyadı</th>
          <th style="padding:8px 8px;border:1px solid #0f4a38;text-align:left;">Telefon No</th>
          <th style="padding:8px 8px;border:1px solid #0f4a38;text-align:left;">Mahalle</th>
          <th style="padding:8px 8px;border:1px solid #0f4a38;text-align:left;">Aciliyet</th>
        </tr>
      </thead>
      <tbody>
        ${trRows}
      </tbody>
    </table>
    <style>
      tbody td { padding: 7px 8px; border: 1px solid #d5dfd9; }
      tbody tr:nth-child(even) { background: #f7f4ec; }
    </style>
  `
  document.body.appendChild(host)

  try {
    const canvas = await html2canvas(host, {
      scale: 2,
      backgroundColor: '#ffffff',
      useCORS: true,
    })
    const imgData = canvas.toDataURL('image/png')
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
    const pdfW = pdf.internal.pageSize.getWidth()
    const pdfH = pdf.internal.pageSize.getHeight()
    const imgH = (canvas.height * pdfW) / canvas.width

    let heightLeft = imgH
    let position = 0
    pdf.addImage(imgData, 'PNG', 0, position, pdfW, imgH)
    heightLeft -= pdfH

    while (heightLeft > 0) {
      position = heightLeft - imgH
      pdf.addPage()
      pdf.addImage(imgData, 'PNG', 0, position, pdfW, imgH)
      heightLeft -= pdfH
    }

    const suffix = maskPersonal ? '-gizli' : ''
    pdf.save(`yetim-listesi${suffix}-${new Date().toISOString().slice(0, 10)}.pdf`)
  } finally {
    document.body.removeChild(host)
  }
}
