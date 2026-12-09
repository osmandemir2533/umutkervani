/** Sticky header yüksekliğini hesaba katarak sayfa içi bölüme kaydırır. */
export function scrollToSection(id: string) {
  if (id === 'banner') {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  const el = document.getElementById(id)
  if (!el) return
  const sticky = document.querySelector('.uk-public .sticky')
  const header = document.querySelector('header')
  const headerH = sticky
    ? sticky.getBoundingClientRect().height
    : header
      ? header.getBoundingClientRect().height
      : 80
  const y = el.getBoundingClientRect().top + window.scrollY - headerH - 8
  window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' })
}

/** Ana sayfaya geçip hedef bölüme kaydırır (SSS / başka sayfadan — header menü ile aynı). */
export function goHomeAndScrollTo(id: string) {
  const path = window.location.hash.replace(/^#/, '') || '/'
  const onHome = path === '/' || path === ''

  if (onHome) {
    scrollToSection(id)
    return
  }

  // HashRouter: ana sayfaya dön
  window.location.hash = '#/'

  let tries = 0
  const maxTries = 25

  const tick = () => {
    tries += 1
    const el = document.getElementById(id)
    if (el) {
      scrollToSection(id)
      // ScrollManager / layout sonrası yeniden hizala
      window.setTimeout(() => scrollToSection(id), 120)
      window.setTimeout(() => scrollToSection(id), 320)
      return
    }
    if (tries < maxTries) {
      window.setTimeout(tick, 50)
    }
  }

  window.setTimeout(tick, 80)
}
