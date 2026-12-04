import { useEffect, useState, type MouseEvent } from 'react'
import DuyuruImageFrame from './DuyuruImageFrame'

type Props = {
  urls: string[]
  /** ms — görsel otomatik geçiş */
  intervalMs?: number
  className?: string
  showArrows?: boolean
  onOpen?: () => void
}

/** Duyuru görselleri: contain + otomatik / manuel geçiş */
export default function DuyuruMediaCarousel({
  urls,
  intervalMs = 4500,
  className = '',
  showArrows = true,
  onOpen,
}: Props) {
  const [index, setIndex] = useState(0)
  const list = urls.length ? urls : [null]
  const hasMany = urls.length > 1

  useEffect(() => {
    setIndex(0)
  }, [urls.join('|')])

  useEffect(() => {
    if (!hasMany) return
    const t = window.setInterval(() => {
      setIndex((i) => (i + 1) % urls.length)
    }, intervalMs)
    return () => window.clearInterval(t)
  }, [hasMany, urls.length, intervalMs])

  function prev(e: MouseEvent) {
    e.stopPropagation()
    setIndex((i) => (i - 1 + urls.length) % urls.length)
  }
  function next(e: MouseEvent) {
    e.stopPropagation()
    setIndex((i) => (i + 1) % urls.length)
  }

  return (
    <div className={`relative ${className}`}>
      <button type="button" className="block w-full" onClick={onOpen}>
        <DuyuruImageFrame src={list[index]} />
      </button>
      {hasMany && showArrows && (
        <>
          <button
            type="button"
            aria-label="Önceki görsel"
            onClick={prev}
            className="absolute left-2 top-1/2 z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/70"
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="Sonraki görsel"
            onClick={next}
            className="absolute right-2 top-1/2 z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/70"
          >
            ›
          </button>
          <div className="pointer-events-none absolute bottom-2 left-0 right-0 flex justify-center gap-1.5">
            {urls.map((_, i) => (
              <span
                key={i}
                className={[
                  'h-1.5 rounded-full',
                  i === index ? 'w-5 bg-[#e8d5a3]' : 'w-1.5 bg-white/50',
                ].join(' ')}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

/*
 * وَاللَّهُ جَمِيلٌ يُحِبُّ الْجَمَالَ
 */
