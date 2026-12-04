import { useEffect, useRef, useState, type ReactNode } from 'react'

type RevealDirection = 'up' | 'left' | 'right' | 'scale'

interface RevealProps {
  children: ReactNode
  direction?: RevealDirection
  delay?: number
  className?: string
}

const HIDDEN_TRANSFORM: Record<RevealDirection, string> = {
  up: 'translateY(10px)',
  left: 'translateX(-10px)',
  right: 'translateX(10px)',
  scale: 'scale(0.99)',
}

/**
 * Ekrana girdikçe öğeyi hafifçe görünür yapar (tek seferlik, düşük maliyetli).
 * prefers-reduced-motion etkinse doğrudan görünür.
 */
export function Reveal({
  children,
  direction = 'up',
  delay = 0,
  className = '',
}: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setVisible(true)
      return
    }
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.05 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'none' : HIDDEN_TRANSFORM[direction],
        transition: `opacity 300ms ease-out ${delay}ms, transform 300ms ease-out ${delay}ms`,
      }}
    >
      {children}
    </div>
  )
}
