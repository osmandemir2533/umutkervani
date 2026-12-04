import { DUYURU_IMAGE_ASPECT } from './siteContent'

type Props = {
  src?: string | null
  alt?: string
  className?: string
  /** Banner / kart aynı oran */
  rounded?: boolean
}

/** Kaliteyi bozmadan tüm görseli gösterir (siyah zemin + object-contain) */
export default function DuyuruImageFrame({
  src,
  alt = '',
  className = '',
  rounded = false,
}: Props) {
  return (
    <div
      className={[
        'relative w-full overflow-hidden bg-black',
        rounded ? 'rounded-[inherit]' : '',
        className,
      ].join(' ')}
      style={{ aspectRatio: DUYURU_IMAGE_ASPECT }}
    >
      {src ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-contain"
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(145deg, #0a2f24, #1a6b52)' }}
        />
      )}
    </div>
  )
}

/*
 * وَاللَّهُ جَمِيلٌ يُحِبُّ الْجَمَالَ
 */
