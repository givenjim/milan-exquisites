import { useEffect, useRef } from 'react'
import { FILMS, COLORS } from '../data.js'
import { fmt, drawScene, beads } from '../lib/draw.js'
import Swatches from './Swatches.jsx'

export default function FilmSection({ state, set, go }) {
  const slabRef = useRef(null)
  const f = FILMS[state.film]

  useEffect(() => {
    const cv = slabRef.current
    function drawSlab() {
      const r = cv.getBoundingClientRect()
      if (!r.width) return
      const dpr = Math.min(devicePixelRatio || 1, 2)
      cv.width = Math.round(r.width * dpr)
      cv.height = Math.round(r.height * dpr)
      const c = cv.getContext('2d')
      c.setTransform(dpr, 0, 0, dpr, 0, 0)
      drawScene(c, r.width, r.height, state.film === 'colored' ? COLORS[state.color].c : '#0b2540')
      beads(c, r.width, r.height, Math.round(r.width / 7), 7)
    }
    drawSlab()
    let t
    const onResize = () => {
      clearTimeout(t)
      t = setTimeout(drawSlab, 150)
    }
    addEventListener('resize', onResize)
    return () => {
      clearTimeout(t)
      removeEventListener('resize', onResize)
    }
  }, [state.film, state.color])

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
          <div className="film-list" id="filmList">
            {Object.keys(FILMS).map((k, i) => (
              <button
                key={k}
                type="button"
                className="film-row"
                aria-pressed={String(k === state.film)}
                onClick={() => set({ film: k })}
              >
                <span className="n">0{i + 1}</span>
                <span className="nm">{FILMS[k].name}</span>
                <span className="pr">{fmt(FILMS[k].base)}</span>
              </button>
            ))}
          </div>
          <div className="film-panel glass">
            <div className="slab">
              <canvas id="slab" ref={slabRef} aria-hidden="true"></canvas>
              <span className="slab-tag">
                {state.film === 'colored' ? COLORS[state.color].n + ' under film' : 'Water beads on protected paint'}
              </span>
            </div>
            <div className="film-info">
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
