import { useEffect, useRef, useState, useCallback } from 'react'
import { FRONT, PHONE_WA } from './data.js'
import { reduce } from './lib/draw.js'
import { initReveal, smoothScrollTo } from './lib/reveal.js'
import Nav from './components/Nav.jsx'
import Hero from './components/Hero.jsx'
import Strip from './components/Strip.jsx'
import FilmSection from './components/FilmSection.jsx'
import QuoteSection from './components/QuoteSection.jsx'
import ResultsSection from './components/ResultsSection.jsx'
import ProcessSection from './components/ProcessSection.jsx'
import VisitSection from './components/VisitSection.jsx'
import Footer from './components/Footer.jsx'

const SPY = ['film', 'quote', 'work', 'process', 'visit']

export default function App() {
  const [state, setState] = useState({ size: 'sedan', film: 'xpel', color: 2, panels: new Set(FRONT) })
  const set = useCallback((p) => setState((s) => ({ ...s, ...p })), [])
  const progRef = useRef(null)
  const [showWa, setShowWa] = useState(false)

  const go = useCallback((e, id) => {
    e.preventDefault()
    const t = document.getElementById(id)
    if (!t) return
    if (reduce) t.scrollIntoView({ block: 'start' })
    else smoothScrollTo(t)
  }, [])
  const [active, setActive] = useState(null)

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - innerHeight
      if (progRef.current) progRef.current.style.width = (h > 0 ? (scrollY / h) * 100 : 0) + '%'
      setShowWa(scrollY > 700)
      // scroll-spy for the nav
      const line = innerHeight * 0.4
      let cur = null
      for (const id of SPY) {
        const el = document.getElementById(id)
        if (!el) continue
        const r = el.getBoundingClientRect()
        if (r.top <= line && r.bottom > line) cur = id
      }
      setActive((a) => (a === cur ? a : cur))
      // gentle hero parallax
      const hi = document.querySelector('.hero-inner')
      if (hi && !reduce) {
        const y = Math.min(scrollY, innerHeight)
        hi.style.translate = '0 ' + y * 0.16 + 'px'
        hi.style.opacity = String(Math.max(0, 1 - y / (innerHeight * 0.9)))
      }
    }
    onScroll()
    addEventListener('scroll', onScroll, { passive: true })
    // glass spotlight follows the pointer
    const onPointer = (e) => {
      const g = e.target.closest && e.target.closest('.glass')
      if (!g) return
      const r = g.getBoundingClientRect()
      g.style.setProperty('--mx', e.clientX - r.left + 'px')
      g.style.setProperty('--my', e.clientY - r.top + 'px')
    }
    document.addEventListener('pointermove', onPointer, { passive: true })
    const stopReveal = reduce ? () => {} : initReveal()
    return () => {
      stopReveal()
      removeEventListener('scroll', onScroll)
      document.removeEventListener('pointermove', onPointer)
    }
  }, [])

  return (
    <>
      <div className="progress" id="progress" ref={progRef}></div>
      <div className="grain" aria-hidden="true"></div>
      <Nav go={go} active={active} />
      <Hero go={go} />
      <Strip />
      <main>
        <FilmSection state={state} set={set} go={go} />
        <QuoteSection state={state} set={set} />
        <ResultsSection />
        <ProcessSection />
        <VisitSection go={go} />
      </main>
      <Footer />
      <a className={'wa-float' + (showWa ? ' show' : '')} href={PHONE_WA} target="_blank" rel="noopener noreferrer">
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
        </svg>
        WhatsApp
      </a>
    </>
  )
}
