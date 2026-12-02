import { useEffect, useRef } from 'react'
import { drawScene, rng, reduce } from '../lib/draw.js'

export default function Hero({ go }) {
  const heroRef = useRef(null)
  const paintRef = useRef(null)
  const fogRef = useRef(null)
  const ringRef = useRef(null)
  const hintRef = useRef(null)
  const clrRef = useRef(null)

  useEffect(() => {
    const hero = heroRef.current,
      paint = paintRef.current,
      fog = fogRef.current,
      ring = ringRef.current,
      hint = hintRef.current,
      clr = clrRef.current
    const pc = paint.getContext('2d'),
      fc = fog.getContext('2d')
    let W = 0,
      H = 0,
      dpr = 1,
      R = 44,
      last = null,
      dirty = false,
      moved = false,
      travelled = 0,
      lastW = 0
    const sm = document.createElement('canvas')
    sm.width = 48
    sm.height = 28
    const smc = sm.getContext('2d', { willReadFrequently: true })

    function fogBase() {
      const sw = Math.max(8, Math.ceil(W / 14)),
        sh = Math.max(8, Math.ceil(H / 14))
      const small = document.createElement('canvas')
      small.width = sw
      small.height = sh
      const s = small.getContext('2d')
      s.scale(sw / W, sh / H)
      drawScene(s, W, H)
      fc.globalCompositeOperation = 'source-over'
      fc.clearRect(0, 0, W, H)
      fc.imageSmoothingEnabled = true
      fc.imageSmoothingQuality = 'high'
      fc.drawImage(small, 0, 0, W, H)
      fc.fillStyle = 'rgba(150,182,214,.36)'
      fc.fillRect(0, 0, W, H)
      const fr = fc.createLinearGradient(0, 0, W, H)
      fr.addColorStop(0, 'rgba(255,255,255,.07)')
      fr.addColorStop(1, 'rgba(255,255,255,0)')
      fc.fillStyle = fr
      fc.fillRect(0, 0, W, H)
      const rn = rng(5)
      for (let i = 0; i < 2400; i++) {
        fc.fillStyle = 'rgba(255,255,255,' + (rn() * 0.05).toFixed(3) + ')'
        fc.fillRect(rn() * W, rn() * H, 1 + rn() * 2, 1 + rn() * 2)
      }
      for (let i = 0; i < 200; i++) {
        const x = rn() * W,
          y = rn() * H,
          r = 1.5 + Math.pow(rn(), 3) * 10
        const g = fc.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r)
        g.addColorStop(0, 'rgba(255,255,255,.38)')
        g.addColorStop(0.6, 'rgba(190,215,240,.1)')
        g.addColorStop(1, 'rgba(20,50,80,.4)')
        fc.fillStyle = g
        fc.beginPath()
        fc.arc(x, y, r, 0, 7)
        fc.fill()
        fc.strokeStyle = 'rgba(255,255,255,.3)'
        fc.lineWidth = 0.8
        fc.beginPath()
        fc.arc(x, y, Math.max(0.4, r - 0.4), Math.PI * 1.05, Math.PI * 1.7)
        fc.stroke()
      }
    }

    function size() {
      const r = hero.getBoundingClientRect()
      if (!r.width || Math.abs(r.width - lastW) < 2) return
      lastW = r.width
      dpr = Math.min(devicePixelRatio || 1, 1.5)
      W = r.width
      H = r.height
      R = Math.max(34, Math.min(58, W * 0.042))
      ;[paint, fog].forEach((c) => {
        c.width = Math.round(W * dpr)
        c.height = Math.round(H * dpr)
      })
      pc.setTransform(dpr, 0, 0, dpr, 0, 0)
      fc.setTransform(dpr, 0, 0, dpr, 0, 0)
      drawScene(pc, W, H)
      fogBase()
      last = null
      dirty = false
      clr.textContent = '0%'
      ring.style.width = ring.style.height = R * 2 + 'px'
      if (reduce) {
        sweep()
      } else {
        demo()
      }
    }

    function wipe(x, y, px, py) {
      fc.save()
      fc.globalCompositeOperation = 'destination-out'
      fc.lineCap = 'round'
      fc.lineJoin = 'round'
      fc.lineWidth = R * 2
      fc.strokeStyle = '#000'
      fc.shadowColor = '#000'
      fc.shadowBlur = 18
      fc.beginPath()
      fc.moveTo(px, py)
      fc.lineTo(x, y)
      fc.stroke()
      fc.restore()
      dirty = true
    }

    const WP = [
      [0.5, 0.28],
      [0.98, 0.3],
      [0.62, 0.55],
      [0.98, 0.6],
      [0.7, 0.82],
      [0.98, 0.84],
    ]
    function path(t) {
      const n = WP.length - 1,
        f = t * n,
        i = Math.min(n - 1, Math.floor(f)),
        u = f - i,
        a = WP[i],
        b = WP[i + 1]
      return [W * (a[0] + (b[0] - a[0]) * u), H * (a[1] + (b[1] - a[1]) * u)]
    }

    let demoRaf = 0
    let demoTimeout = 0
    function demo() {
      cancelAnimationFrame(demoRaf)
      moved = false
      let t0 = null,
        prev = null
      function step(ts) {
        if (moved) return
        if (t0 === null) t0 = ts + 500
        const t = Math.max(0, Math.min(1, (ts - t0) / 3000))
        if (ts >= t0) {
          const p = path(t)
          hero.classList.add('live')
          ring.style.transform = 'translate(' + (p[0] - R) + 'px,' + (p[1] - R) + 'px)'
          if (prev) wipe(p[0], p[1], prev[0], prev[1])
          prev = p
        }
        if (t < 1) demoRaf = requestAnimationFrame(step)
        else
          demoTimeout = setTimeout(() => {
            if (!moved) hero.classList.remove('live')
          }, 500)
      }
      demoRaf = requestAnimationFrame(step)
    }

    function sweep() {
      let prev = null
      for (let i = 0; i <= 60; i++) {
        const p = path(i / 60)
        if (prev) wipe(p[0], p[1], prev[0], prev[1])
        prev = p
      }
    }

    const onMove = (e) => {
      const r = hero.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top
      if (!moved) {
        moved = true
        cancelAnimationFrame(demoRaf)
      }
      hero.classList.add('live')
      ring.style.transform = 'translate(' + (x - R) + 'px,' + (y - R) + 'px)'
      if (last) {
        wipe(x, y, last[0], last[1])
        travelled += Math.hypot(x - last[0], y - last[1])
        if (travelled > 500) hint.classList.add('gone')
      }
      last = [x, y]
    }
    const onLeave = () => {
      last = null
      hero.classList.remove('live')
    }
    const onDown = () => {
      last = null
    }
    hero.addEventListener('pointermove', onMove)
    hero.addEventListener('pointerleave', onLeave)
    hero.addEventListener('pointerdown', onDown)

    const meter = setInterval(() => {
      if (!dirty) return
      dirty = false
      smc.clearRect(0, 0, 48, 28)
      smc.drawImage(fog, 0, 0, 48, 28)
      const d = smc.getImageData(0, 0, 48, 28).data
      let a = 0
      for (let i = 3; i < d.length; i += 4) a += d[i]
      clr.textContent = Math.round(Math.max(0, Math.min(1, 1 - a / (255 * 48 * 28))) * 100) + '%'
    }, 400)

    let rt
    const onResize = () => {
      clearTimeout(rt)
      rt = setTimeout(size, 200)
    }
    addEventListener('resize', onResize)
    size()

    return () => {
      cancelAnimationFrame(demoRaf)
      clearTimeout(demoTimeout)
      clearTimeout(rt)
      clearInterval(meter)
      removeEventListener('resize', onResize)
      hero.removeEventListener('pointermove', onMove)
      hero.removeEventListener('pointerleave', onLeave)
      hero.removeEventListener('pointerdown', onDown)
    }
  }, [])

  return (
    <header className="hero" id="top" ref={heroRef}>
      <canvas id="paint" ref={paintRef} aria-hidden="true"></canvas>
      <canvas id="fog" ref={fogRef} aria-hidden="true"></canvas>
      <div className="hero-shade"></div>
      <div className="ring" id="ring" ref={ringRef} aria-hidden="true"></div>
      <div className="wrap hero-inner">
        <p className="eyebrow">
          Paint protection film <i></i> Karen, Nairobi
        </p>
        <h1 className="display">
          <span>Drive</span>
          <span>
            Exquisite<b>.</b>
          </span>
        </h1>
        <p className="lede">Your car deserves nothing less.</p>
        <p className="sub">Ultra-clear, hydrophobic film that keeps your paint looking brand new, all year.</p>
        <div className="cta">
          <a className="btn btn-red" href="#quote" onClick={(e) => go(e, 'quote')}>
            Build my quote
          </a>
          <a className="btn btn-ghost" href="#work" onClick={(e) => go(e, 'work')}>
            See the difference
          </a>
        </div>
      </div>
      <div className="wrap hero-foot" aria-hidden="true">
        <div className="hint" id="hint" ref={hintRef}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12h14M13 7l5 5-5 5" />
          </svg>
          <span>Wipe the glass</span>
        </div>
        <div className="clarity">
          <span>Clarity</span>
          <strong id="clarity" ref={clrRef}></strong>
        </div>
      </div>
    </header>
  )
}
