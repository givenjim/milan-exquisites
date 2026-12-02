import { useEffect, useRef, useState, useCallback } from 'react'
import { drawScene, rng, reduce } from '../lib/draw.js'

const FLIGHT_MS = 560

/* draws one stone chip (crater + cracks) at pixel position, deterministic per seed */
function drawChip(c, x, y, seed, dpr) {
  const R = rng(seed)
  const r = (5 + R() * 4) * dpr
  const n = 7 + Math.floor(R() * 5)
  c.save()
  c.lineCap = 'round'
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2
    const len = (12 + R() * 30) * dpr
    const bend = (R() - 0.5) * 0.7
    const mx = x + Math.cos(a) * len * 0.55,
      my = y + Math.sin(a) * len * 0.55
    const ex = mx + Math.cos(a + bend) * len * 0.45,
      ey = my + Math.sin(a + bend) * len * 0.45
    c.strokeStyle = 'rgba(0,0,0,.55)'
    c.lineWidth = 1.6 * dpr
    c.beginPath(); c.moveTo(x + dpr * 0.8, y + dpr * 0.8); c.lineTo(mx + dpr * 0.8, my + dpr * 0.8); c.lineTo(ex + dpr * 0.8, ey + dpr * 0.8); c.stroke()
    c.strokeStyle = 'rgba(235,246,255,.8)'
    c.lineWidth = 0.9 * dpr
    c.beginPath(); c.moveTo(x, y); c.lineTo(mx, my); c.lineTo(ex, ey); c.stroke()
  }
  const g = c.createRadialGradient(x, y, 0, x, y, r * 1.7)
  g.addColorStop(0, 'rgba(1,5,10,.97)')
  g.addColorStop(0.55, 'rgba(1,5,10,.8)')
  g.addColorStop(1, 'rgba(1,5,10,0)')
  c.fillStyle = g
  c.beginPath(); c.arc(x, y, r * 1.7, 0, Math.PI * 2); c.fill()
  const a0 = R() * 6.28
  c.strokeStyle = 'rgba(255,255,255,.9)'
  c.lineWidth = 1.5 * dpr
  c.beginPath(); c.arc(x, y, r, a0, a0 + 2.3); c.stroke()
  c.fillStyle = 'rgba(255,255,255,.85)'
  for (let i = 0; i < 5; i++) {
    const a = R() * 6.28, d = r * (1.2 + R() * 1.6)
    c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, (0.6 + R() * 1.1) * dpr, 0, 7); c.fill()
  }
  c.restore()
}

const ICONS = {
  shine: (
    <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 3v6M16 23v6M3 16h6M23 16h6M7 7l4 4M21 21l4 4M25 7l-4 4M11 21l-4 4" />
      <circle cx="16" cy="16" r="3" />
    </svg>
  ),
  shield: (
    <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 3l11 4v8c0 7-5 12-11 14C10 27 5 22 5 15V7z" />
      <path d="M11 16l4 4 7-8" />
    </svg>
  ),
  sun: (
    <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="16" cy="16" r="5.5" />
      <path d="M16 3v3M16 26v3M3 16h3M26 16h3M6.8 6.8l2.1 2.1M23.1 23.1l2.1 2.1M25.2 6.8l-2.1 2.1M8.9 23.1l-2.1 2.1" />
    </svg>
  ),
  drop: (
    <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 3c5 6.5 8 10.5 8 15a8 8 0 01-16 0c0-4.500 3-8.500 8-15z" />
      <path d="M12 19a4 4 0 004 4" />
    </svg>
  ),
}

const BENEFITS = [
  ['shine', 'High-gloss shine', 'A showroom finish that holds all year round.'],
  ['shield', 'Chips and scratches', 'Stone chips and everyday scratches land on the film, not the paint.'],
  ['sun', 'Sun and stains', 'Protection from sun burn and stains, with swirl and water marks kept off.'],
  ['drop', 'Easy to wash', 'A hydrophobic surface that rinses clean and stays that way.'],
]

function Benefit({ icon, title, text }) {
  const ref = useRef(null)
  const move = (e) => {
    if (reduce) return
    const el = ref.current,
      r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5,
      y = (e.clientY - r.top) / r.height - 0.5
    el.style.setProperty('--bx', y * -10 + 'deg')
    el.style.setProperty('--by', x * 12 + 'deg')
    el.style.setProperty('--gx', (x + 0.5) * 100 + '%')
    el.style.setProperty('--gy', (y + 0.5) * 100 + '%')
  }
  const leave = () => {
    ref.current.style.setProperty('--bx', '0deg')
    ref.current.style.setProperty('--by', '0deg')
  }
  return (
    <div className="benefit" ref={ref} onPointerMove={move} onPointerLeave={leave}>
      <span className="b-ico">{icon}</span>
      <h4>{title}</h4>
      <p>{text}</p>
    </div>
  )
}

export default function ResultsSection() {
  const stageRef = useRef(null)
  const panelRef = useRef(null)
  const kickRef = useRef(null)
  const boxRef = useRef(null)
  const cvRef = useRef(null)
  const handleRef = useRef(null)
  const api = useRef({ addHit() {}, clear() {} })
  const timers = useRef([])
  const [fx, setFx] = useState([])
  const [count, setCount] = useState(0)

  const kick = () => {
    const k = kickRef.current
    if (!k) return
    k.classList.remove('hit')
    void k.offsetWidth
    k.classList.add('hit')
  }

  const throwStone = useCallback((xr, yr) => {
    const id = Math.random().toString(36).slice(2)
    const ang = Math.random() * Math.PI * 2
    const dist = 140 + Math.random() * 120
    const side = xr < (Number(handleRef.current?.getAttribute('aria-valuenow')) || 50) / 100 ? 'bare' : 'film'
    const item = { id, xr, yr, phase: 'fly', side, dx: Math.cos(ang) * dist, dy: Math.sin(ang) * dist * 0.6 - 90 }
    setFx((f) => f.concat(item))
    const t1 = setTimeout(() => {
      api.current.addHit(xr, yr)
      setCount((n) => n + 1)
      kick()
      setFx((f) => f.map((x) => (x.id === id ? { ...x, phase: 'hit' } : x)))
    }, reduce ? 0 : FLIGHT_MS)
    const t2 = setTimeout(() => setFx((f) => f.filter((x) => x.id !== id)), (reduce ? 0 : FLIGHT_MS) + 1500)
    timers.current.push(t1, t2)
  }, [])

  const randomStone = () => throwStone(0.15 + Math.random() * 0.7, 0.2 + Math.random() * 0.6)
  const reset = () => {
    api.current.clear()
    setCount(0)
  }

  /* tilt the panel with the pointer */
  useEffect(() => {
    const st = stageRef.current,
      p = panelRef.current
    if (!st || !p) return
    const move = (e) => {
      if (reduce) return
      const r = st.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width - 0.5
      const y = (e.clientY - r.top) / r.height - 0.5
      p.style.setProperty('--ty', -7 + x * 14 + 'deg')
      p.style.setProperty('--tx', 9 - y * 12 + 'deg')
      p.style.setProperty('--gx', (x + 0.5) * 100 + '%')
      p.style.setProperty('--gy', (y + 0.5) * 100 + '%')
    }
    const leave = () => {
      p.style.setProperty('--ty', '-7deg')
      p.style.setProperty('--tx', '9deg')
    }
    st.addEventListener('pointermove', move)
    st.addEventListener('pointerleave', leave)
    return () => {
      st.removeEventListener('pointermove', move)
      st.removeEventListener('pointerleave', leave)
    }
  }, [])

  /* the inspection canvas */
  useEffect(() => {
    const box = boxRef.current,
      cv = cvRef.current,
      c = cv.getContext('2d'),
      handle = handleRef.current
    const base = document.createElement('canvas'),
      sw = document.createElement('canvas'),
      tmp = document.createElement('canvas')
    let W = 0, H = 0, dpr = 1, split = 0.5, lx = 0.3, ly = 0.55, auto = true, visible = false, raf = 0, dragging = false
    let hits = []

    function swirls(s) {
      const R = rng(11)
      s.clearRect(0, 0, W, H)
      for (let k = 0; k < 10; k++) {
        const cx = R() * W, cy = R() * H, n = 60 + R() * 70
        for (let i = 0; i < n; i++) {
          const r = 14 + R() * (70 + W * 0.09), a0 = R() * 6.28, len = 0.4 + R() * 1.9
          s.strokeStyle = 'rgba(255,255,255,' + (0.3 + R() * 0.6).toFixed(2) + ')'
          s.lineWidth = 0.4 + R() * 0.9
          s.beginPath(); s.arc(cx, cy, r, a0, a0 + len); s.stroke()
        }
      }
      for (let i = 0; i < 46; i++) {
        const x = R() * W, y = R() * H, a = R() * 6.28, l = 20 + R() * 90
        s.strokeStyle = 'rgba(255,255,255,' + (0.3 + R() * 0.5).toFixed(2) + ')'
        s.lineWidth = 0.5 + R()
        s.beginPath(); s.moveTo(x, y); s.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); s.stroke()
      }
    }
    function build() {
      const r = box.getBoundingClientRect()
      const w = box.clientWidth, h = box.clientHeight
      if (!w || !h) return
      dpr = Math.min(devicePixelRatio || 1, 2)
      W = w; H = h
      ;[cv, base, sw, tmp].forEach((k) => { k.width = Math.round(W * dpr); k.height = Math.round(H * dpr) })
      const b = base.getContext('2d'); b.setTransform(dpr, 0, 0, dpr, 0, 0); drawScene(b, W, H)
      const s = sw.getContext('2d'); s.setTransform(dpr, 0, 0, dpr, 0, 0); swirls(s)
      render()
    }
    function render() {
      if (!W) return
      const w = cv.width, h = cv.height, t = tmp.getContext('2d')
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, w, h); c.drawImage(base, 0, 0)
      const sx = split * w, px = lx * w, py = ly * h, rad = Math.max(150, W * 0.17) * dpr
      c.save(); c.beginPath(); c.rect(0, 0, sx, h); c.clip()
      c.fillStyle = 'rgba(10,24,40,.3)'; c.fillRect(0, 0, w, h)
      c.globalAlpha = 0.16; c.drawImage(sw, 0, 0); c.globalAlpha = 1
      t.globalCompositeOperation = 'copy'; t.drawImage(sw, 0, 0); t.globalCompositeOperation = 'destination-in'
      const g = t.createRadialGradient(px, py, 0, px, py, rad)
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)')
      t.fillStyle = g; t.fillRect(0, 0, w, h); t.globalCompositeOperation = 'source-over'
      c.drawImage(tmp, 0, 0)
      // stone chips: only the bare paint shows them
      hits.forEach((h0) => drawChip(c, h0.x * w, h0.y * h, h0.seed, dpr))
      c.restore()
      c.globalCompositeOperation = 'lighter'
      const gl = c.createRadialGradient(px, py, 0, px, py, rad * 1.1)
      gl.addColorStop(0, 'rgba(210,230,255,.2)'); gl.addColorStop(1, 'rgba(210,230,255,0)')
      c.fillStyle = gl; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'
      handle.style.left = split * 100 + '%'
      handle.setAttribute('aria-valuenow', Math.round(split * 100))
    }
    api.current.addHit = (x, y) => { hits.push({ x, y, seed: Math.floor(Math.random() * 1e9) }); render() }
    api.current.clear = () => { hits = []; render() }

    function loop(now) {
      if (!visible || !auto || reduce) { raf = 0; return }
      lx = 0.5 + 0.36 * Math.sin(now * 0.0006); ly = 0.5 + 0.26 * Math.sin(now * 0.00095 + 1)
      render(); raf = requestAnimationFrame(loop)
    }
    function startLoop() { if (!raf && visible && auto && !reduce) raf = requestAnimationFrame(loop) }
    const io = new IntersectionObserver((es) => { visible = es[0].isIntersecting; startLoop() }, { threshold: 0.1 })
    io.observe(box)

    // offsetX/Y stay correct while the panel is tilted in 3D
    const onMove = (e) => {
      if (dragging || e.target !== cv) return
      lx = e.offsetX / cv.clientWidth; ly = e.offsetY / cv.clientHeight; auto = false; render()
    }
    const onLeave = () => { if (!dragging) { auto = true; startLoop() } }
    const onClick = (e) => {
      if (e.target !== cv) return
      throwStone(e.offsetX / cv.clientWidth, e.offsetY / cv.clientHeight)
    }
    const onDown = (e) => { dragging = true; handle.setPointerCapture(e.pointerId); e.preventDefault() }
    const onHMove = (e) => {
      if (!dragging) return
      const r = box.getBoundingClientRect()
      split = Math.max(0.05, Math.min(0.95, (e.clientX - r.left) / r.width)); render()
    }
    const end = () => { dragging = false }
    const onKey = (e) => {
      if (e.key === 'ArrowLeft') split = Math.max(0.05, split - 0.04)
      else if (e.key === 'ArrowRight') split = Math.min(0.95, split + 0.04)
      else return
      e.preventDefault(); render()
    }
    box.addEventListener('pointermove', onMove)
    box.addEventListener('pointerleave', onLeave)
    box.addEventListener('click', onClick)
    handle.addEventListener('pointerdown', onDown)
    handle.addEventListener('pointermove', onHMove)
    handle.addEventListener('pointerup', end)
    handle.addEventListener('pointercancel', end)
    handle.addEventListener('keydown', onKey)
    let rt
    const onResize = () => { clearTimeout(rt); rt = setTimeout(build, 200) }
    addEventListener('resize', onResize)
    const ro = new ResizeObserver(onResize)
    ro.observe(box)
    build()
    const tm = timers.current
    return () => {
      cancelAnimationFrame(raf); clearTimeout(rt); io.disconnect(); ro.disconnect()
      tm.forEach(clearTimeout)
      removeEventListener('resize', onResize)
      box.removeEventListener('pointermove', onMove)
      box.removeEventListener('pointerleave', onLeave)
      box.removeEventListener('click', onClick)
      handle.removeEventListener('pointerdown', onDown)
      handle.removeEventListener('pointermove', onHMove)
      handle.removeEventListener('pointerup', end)
      handle.removeEventListener('pointercancel', end)
      handle.removeEventListener('keydown', onKey)
    }
  }, [throwStone])

  return (
    <section className="sec" id="work">
      <div className="wrap">
        <div className="sec-head">
          <p className="eyebrow">
            <i></i>Results
          </p>
          <h2 className="h2 display">
            Swirls only show
            <br />
            when the light hits.
          </h2>
          <p className="sec-copy">
            This is how detailers inspect paint. Move the light across the left side to find the damage that bare paint collects, then drag the divider to see the same panel under film.
          </p>
        </div>

        <div className="rx" ref={stageRef}>
          <div className="rx-grid" aria-hidden="true"></div>
          <div className="rx-glow" aria-hidden="true"></div>
          <div className="rx-floor" aria-hidden="true"></div>

          <div className="rx-cam">
            <div className="rx-kick" ref={kickRef}>
              <div className="rx-panel" ref={panelRef}>
                <div className="rx-back" aria-hidden="true"></div>
                <div className="insp" id="insp" ref={boxRef}>
                  <canvas
                    id="inspCv"
                    ref={cvRef}
                    aria-label="Paint panel under an inspection light. Left of the divider shows unprotected paint with swirl marks, right shows film-protected paint."
                  ></canvas>
                  <span className="lab l">Without film</span>
                  <span className="lab r">
                    <i></i>With film
                  </span>
                  <button
                    className="handle"
                    id="handle"
                    ref={handleRef}
                    role="slider"
                    aria-label="Compare unprotected and protected paint"
                    aria-valuemin="5"
                    aria-valuemax="95"
                    aria-valuenow="50"
                  >
                    <span>&#8249;&#8250;</span>
                  </button>
                </div>
                <div className="rx-fx" aria-hidden="true">
                  {fx.map((f) => (
                    <div key={f.id} className="rx-at" style={{ left: f.xr * 100 + '%', top: f.yr * 100 + '%' }}>
                      {f.phase === 'fly' && <span className="pebble" style={{ '--dx': f.dx + 'px', '--dy': f.dy + 'px' }}></span>}
                      {f.phase === 'hit' && f.side === 'film' && (
                        <>
                          <span className="rip"></span>
                          <span className="rip r2"></span>
                          <span className="flash"></span>
                          <span className="absorbed">Absorbed</span>
                        </>
                      )}
                      {f.phase === 'hit' && f.side === 'bare' && (
                        <>
                          <span className="flash red"></span>
                          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                            <span key={i} className="flake" style={{ '--a': i * 51 + 14 + 'deg', '--d': 26 + ((i * 17) % 30) + 'px' }}></span>
                          ))}
                          <span className="absorbed bad">Chipped</span>
                        </>
                      )}
                    </div>
                  ))}
                </div>
                <div className="rx-glare" aria-hidden="true"></div>
              </div>
            </div>
          </div>

          <div className="rx-hud">
            <div className="rx-stat">
              <span>Stones thrown</span>
              <strong>{String(count).padStart(2, '0')}</strong>
            </div>
            <div className="rx-stat">
              <span>Marks under film</span>
              <strong className="ok">00</strong>
            </div>
          </div>
          <div className="rx-actions">
            <button type="button" className="btn btn-red btn-sm" onClick={randomStone}>
              Throw a stone
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={reset} disabled={!count}>
              Reset
            </button>
          </div>
        </div>

        <div className="insp-cap">
          <span>Move the light &middot; Click the panel to throw a stone</span>
          <span>Drag the divider, or use the arrow keys on it</span>
        </div>

        <div className="benefits">
          {BENEFITS.map(([i, t, p]) => (
            <Benefit key={t} icon={ICONS[i]} title={t} text={p} />
          ))}
        </div>
      </div>
    </section>
  )
}
