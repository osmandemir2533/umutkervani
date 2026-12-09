const PENDING_HOME_SCROLL_KEY = 'uk-home-scroll-to'

/** Sticky header yüksekliğini hesaba katarak sayfa içi bölüme kaydırır. */
export function scrollToSection(id: string) {
  if (id === 'banner') {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  const el = document.getElementById(id)
  if (!el) return false
  const sticky = document.querySelector('.uk-public .sticky')
  const header = document.querySelector('header')
  const headerH = sticky
    ? sticky.getBoundingClientRect().height
    : header
      ? header.getBoundingClientRect().height
      : 80
  const y = el.getBoundingClientRect().top + window.scrollY - headerH - 8
  window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' })
  return true
}

export function peekPendingHomeScroll(): string | null {
  try {
    return sessionStorage.getItem(PENDING_HOME_SCROLL_KEY)
  } catch {
    return null
  }
}

export function clearPendingHomeScroll() {
  try {
    sessionStorage.removeItem(PENDING_HOME_SCROLL_KEY)
  } catch {
    /* ignore */
  }
}

function setPendingHomeScroll(id: string) {
  try {
    sessionStorage.setItem(PENDING_HOME_SCROLL_KEY, id)
  } catch {
    /* ignore */
  }
}

/**
 * Hedef bölümün konumu dengelenene kadar tekrar kaydırır.
 * Duyuru/banner yüklenince sayfa uzadığı için ilk kaydırma yanlış (örn. başvuru) kalabiliyordu.
 */
export function scheduleStableScroll(id: string) {
  let lastY = -1
  let stableHits = 0
  let ticks = 0
  const maxTicks = 45

  const step = () => {
    ticks += 1
    const el = document.getElementById(id)
    if (!el) {
      if (ticks < maxTicks) window.setTimeout(step, 60)
      else clearPendingHomeScroll()
      return
    }

    scrollToSection(id)
    const y = el.getBoundingClientRect().top + window.scrollY
    if (lastY >= 0 && Math.abs(y - lastY) < 4) {
      stableHits += 1
      if (stableHits >= 4) {
        scrollToSection(id)
        clearPendingHomeScroll()
        return
      }
    } else {
      stableHits = 0
      lastY = y
    }

    if (ticks < maxTicks) window.setTimeout(step, 90)
    else clearPendingHomeScroll()
  }

  window.setTimeout(step, 40)
}

/** Ana sayfaya geçip hedef bölüme kaydırır (SSS / başka sayfadan). */
export function goHomeAndScrollTo(id: string) {
  const path = window.location.hash.replace(/^#/, '') || '/'
  const onHome = path === '/' || path === ''

  if (onHome) {
    scheduleStableScroll(id)
    return
  }

  // HomePage + ScrollManager ile yarışmasın diye hedefi sakla; ana sayfa mount/duyuru sonrası kaydırır
  setPendingHomeScroll(id)
  window.location.hash = '#/'
}
