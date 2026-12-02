import { useEffect, useRef, useState } from 'react'
import { FILMS, COLORS, SIZES, PANELS, PRESETS, PAINT_DEFAULT, PHONE_WA } from '../data.js'
import { fmt, r500, reduce } from '../lib/draw.js'
import Swatches from './Swatches.jsx'

const BODY_D =
  'M150 36C204 36 228 62 229 106L231 205C232 262 232 322 230 372L228 440C227 492 206 526 150 538C94 526 73 492 72 440L70 372C68 322 68 262 69 205L71 106C72 62 96 36 150 36Z'
const MIRROR = 'matrix(-1 0 0 1 300 0)'
const MIR_D = 'M76 232C66 226 52 228 46 236C44 242 52 248 64 247L76 244Z'
const ZONES = [
  ['bumperF', 'M0 0H300V92H0Z'],
  ['hood', 'M108 92H192L196 210H104Z'],
  ['fenders', 'M0 92H108L104 210H0Z', true],
  ['doors', 'M0 210H104V362H0Z', true],
  ['roof', 'M104 262H196V354H104Z'],
  ['quarters', 'M0 362H104V470H0Z', true],
  ['boot', 'M104 406H196V470H104Z'],
  ['bumperR', 'M0 470H300V600H0Z'],
]
// Build the flat list of clickable shapes, in the same order as the original.
const SHAPES = []
ZONES.forEach(([g, d, m]) => {
  SHAPES.push({ g, d, mir: false, clip: true })
  if (m) SHAPES.push({ g, d, mir: true, clip: true })
})
SHAPES.push({ g: 'mirrors', d: MIR_D, mir: false, clip: false })
SHAPES.push({ g: 'mirrors', d: MIR_D, mir: true, clip: false })

export default function QuoteSection({ state, set }) {
  const [hover, setHover] = useState(null)
  const sel = state.panels
  const f = FILMS[state.film]
  const s = SIZES[state.size]

  const toggle = (k) => {
    const n = new Set(sel)
    n.has(k) ? n.delete(k) : n.add(k)
    set({ panels: n })
  }
  const price = (k) => r500(PANELS[k].w * f.base * s.m)

  const keys = Object.keys(PANELS).filter((k) => sel.has(k))
  const items = keys.map((k) => ({ k, label: PANELS[k].label, p: price(k) }))
  const total = items.reduce((a, b) => a + b.p, 0)
  const high = r500(total * 1.1)

  // animated total
  const [shown, setShown] = useState(total)
  const shownRef = useRef(total)
  const firstRef = useRef(true)
  useEffect(() => {
    if (firstRef.current || reduce) {
      firstRef.current = false
      shownRef.current = total
      setShown(total)
      return
    }
    const from = shownRef.current,
      t0 = performance.now()
    let raf
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 450),
        e = 1 - Math.pow(1 - k, 3)
      const v = from + (total - from) * e
      shownRef.current = v
      if (k < 1) {
        setShown(Math.round(v / 500) * 500)
        raf = requestAnimationFrame(step)
      } else {
        shownRef.current = total
        setShown(total)
      }
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [total])

  const n = sel.size
  const capL = hover ? PANELS[hover].label : n ? n + (n === 1 ? ' panel selected' : ' panels selected') : 'No panels selected'
  const capR = hover ? (sel.has(hover) ? 'Selected · ' : 'Tap to add · ') + fmt(price(hover)) : 'Tap a panel to add or remove'

  const col = state.film === 'colored' ? ' (' + COLORS[state.color].n + ')' : ''
  const msg =
    'Hi Millan, I would like a PPF quote.\nCar size: ' +
    s.label +
    '\nFilm: ' +
    f.name +
    col +
    '\nPanels: ' +
    (keys.map((k) => PANELS[k].label).join(', ') || 'to be discussed') +
    (total ? '\nEstimate: ' + fmt(total) + ' to ' + fmt(high) : '')
  const waHref = PHONE_WA + '?text=' + encodeURIComponent(msg)

  const stageStyle = { '--paint': state.film === 'colored' ? COLORS[state.color].c : PAINT_DEFAULT }

  return (
    <section className="sec" id="quote" style={{ paddingTop: 20 }}>
      <div className="wrap">
        <div className="sec-head">
          <p className="eyebrow">
            <i></i>Quote builder
          </p>
          <h2 className="h2 display">
            Tap the panels
            <br />
            you want covered.
          </h2>
          <p className="sec-copy">
            Choose your car size and film, then select panels on the car. The estimate updates as you go, and you can send it to us on WhatsApp in one tap.
          </p>
        </div>
        <div className="quote-grid">
          <div className="stage" id="stage" style={stageStyle}>
            <span className="orient top">Front</span>
            <div className="stage-in">
              <svg id="car" viewBox="0 0 300 600" role="img" aria-label="Top view of a car. Panels are selected with the list on the right.">
                <defs>
                  <clipPath id="body">
                    <path d={BODY_D} />
                  </clipPath>
                  <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#a8cdf2" stopOpacity=".34" />
                    <stop offset=".38" stopColor="#a8cdf2" stopOpacity=".12" />
                    <stop offset=".5" stopColor="#e6f3ff" stopOpacity=".46" />
                    <stop offset=".62" stopColor="#a8cdf2" stopOpacity=".1" />
                    <stop offset="1" stopColor="#a8cdf2" stopOpacity=".28" />
                  </linearGradient>
                  <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#0a1b2d" />
                    <stop offset="1" stopColor="#14304c" />
                  </linearGradient>
                  <filter id="soft" x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur stdDeviation="9" />
                  </filter>
                  <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur stdDeviation="2.4" />
                  </filter>
                </defs>
                <g transform="translate(150 0) scale(1.22 1) translate(-150 0)">
                  <ellipse cx="150" cy="560" rx="105" ry="16" fill="#000" opacity=".55" filter="url(#soft)" />
                  <g fill="#02070c">
                    <rect x="56" y="116" width="20" height="62" rx="7" />
                    <rect x="224" y="116" width="20" height="62" rx="7" />
                    <rect x="56" y="398" width="20" height="66" rx="7" />
                    <rect x="224" y="398" width="20" height="66" rx="7" />
                  </g>
                  <path d={BODY_D} fill="#050d16" />
                  <g id="zones">
                    {SHAPES.map((sh, i) => (
                      <path
                        key={i}
                        d={sh.d}
                        className={'zone' + (hover === sh.g ? ' hov' : '')}
                        data-g={sh.g}
                        aria-hidden="true"
                        clipPath={sh.clip ? 'url(#body)' : undefined}
                        transform={sh.mir ? MIRROR : undefined}
                        onClick={() => toggle(sh.g)}
                        onPointerEnter={() => setHover(sh.g)}
                        onPointerLeave={() => setHover(null)}
                      />
                    ))}
                  </g>
                  <g id="films">
                    {SHAPES.map((sh, i) => (
                      <path
                        key={i}
                        d={sh.d}
                        className={'film' + (sel.has(sh.g) ? ' on' : '')}
                        data-g={sh.g}
                        aria-hidden="true"
                        clipPath={sh.clip ? 'url(#body)' : undefined}
                        transform={sh.mir ? MIRROR : undefined}
                      />
                    ))}
                  </g>
                  <path d="M106 214H194L189 260H111Z" fill="url(#glass)" pointerEvents="none" />
                  <path d="M110 358H190L194 402H106Z" fill="url(#glass)" pointerEvents="none" />
                  <g pointerEvents="none">
                    <path d="M78 104C84 94 100 90 116 90L114 97C102 98 90 100 82 110Z" fill="#dff0ff" filter="url(#glow)" />
                    <path d="M78 104C84 94 100 90 116 90L114 97C102 98 90 100 82 110Z" fill="#fff" />
                    <path d="M78 104C84 94 100 90 116 90L114 97C102 98 90 100 82 110Z" fill="#fff" transform="matrix(-1 0 0 1 300 0)" />
                    <path d="M222 104C216 94 200 90 184 90L186 97C198 98 210 100 218 110Z" fill="#dff0ff" filter="url(#glow)" />
                    <path d="M80 478C92 484 108 486 124 484L124 478C110 480 96 478 84 470Z" fill="#e8323c" />
                    <path d="M80 478C92 484 108 486 124 484L124 478C110 480 96 478 84 470Z" fill="#e8323c" transform="matrix(-1 0 0 1 300 0)" />
                  </g>
                  <path d={BODY_D} fill="none" stroke="rgba(190,225,255,.5)" strokeWidth="1.2" vectorEffect="non-scaling-stroke" pointerEvents="none" />
                </g>
              </svg>
            </div>
            <span className="orient bot">Rear</span>
            <p className="carcap">
              <span>{capL}</span>
              <span>{capR}</span>
            </p>
          </div>

          <div className="ctrl">
            <fieldset className="step">
              <legend>
                <b>01</b> Car size
              </legend>
              <div className="seg" id="sizes">
                {Object.keys(SIZES).map((k) => (
                  <button key={k} type="button" className="opt" aria-pressed={String(k === state.size)} onClick={() => set({ size: k })}>
                    <strong>{SIZES[k].label}</strong>
                    <small>{SIZES[k].ex}</small>
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="step">
              <legend>
                <b>02</b> Film
              </legend>
              <div className="films4" id="films4">
                {Object.keys(FILMS).map((k) => (
                  <button key={k} type="button" className="opt" aria-pressed={String(k === state.film)} onClick={() => set({ film: k })}>
                    <strong>{FILMS[k].name}</strong>
                    <small>from {fmt(FILMS[k].base)}</small>
                  </button>
                ))}
              </div>
              <Swatches state={state} set={set} showName style={{ marginTop: 16 }} />
            </fieldset>
            <fieldset className="step">
              <legend>
                <b>03</b> Coverage
              </legend>
              <div className="presets" id="presets">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="preset"
                    aria-pressed={String(p.keys.length === keys.length && p.keys.every((k) => sel.has(k)))}
                    onClick={() => set({ panels: new Set(p.keys) })}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="chips" id="chips">
                {Object.keys(PANELS).map((k) => (
                  <button
                    key={k}
                    type="button"
                    className="chip"
                    aria-pressed={String(sel.has(k))}
                    onClick={() => toggle(k)}
                    onPointerEnter={() => setHover(k)}
                    onPointerLeave={() => setHover(null)}
                  >
                    {PANELS[k].label}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="ledger glass">
              <div className="ledger-head">
                <span>Your estimate</span>
                <span>{keys.length} of 9 panels</span>
              </div>
              <ul id="lines">
                {items.length ? (
                  items.map((i) => (
                    <li key={i.k}>
                      <span>{i.label}</span>
                      <span>{fmt(i.p)}</span>
                    </li>
                  ))
                ) : (
                  <li className="empty">Select a panel on the car to start your estimate.</li>
                )}
              </ul>
              <div className="total">
                <span className="lab">Total estimate</span>
                <strong>{fmt(shown)}</strong>
                <small>{total ? 'Usually up to ' + fmt(high) + ' once we inspect the car.' : ''}</small>
              </div>
              <div className="ledger-cta">
                <a className="btn btn-red" href={waHref} target="_blank" rel="noopener noreferrer">
                  Send to WhatsApp
                </a>
                <a className="btn btn-ghost" href="tel:0795557083">
                  Call 0795 557 083
                </a>
              </div>
              <p className="fine">Estimates are a guide. We confirm the final price after inspecting your car.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
