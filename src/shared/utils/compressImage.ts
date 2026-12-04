/** Tarayıcıda boyutu küçült, kaliteyi yüksek tut (görsel kayıp minimum) */

const MAX_EDGE = 1600
const JPEG_QUALITY = 0.92

export async function compressImageForUpload(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) return file
  // GIF animasyonunu bozmamak için dokunma
  if (file.type === 'image/gif') return file

  const bitmap = await createImageBitmap(file)
  const { width, height } = bitmap
  const scale = Math.min(1, MAX_EDGE / Math.max(width, height))
  const w = Math.max(1, Math.round(width * scale))
  const h = Math.max(1, Math.round(height * scale))

  // Zaten küçükse ve jpeg/webp değilse orijinal kalabilir; yine de tek tipe normalize etmeyelim
  if (scale >= 1 && file.size <= 1.2 * 1024 * 1024) {
    bitmap.close()
    return file
  }

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    bitmap.close()
    return file
  }
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, w, h)
  bitmap.close()

  const preferWebp = file.type === 'image/webp'
  const mime = preferWebp ? 'image/webp' : 'image/jpeg'
  const blob: Blob | null = await new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b), mime, JPEG_QUALITY),
  )
  if (!blob) return file

  const base = file.name.replace(/\.[^.]+$/, '')
  const name = `${base}.${preferWebp ? 'webp' : 'jpg'}`
  return new File([blob], name, { type: mime, lastModified: Date.now() })
}

/*
 * وَأَحْسِنُوا إِنَّ اللَّهَ يُحِبُّ الْمُحْسِنِينَ
 */
