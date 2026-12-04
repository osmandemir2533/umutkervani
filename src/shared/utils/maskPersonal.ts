/**
 * Kişisel bilgi gizleme — detay ekranı + PDF ortak.
 * İsim: "Osman Demir" → "Osman D****"
 */

export function maskSecret(value: unknown, mask: boolean): string {
  const s = String(value ?? '').trim()
  if (!s) return '—'
  return mask ? '****' : s
}

/** Soyadın ilk harfi + ****; ad açık kalır. */
export function maskPersonName(fullName: unknown, mask: boolean): string {
  const raw = String(fullName ?? '').trim()
  if (!raw) return '—'
  if (!mask) return raw
  const parts = raw.split(/\s+/).filter(Boolean)
  if (parts.length === 1) {
    const only = parts[0]
    return only.length <= 1 ? `${only}****` : `${only[0]}****`
  }
  const soyad = parts[parts.length - 1]
  const ad = parts.slice(0, -1).join(' ')
  const first = soyad[0] ?? ''
  return `${ad} ${first}****`.trim()
}

export function maskAdSoyad(adi: unknown, soyadi: unknown, mask: boolean): string {
  const a = String(adi ?? '').trim()
  const s = String(soyadi ?? '').trim()
  if (!a && !s) return '—'
  if (!mask) return `${a} ${s}`.trim()
  if (!s) return a || '—'
  return `${a} ${s[0]}****`.trim()
}

/** Boşsa —; maske açıksa ****; değilse metin */
export function displayOrDash(value: unknown, mask = false): string {
  const s = String(value ?? '').trim()
  if (!s) return '—'
  return mask ? '****' : s
}

/*
 * وَلَا تَجَسَّسُوا
 * "Birbirinizin kusurunu araştırmayın." (Hucurât 49/12)
 */
