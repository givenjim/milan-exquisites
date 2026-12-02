export const reduce =
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

export const fmt = (n) => 'KSh ' + Math.round(n).toLocaleString('en-US')
export const r500 = (n) => Math.round(n / 500) * 500

export function rng(a) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16)
  const r = n >> 16,
    g = (n >> 8) & 255,
    b = n & 255
  const k = (v) => Math.max(0, Math.min(255, Math.round(v * f)))
  return 'rgb(' + k(r) + ',' + k(g) + ',' + k(b) + ')'
}

export function drawScene(c, W, H, col) {
  col = col || '#0b2540'
  const g = c.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, shade(col, 0.28))
  g.addColorStop(0.55, shade(col, 0.8))
  g.addColorStop(1, shade(col, 1.3))
  c.fillStyle = g
  c.fillRect(0, 0, W, H)
  function streak(x1, y1, cx, cy, x2, y2, w, a, rgb) {
    const gr = c.createLinearGradient(x1, y1, x2, y2)
    gr.addColorStop(0, 'rgba(' + rgb + ',0)')
    gr.addColorStop(0.35, 'rgba(' + rgb + ',' + a + ')')
    gr.addColorStop(0.7, 'rgba(' + rgb + ',' + a * 0.8 + ')')
    gr.addColorStop(1, 'rgba(' + rgb + ',0)')
    c.save()
    c.lineCap = 'round'
    c.strokeStyle = gr
    c.lineWidth = w
    c.shadowColor = 'rgba(' + rgb + ',' + a + ')'
    c.shadowBlur = w * 1.2
    c.beginPath()
    c.moveTo(x1, y1)
    c.quadraticCurveTo(cx, cy, x2, y2)
    c.stroke()
    c.restore()
  }
  streak(-0.1 * W, 0.78 * H, 0.45 * W, 0.36 * H, 1.1 * W, 0.5 * H, H * 0.075, 0.5, '190,220,255')
  streak(-0.1 * W, 0.97 * H, 0.5 * W, 0.62 * H, 1.1 * W, 0.76 * H, H * 0.03, 0.34, '170,205,245')
  streak(0, 0.12 * H, 0.55 * W, 0.0, W, 0.2 * H, H * 0.022, 0.26, '200,225,255')
  streak(0.3 * W, 0.92 * H, 0.7 * W, 0.58 * H, 1.1 * W, 0.66 * H, H * 0.012, 0.7, '232,50,60')
  const rg = c.createRadialGradient(0.78 * W, 0.35 * H, 0, 0.78 * W, 0.35 * H, 0.5 * W)
  rg.addColorStop(0, 'rgba(60,120,190,.26)')
  rg.addColorStop(1, 'rgba(60,120,190,0)')
  c.fillStyle = rg
  c.fillRect(0, 0, W, H)
}

export function beads(c, W, H, n, seed) {
  const R = rng(seed)
  for (let i = 0; i < n; i++) {
    const x = R() * W,
      y = R() * H,
      r = 2 + Math.pow(R(), 2.4) * 13
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r)
    g.addColorStop(0, 'rgba(255,255,255,.55)')
    g.addColorStop(0.45, 'rgba(200,225,255,.08)')
    g.addColorStop(1, 'rgba(0,0,0,.35)')
    c.fillStyle = g
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
    c.strokeStyle = 'rgba(255,255,255,.4)'
    c.lineWidth = 0.8
    c.beginPath()
    c.arc(x, y, Math.max(0.5, r - 0.5), 0, Math.PI * 2)
    c.stroke()
  }
}
