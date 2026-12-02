import { COLORS } from '../data.js'

export default function Swatches({ state, set, showName, style }) {
  const on = state.film === 'colored'
  return (
    <div className="swatches" hidden={!on} style={style}>
      {COLORS.map((c, i) => (
        <button
          key={c.n}
          type="button"
          className="sw"
          style={{ background: c.c }}
          aria-label={c.n}
          aria-pressed={String(i === state.color)}
          onClick={() => set({ color: i })}
        />
      ))}
      {showName && <span className="sw-name">{COLORS[state.color].n}</span>}
    </div>
  )
}
