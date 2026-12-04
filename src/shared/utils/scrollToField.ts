/**
 * Eksik zorunlu alana yumuşak kaydırır, varsa input/select/textarea'ya odaklanır
 * ve kısa bir dikkat vurgusu gösterir.
 */
export function scrollToField(fieldId: string): void {
  const el = document.getElementById(fieldId)
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  const focusable = el.matches('input, select, textarea, button')
    ? (el as HTMLElement)
    : (el.querySelector('input, select, textarea, button') as HTMLElement | null)
  if (focusable) {
    window.setTimeout(() => {
      try {
        focusable.focus({ preventScroll: true })
      } catch {
        // ignore
      }
    }, 280)
  }
  el.classList.add('ring-2', 'ring-[var(--uk-danger)]', 'rounded-xl')
  window.setTimeout(() => {
    el.classList.remove('ring-2', 'ring-[var(--uk-danger)]', 'rounded-xl')
  }, 2200)
}

/*
 * وَبَشِّرِ الصَّابِرِينَ
 */
