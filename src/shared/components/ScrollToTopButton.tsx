import { useEffect, useState } from 'react'

type Props = {
  label?: string
  dir?: 'ltr' | 'rtl'
  /** Mobil alt dock veya FAB ile çakışmasın diye ekstra alt boşluk */
  bottomClassName?: string
}

export default function ScrollToTopButton({
  label = 'Yukarı çık',
  dir = 'ltr',
  bottomClassName = 'bottom-[max(1.25rem,var(--safe-bottom))]',
}: Props) {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 360)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className={[
        'fixed z-40 inline-flex size-11 cursor-pointer items-center justify-center rounded-full bg-[var(--uk-green)] text-white shadow-xl ring-2 ring-[#e8d5a3]/45 transition-all duration-300 hover:-translate-y-1 hover:scale-105 hover:brightness-110 hover:shadow-2xl active:scale-95 sm:size-12',
        bottomClassName,
        dir === 'rtl' ? 'left-4 sm:left-6' : 'right-4 sm:right-6',
        show ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0',
      ].join(' ')}
    >
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path
          d="M12 19V5M5 12l7-7 7 7"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  )
}

/*
 * وَاللَّهُ يُحِبُّ الْمُحْسِنِينَ
 */
