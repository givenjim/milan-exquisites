import { useEffect, useRef, useState } from 'react'
import { FILMS, COLORS } from '../data.js'
import { fmt, drawScene, beads, reduce } from '../lib/draw.js'
import Swatches from './Swatches.jsx'

const SEEDS = { xpel: 7, llumar: 13, scotchgard: 21, colored: 5 }

function stripBg(k, color) {
  if (k === 'colored') {
    const c = COLORS[color].c
    return `linear-gradient(100deg,${c},color-mix(in srgb,${c} 55%,#fff) 52%,${c})`
  }
  if (k === 'llumar') return 'linear-gradient(100deg,rgba(120,185,240,.42),rgba(215,238,255,.16) 55%,rgba(120,185,240,.34))'
  return 'linear-gradient(100deg,rgba(168,205,242,.34),rgba(255,255,255,.12) 50%,rgba(168,205,242,.28))'
}

/* ---- interactive water test: drops bead on the film, then run off leaving a clean trail ---- */
function WaterSheet({ film, color }) {
  const cvRef = useRef(null)

  useEffect(() => {
    const cv = cvRef.current
    const ctx = cv.getContext('2d')
    const base = document.createElement('canvas')
    let W = 0, H = 0, dpr = 1, raf = 0, visible = false, last = 0, lastAuto = 0, travelled = 0, lx = null, ly = null
    const drops = []

    function build() {
      const w = cv.clientWidth, h = cv.clientHeight
      if (!w || !h) return
      dpr = Math.min(devicePixelRatio || 1, 2)
      W = w; H = h
      cv.width = base.width = Math.round(W * dpr)
      cv.height = base.height = Math.round(H * dpr)
      const b = base.getContext('2d')
      b.setTransform(dpr, 0, 0, dpr, 0, 0)
      drawScene(b, W, H, film === 'colored' ? COLORS[color].c : '#0b2540')
      beads(b, W, H, Math.round(W / 9), SEEDS[film] || 7)
      frame(performance.now(), true)
    }

    function spawn(x, y, R) {
      if (drops.length > 46) drops.shift()
      drops.push({ x, y, R: R || 4 + Math.random() * 6, r: 0.5, age: 0, wait: 500 + Math.random() * 1900, vy: 0, slide: false, trail: [] })
    }

    function bead(d) {
      const { x, y, r } = d
      const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r)
      g.addColorStop(0, 'rgba(255,255,255,.7)')
      g.addColorStop(0.45, 'rgba(200,225,255,.1)')
      g.addColorStop(1, 'rgba(0,0,0,.4)')
      ctx.fillStyle = g
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 0.9
      ctx.beginPath(); ctx.arc(x, y, Math.max(0.5, r - 0.5), 0, Math.PI * 2); ctx.stroke()
      ctx.fillStyle = 'rgba(255,255,255,.85)'
      ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.4, Math.max(0.6, r * 0.18), 0, 7); ctx.fill()
    }

    function frame(now, still) {
      if (!W) return
      const dt = Math.min(40, now - (last || now)); last = now
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, cv.width, cv.height)
      ctx.drawImage(base, 0, 0)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (!still && !reduce && now - lastAuto > 1100 && drops.length < 12) {
        lastAuto = now
        spawn(30 + Math.random() * (W - 60), 20 + Math.random() * (H * 0.55))
      }
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i]
        if (!still) {
          d.age += dt
          d.r = d.R * Math.min(1, d.age / 260)
          if (!d.slide && d.age > d.wait) d.slide = true
          if (d.slide) {
            d.vy = Math.min(d.vy + 0.0011 * dt, 0.5)
            d.y += d.vy * dt
            d.x += Math.sin(d.y * 0.045) * 0.12
            d.R *= 1 - 0.00004 * dt
            d.trail.push([d.x, d.y])
            if (d.trail.length > 70) d.trail.shift()
          }
          if (d.y - d.r > H || d.R < 1.4) { drops.splice(i, 1); continue }
        }
        // wiped trail
        if (d.trail.length > 1) {
          ctx.lineCap = 'round'
          for (let j = 1; j < d.trail.length; j++) {
            const a = (j / d.trail.length) * 0.16
            ctx.strokeStyle = 'rgba(205,230,255,' + a.toFixed(3) + ')'
            ctx.lineWidth = d.R * 1.5 * (j / d.trail.length)
            ctx.beginPath(); ctx.moveTo(d.trail[j - 1][0], d.trail[j - 1][1]); ctx.lineTo(d.trail[j][0], d.trail[j][1]); ctx.stroke()
          }
        }
        bead(d)
      }
    }

    function loop(now) {
      if (!visible || reduce) { raf = 0; return }
      frame(now)
      raf = requestAnimationFrame(loop)
    }
    const io = new IntersectionObserver((es) => {
      visible = es[0].isIntersecting
      if (visible && !raf && !reduce) { last = 0; raf = requestAnimationFrame(loop) }
    }, { threshold: 0.1 })
    io.observe(cv)

    const onMove = (e) => {
      if (e.target !== cv) return
      const x = e.offsetX, y = e.offsetY
      if (lx !== null) travelled += Math.hypot(x - lx, y - ly)
      lx = x; ly = y
      if (travelled > 46) { travelled = 0; spawn(x + (Math.random() - 0.5) * 8, y + (Math.random() - 0.5) * 8, 3 + Math.random() * 5) }
    }
    const onLeave = () => { lx = ly = null }
    const onClick = (e) => {
      for (let i = 0; i < 7; i++) spawn(e.offsetX + (Math.random() - 0.5) * 70, e.offsetY + (Math.random() - 0.5) * 50)
      if (reduce) frame(performance.now(), true)
    }
    cv.addEventListener('pointermove', onMove)
    cv.addEventListener('pointerleave', onLeave)
    cv.addEventListener('click', onClick)
    const ro = new ResizeObserver(build)
    ro.observe(cv)
    build()
    return () => {
      cancelAnimationFrame(raf); io.disconnect(); ro.disconnect()
      cv.removeEventListener('pointermove', onMove)
      cv.removeEventListener('pointerleave', onLeave)
      cv.removeEventListener('click', onClick)
    }
  }, [film, color])

  return <canvas id="slab" ref={cvRef} aria-label="Sample sheet of film. Move or tap to drop water on it."></canvas>
}

export default function FilmSection({ state, set, go }) {
  const f = FILMS[state.film]
  const stageRef = useRef(null)
  const sheetRef = useRef(null)
  const [swap, setSwap] = useState(0)
  const first = useRef(true)

  useEffect(() => {
    if (first.current) { first.current = false; return }
    setSwap((n) => n + 1)
  }, [state.film, state.color])

  useEffect(() => {
    const st = stageRef.current, sh = sheetRef.current
    const move = (e) => {
      if (reduce) return
      const r = st.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5
      sh.style.setProperty('--ty', x * 16 + 'deg')
      sh.style.setProperty('--tx', 8 - y * 14 + 'deg')
      sh.style.setProperty('--gx', (x + 0.5) * 100 + '%')
      sh.style.setProperty('--gy', (y + 0.5) * 100 + '%')
    }
    const leave = () => { sh.style.setProperty('--ty', '0deg'); sh.style.setProperty('--tx', '8deg') }
    st.addEventListener('pointermove', move)
    st.addEventListener('pointerleave', leave)
    return () => { st.removeEventListener('pointermove', move); st.removeEventListener('pointerleave', leave) }
  }, [])

  const keys = Object.keys(FILMS)

  return (
    <section className="sec" id="film">
      <div className="wrap">
        <div className="sec-head">
          <p className="eyebrow">
            <i></i>The film
          </p>
          <h2 className="h2 display">
            Four films.
            <br />
            One standard.
          </h2>
          <p className="sec-copy">
            Every option is ultra-clear, hydrophobic and installed by the same hands. Pick the one that suits the car and the budget, then see what it costs on yours.
          </p>
        </div>
        <div className="film-grid">
          <div className="fl-rack" id="filmList">
            {keys.map((k, i) => (
              <button
                key={k}
                type="button"
                className={'fl-tile' + (k === state.film ? ' on' : '')}
                aria-pressed={String(k === state.film)}
                onClick={() => set({ film: k })}
              >
                <span className="fl-top">
                  <span className="n">0{i + 1}</span>
                  <span className="pr">{fmt(FILMS[k].base)}</span>
                </span>
                <span className="nm">{FILMS[k].name}</span>
                <span className="fl-strip" style={{ background: stripBg(k, state.color) }}>
                  <em>
                    {FILMS[k].tags[0]} &middot; {FILMS[k].tags[1]}
                  </em>
                  {k === 'scotchgard' && <b className="m3">3M</b>}
                </span>
              </button>
            ))}
          </div>

          <div className="film-panel glass">
            <div className="fl-stage" ref={stageRef}>
              <div className="fl-sheet" ref={sheetRef}>
                <WaterSheet film={state.film} color={state.color} />
                <span key={swap} className="fl-peel"></span>
                <span className="fl-glare"></span>
                <span className="fl-chip l">Sample sheet</span>
                <span className="fl-chip r">Tap to drop water</span>
              </div>
              <span className="slab-tag">
                {state.film === 'colored' ? COLORS[state.color].n + ' under film' : 'Water beads on protected paint'}
              </span>
            </div>
            <div className="film-info" key={state.film}>
              <h3 className="display">{f.name}</h3>
              <p>{f.desc}</p>
              <div className="tags">
                {f.tags.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
              <Swatches state={state} set={set} showName />
              <div className="film-foot">
                <div>
                  <small>Package from</small>
                  <strong>{fmt(f.base)}</strong>
                </div>
                <a className="btn btn-red" href="#quote" onClick={(e) => go(e, 'quote')}>
                  Price it on my car
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
