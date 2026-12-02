// Scroll-reveal system: tags static elements with .rv, reveals them as they enter the viewport
// (staggered), then strips the helper classes so each component's own hover/transition CSS is restored.
const GROUPS = [
  '.strip-in > *',
  '.sec-head > *',
  '.film-grid > *',
  '.film-foot',
  '.quote-grid > *',
  '.benefits .benefit',
  '.insp',
  '.rx',
  '.steps',
  '.faq',
  '.p3d',
  '.visit-card',
  '.map',
  '.finale > *',
  '.ft-grid > *',
  '.ft-mark',
  '.foot',
]

export function initReveal() {
  if (typeof IntersectionObserver === 'undefined') return () => {}
  const seen = new Set()
  const perParent = new Map()
  const els = []
  GROUPS.forEach((sel) =>
    document.querySelectorAll(sel).forEach((el) => {
      if (seen.has(el)) return
      seen.add(el)
      els.push(el)
    })
  )
  els.forEach((el) => {
    const p = el.parentElement
    const i = perParent.get(p) || 0
    perParent.set(p, i + 1)
    el.style.setProperty('--d', Math.min(i, 6) * 0.09 + 's')
    if (el.parentElement.classList.contains('quote-grid')) el.style.setProperty('--x', i === 0 ? '-46px' : '46px'), el.style.setProperty('--y', '24px')
    el.classList.add('rv')
  })
  // never nest reveals
  els.forEach((el) => { if (el.parentElement && el.parentElement.closest('.rv')) { el.classList.remove('rv'); el.style.removeProperty('--d') } })
  const live = els.filter((el) => el.classList.contains('rv'))

  const timers = []
  const show = (el) => {
    el.classList.add('in')
    if (el.parentElement && el.parentElement.classList.contains('sec-head')) el.parentElement.classList.add('lined')
    const d = parseFloat(el.style.getPropertyValue('--d')) || 0
    timers.push(setTimeout(() => { el.classList.remove('rv', 'in'); el.style.removeProperty('--d'); el.style.removeProperty('--x'); el.style.removeProperty('--y') }, (d + 1.4) * 1000))
  }
  const mk = (opts) => {
    const o = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return
        o.unobserve(en.target)
        show(en.target.__rvEl || en.target)
      })
    }, opts)
    return o
  }
  const io = mk({ threshold: 0.1, rootMargin: '0px 0px -7% 0px' })
  // the footer sits at the very end of the page, so it needs an observer without a bottom inset
  const ioFoot = mk({ threshold: 0.01 })
  live.forEach((el) => {
    // a fully clipped headline reports zero visibility, so watch its (unclipped) parent instead
    const t = el.matches('.sec-head > h2') ? el.parentElement : el
    if (t !== el) t.__rvEl = el
    ;(el.closest('footer') ? ioFoot : io).observe(t)
  })
  return () => { io.disconnect(); ioFoot.disconnect(); timers.forEach(clearTimeout); live.forEach((el) => el.classList.remove('rv', 'in')) }
}

// eased programmatic scroll for in-page links
let raf = 0
export function smoothScrollTo(el, dur = 1150) {
  cancelAnimationFrame(raf)
  const cs = getComputedStyle(el)
  const off = parseFloat(cs.scrollMarginTop) || 0
  const start = scrollY
  const max = document.documentElement.scrollHeight - innerHeight
  const end = Math.max(0, Math.min(max, el.getBoundingClientRect().top + scrollY - off))
  const dist = end - start
  if (Math.abs(dist) < 2) return
  const t0 = performance.now()
  const D = Math.min(1500, dur + Math.abs(dist) * 0.12)
  const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)
  const cancel = () => cancelAnimationFrame(raf)
  addEventListener('wheel', cancel, { once: true, passive: true })
  addEventListener('touchstart', cancel, { once: true, passive: true })
  const step = (now) => {
    const k = Math.min(1, (now - t0) / D)
    scrollTo(0, start + dist * ease(k))
    if (k < 1) raf = requestAnimationFrame(step)
  }
  raf = requestAnimationFrame(step)
}
