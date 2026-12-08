/** Sticky header yüksekliğini hesaba katarak sayfa içi bölüme kaydırır (header Bağış Yap ile aynı mantık). */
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

/** Ana sayfaya geçip hedef bölüme kaydırır (SSS / başka sayfadan). */
export function goHomeAndScrollTo(id: string) {
  const path = window.location.hash.replace(/^#/, '') || '/'
  const onHome = path === '/' || path === ''

  const tryScroll = (attempt = 0) => {
    if (document.getElementById(id)) {
      scrollToSection(id)
      return
    }
    if (attempt < 12) {
      window.setTimeout(() => tryScroll(attempt + 1), 40)
    }
  }

  if (onHome) {
    scrollToSection(id)
    return
  }

  // Header’daki Bağış Yap ile aynı: hash ile ana sayfaya dön, sonra kaydır
  window.location.hash = '#/'
  window.setTimeout(() => tryScroll(0), 200)
  // ScrollManager ana sayfada üste çekebilir; kısa süre sonra tekrar hizala
  window.setTimeout(() => tryScroll(0), 420)
}
