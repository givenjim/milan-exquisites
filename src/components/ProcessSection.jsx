import { useEffect, useRef, useState } from 'react'
import { reduce } from '../lib/draw.js'

const STEPS = [
  ['Inspect', 'We check your paint under light, note existing marks and agree the coverage.', 'Light reveals every swirl and chip'],
  ['Prepare', 'Wash, decontaminate and correct, so the film bonds to clean paint.', 'Paint is decontaminated and corrected'],
  ['Apply', 'Film is cut to your panels and applied wet, squeegeed edge to edge.', 'Film is laid and squeegeed edge to edge'],
  ['Cure', 'Edges settle and moisture clears. We check every panel again.', 'Layers settle and bond into one'],
  ['Hand over', 'Care guide, warranty paperwork and first-wash advice.', 'Protected, signed off, ready to drive'],
]

const LAYERS = [
  ['steel', 'Steel panel'],
  ['primer', 'Primer'],
  ['paint', 'Paint'],
  ['clear', 'Clear coat'],
  ['film', 'Protection film'],
]

const FAQ = [
  ['What is paint protection film?', 'An ultra-clear, hydrophobic film applied over your paint. It takes the stone chips, scratches and stains so your paint does not.'],
  ['What does the 8-year warranty cover?', 'Film performance for eight years from the day of install. Full terms will be set out here once Millan confirms the wording.'],
  ['How long will my car be with you?', 'A full-front package usually takes a day or two. A full-body install takes longer. We confirm the timing when you book.'],
  ['Can I get a price before I visit?', 'Yes. Use the quote builder above. It gives you an estimate for your car size, film and panels, and we confirm the final figure after inspection.'],
]

const AUTO_MS = 5200

function Stage3D({ step, setStep, onUser }) {
  const stageRef = useRef(null)

  // scale the fixed-size scene to the stage width + pointer parallax
  useEffect(() => {
    const el = stageRef.current
    const fit = () => el.style.setProperty('--s', Math.min(1.15, Math.max(0.46, el.clientWidth / 760)))
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    let raf = 0
    const move = (e) => {
      if (reduce) return
      const r = el.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width - 0.5
      const y = (e.clientY - r.top) / r.height - 0.5
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--rz', x * 22 + 'deg')
        el.style.setProperty('--ry', y * -12 + 'deg')
        el.style.setProperty('--mx', (x + 0.5) * 100 + '%')
        el.style.setProperty('--my', (y + 0.5) * 100 + '%')
      })
    }
    const leave = () => {
      el.style.setProperty('--rz', '0deg')
      el.style.setProperty('--ry', '0deg')
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      ro.disconnect()
      cancelAnimationFrame(raf)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [])

  return (
    <div className="p3d" ref={stageRef} data-step={step}>
      <div className="p3d-grid" aria-hidden="true"></div>
      <div className="p3d-glow" aria-hidden="true"></div>
      <div className="p3d-floor" aria-hidden="true"></div>

      <div className="p3d-cam" aria-hidden="true">
        <div className="scene">
          {LAYERS.map(([k], i) => (
            <div key={k} className={'lyr lyr-' + k} style={{ '--i': i }}>
              {k === 'paint' && (
                <>
                  <span className="swirl"></span>
                  <span className="scan"></span>
                  <span className="wash"></span>
                </>
              )}
              {k === 'clear' && <span className="shine"></span>}
              {k === 'film' && (
                <>
                  <span className="shine"></span>
                  <span className="squeegee"></span>
                  <span className="cure-ring"></span>
                  <span className="cure-ring r2"></span>
                  <span className="film-tab"></span>
                </>
              )}
            </div>
          ))}
          <div className="badge3d">
            <div className="badge-in">
              <b>8</b>
              <span>Year warranty</span>
            </div>
          </div>
        </div>
      </div>

      <ul className="p3d-legend" aria-hidden="true">
        {LAYERS.slice()
          .reverse()
          .map(([k, n]) => (
            <li key={k} className={'lg-' + k}>
              <i></i>
              {n}
            </li>
          ))}
      </ul>

      <div className="p3d-cap" aria-live="polite">
        <span className="n">0{step + 1} / 05</span>
        <strong>{STEPS[step][0]}</strong>
        <span className="d">{STEPS[step][2]}</span>
      </div>

      <div className="p3d-nav">
        <button type="button" aria-label="Previous step" onClick={() => { onUser(); setStep((step + 4) % 5) }}>&#8249;</button>
        <button type="button" aria-label="Next step" onClick={() => { onUser(); setStep((step + 1) % 5) }}>&#8250;</button>
      </div>
    </div>
  )
}

export default function ProcessSection() {
  const [step, setStep] = useState(0)
  const [inView, setInView] = useState(false)
  const pausedUntil = useRef(0)
  const secRef = useRef(null)

  useEffect(() => {
    const io = new IntersectionObserver((es) => setInView(es[0].isIntersecting), { threshold: 0.25 })
    io.observe(secRef.current)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!inView || reduce) return
    const t = setInterval(() => {
      if (performance.now() < pausedUntil.current) return
      setStep((s) => (s + 1) % 5)
    }, AUTO_MS)
    return () => clearInterval(t)
  }, [inView])

  const onUser = () => {
    pausedUntil.current = performance.now() + 12000
  }
  const pick = (i) => {
    onUser()
    setStep(i)
  }

  return (
    <section className="sec" id="process" style={{ paddingTop: 30 }} ref={secRef}>
      <div className="wrap">
        <div className="sec-head">
          <p className="eyebrow">
            <i></i>Process
          </p>
          <h2 className="h2 display">
            How a car
            <br />
            leaves Millan.
          </h2>
        </div>

        <Stage3D step={step} setStep={setStep} onUser={onUser} />

        <div className="steps" style={{ '--p': step }}>
          <span className="steps-prog" aria-hidden="true"></span>
          {STEPS.map(([h, p], i) => (
            <div
              className={'pstep' + (i === step ? ' on' : '') + (i < step ? ' done' : '')}
              key={h}
              role="button"
              tabIndex={0}
              aria-pressed={i === step}
              onClick={() => pick(i)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  pick(i)
                }
              }}
            >
              <div className="dot">0{i + 1}</div>
              <div>
                <h4>{h}</h4>
                <p>{p}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="faq">
          <div>
            <p className="eyebrow">
              <i></i>Questions
            </p>
            <h3 className="h2 display" style={{ fontSize: 'clamp(28px,3.6vw,48px)', marginTop: 20 }}>
              Before you book.
            </h3>
          </div>
          <div>
            {FAQ.map(([q, a], i) => (
              <details key={q} open={i === 0 ? true : undefined}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
