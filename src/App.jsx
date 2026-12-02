import { useEffect, useRef, useState, useCallback } from 'react'
import { FRONT, PHONE_WA } from './data.js'
import { reduce } from './lib/draw.js'
import Nav from './components/Nav.jsx'
import Hero from './components/Hero.jsx'
import Strip from './components/Strip.jsx'
import FilmSection from './components/FilmSection.jsx'
import QuoteSection from './components/QuoteSection.jsx'
import ResultsSection from './components/ResultsSection.jsx'
import ProcessSection from './components/ProcessSection.jsx'
import VisitSection from './components/VisitSection.jsx'
import Footer from './components/Footer.jsx'

export default function App() {
  const [state, setState] = useState({ size: 'sedan', film: 'xpel', color: 2, panels: new Set(FRONT) })
  const set = useCallback((p) => setState((s) => ({ ...s, ...p })), [])
  const progRef = useRef(null)
  const [showWa, setShowWa] = useState(false)

  const go = useCallback((e, id) => {
    e.preventDefault()
    const t = document.getElementById(id)
    if (t) t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  }, [])

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - innerHeight
      if (progRef.current) progRef.current.style.width = (h > 0 ? (scrollY / h) * 100 : 0) + '%'
      setShowWa(scrollY > 700)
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
    return () => {
      removeEventListener('scroll', onScroll)
      document.removeEventListener('pointermove', onPointer)
    }
  }, [])

  return (
    <>
      <div className="progress" id="progress" ref={progRef}></div>
      <div className="grain" aria-hidden="true"></div>
      <Nav go={go} />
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
        <i></i>WhatsApp
      </a>
    </>
  )
}
