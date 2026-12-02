import { useEffect, useRef } from 'react'
import { drawScene, rng, reduce } from '../lib/draw.js'

export default function ResultsSection() {
  const boxRef = useRef(null)
  const cvRef = useRef(null)
  const handleRef = useRef(null)

  useEffect(() => {
    const box = boxRef.current,
      cv = cvRef.current,
      c = cv.getContext('2d'),
      handle = handleRef.current
    const base = document.createElement('canvas'),
      sw = document.createElement('canvas'),
      tmp = document.createElement('canvas')
    let W = 0,
      H = 0,
      dpr = 1,
      split = 0.5,
      lx = 0.3,
      ly = 0.55,
      auto = true,
      visible = false,
      raf = 0,
      dragging = false

    function swirls(s) {
      const R = rng(11)
      s.clearRect(0, 0, W, H)
      for (let k = 0; k < 10; k++) {
        const cx = R() * W,
          cy = R() * H,
          n = 60 + R() * 70
        for (let i = 0; i < n; i++) {
          const r = 14 + R() * (70 + W * 0.09),
            a0 = R() * 6.28,
            len = 0.4 + R() * 1.9
          s.strokeStyle = 'rgba(255,255,255,' + (0.3 + R() * 0.6).toFixed(2) + ')'
          s.lineWidth = 0.4 + R() * 0.9
          s.beginPath()
          s.arc(cx, cy, r, a0, a0 + len)
          s.stroke()
        }
      }
      for (let i = 0; i < 46; i++) {
        const x = R() * W,
          y = R() * H,
          a = R() * 6.28,
          l = 20 + R() * 90
        s.strokeStyle = 'rgba(255,255,255,' + (0.3 + R() * 0.5).toFixed(2) + ')'
        s.lineWidth = 0.5 + R()
        s.beginPath()
        s.moveTo(x, y)
        s.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l)
        s.stroke()
      }
    }
    function build() {
      const r = box.getBoundingClientRect()
      if (!r.width) return
      dpr = Math.min(devicePixelRatio || 1, 2)
      W = r.width
      H = r.height
      ;[cv, base, sw, tmp].forEach((k) => {
        k.width = Math.round(W * dpr)
        k.height = Math.round(H * dpr)
      })
      const b = base.getContext('2d')
      b.setTransform(dpr, 0, 0, dpr, 0, 0)
      drawScene(b, W, H)
      const s = sw.getContext('2d')
      s.setTransform(dpr, 0, 0, dpr, 0, 0)
      swirls(s)
      render()
    }
    function render() {
      if (!W) return
      const w = cv.width,
        h = cv.height,
        t = tmp.getContext('2d')
      c.globalCompositeOperation = 'source-over'
      c.globalAlpha = 1
      c.clearRect(0, 0, w, h)
      c.drawImage(base, 0, 0)
      const sx = split * w,
        px = lx * w,
        py = ly * h,
        rad = Math.max(150, W * 0.17) * dpr
      c.save()
      c.beginPath()
      c.rect(0, 0, sx, h)
      c.clip()
      c.fillStyle = 'rgba(10,24,40,.3)'
      c.fillRect(0, 0, w, h)
      c.globalAlpha = 0.16
      c.drawImage(sw, 0, 0)
      c.globalAlpha = 1
      t.globalCompositeOperation = 'copy'
      t.drawImage(sw, 0, 0)
      t.globalCompositeOperation = 'destination-in'
      const g = t.createRadialGradient(px, py, 0, px, py, rad)
      g.addColorStop(0, 'rgba(0,0,0,1)')
      g.addColorStop(0.55, 'rgba(0,0,0,.55)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      t.fillStyle = g
      t.fillRect(0, 0, w, h)
      t.globalCompositeOperation = 'source-over'
      c.drawImage(tmp, 0, 0)
      c.restore()
      c.globalCompositeOperation = 'lighter'
      const gl = c.createRadialGradient(px, py, 0, px, py, rad * 1.1)
      gl.addColorStop(0, 'rgba(210,230,255,.2)')
      gl.addColorStop(1, 'rgba(210,230,255,0)')
      c.fillStyle = gl
      c.fillRect(0, 0, w, h)
      c.globalCompositeOperation = 'source-over'
      handle.style.left = split * 100 + '%'
      handle.setAttribute('aria-valuenow', Math.round(split * 100))
    }
    function loop(now) {
      if (!visible || !auto || reduce) {
        raf = 0
        return
      }
      lx = 0.5 + 0.36 * Math.sin(now * 0.0006)
      ly = 0.5 + 0.26 * Math.sin(now * 0.00095 + 1)
      render()
      raf = requestAnimationFrame(loop)
    }
    function kick() {
      if (!raf && visible && auto && !reduce) raf = requestAnimationFrame(loop)
    }
    const io = new IntersectionObserver(
      (es) => {
        visible = es[0].isIntersecting
        kick()
      },
      { threshold: 0.1 }
    )
    io.observe(box)

    const onMove = (e) => {
      if (dragging) return
      const r = box.getBoundingClientRect()
      lx = (e.clientX - r.left) / r.width
      ly = (e.clientY - r.top) / r.height
      auto = false
      render()
    }
    const onLeave = () => {
      if (!dragging) {
        auto = true
        kick()
      }
    }
    const onDown = (e) => {
      dragging = true
      handle.setPointerCapture(e.pointerId)
      e.preventDefault()
    }
    const onHMove = (e) => {
      if (!dragging) return
      const r = box.getBoundingClientRect()
      split = Math.max(0.05, Math.min(0.95, (e.clientX - r.left) / r.width))
      render()
    }
    const end = () => {
      dragging = false
    }
    const onKey = (e) => {
      if (e.key === 'ArrowLeft') split = Math.max(0.05, split - 0.04)
      else if (e.key === 'ArrowRight') split = Math.min(0.95, split + 0.04)
      else return
      e.preventDefault()
      render()
    }
    box.addEventListener('pointermove', onMove)
    box.addEventListener('pointerleave', onLeave)
    handle.addEventListener('pointerdown', onDown)
    handle.addEventListener('pointermove', onHMove)
    handle.addEventListener('pointerup', end)
    handle.addEventListener('pointercancel', end)
    handle.addEventListener('keydown', onKey)

    let rt
    const onResize = () => {
      clearTimeout(rt)
      rt = setTimeout(build, 200)
    }
    addEventListener('resize', onResize)
    build()

    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(rt)
      io.disconnect()
      removeEventListener('resize', onResize)
      box.removeEventListener('pointermove', onMove)
      box.removeEventListener('pointerleave', onLeave)
      handle.removeEventListener('pointerdown', onDown)
      handle.removeEventListener('pointermove', onHMove)
      handle.removeEventListener('pointerup', end)
      handle.removeEventListener('pointercancel', end)
      handle.removeEventListener('keydown', onKey)
    }
  }, [])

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
        <div className="insp-cap">
          <span>Move the light</span>
          <span>Drag the divider, or use the arrow keys on it</span>
        </div>
        <div className="benefits">
          <div className="benefit">
            <h4>High-gloss shine</h4>
            <p>A showroom finish that holds all year round.</p>
          </div>
          <div className="benefit">
            <h4>Chips and scratches</h4>
            <p>Stone chips and everyday scratches land on the film, not the paint.</p>
          </div>
          <div className="benefit">
            <h4>Sun and stains</h4>
            <p>Protection from sun burn and stains, with swirl and water marks kept off.</p>
          </div>
          <div className="benefit">
            <h4>Easy to wash</h4>
            <p>A hydrophobic surface that rinses clean and stays that way.</p>
          </div>
        </div>
      </div>
    </section>
  )
}
