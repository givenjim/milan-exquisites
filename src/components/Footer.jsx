import { useEffect, useRef, useState } from 'react'
import { PHONE_WA } from '../data.js'

const LINKS = [
  ['film', 'The film'],
  ['quote', 'Build a quote'],
  ['work', 'Results'],
  ['process', 'Process'],
  ['visit', 'Visit'],
]

function nairobiTime() {
  try {
    return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Nairobi' }).format(new Date())
  } catch (e) {
    return ''
  }
}

export default function Footer({ go }) {
  const [time, setTime] = useState(nairobiTime())
  const mark = useRef(null)
  useEffect(() => {
    const t = setInterval(() => setTime(nairobiTime()), 20000)
    return () => clearInterval(t)
  }, [])

  const move = (e) => {
    const m = mark.current
    if (!m) return
    const r = m.getBoundingClientRect()
    const f = (e.clientX - r.left) / r.width
    m.classList.add('hot')
    m.style.setProperty('--fp', ((f - 0.19) / 0.62) * 100 + '%')
  }
  const leave = () => mark.current && mark.current.classList.remove('hot')

  return (
    <footer className="ft">
      <div className="wrap ft-grid">
        <div className="ft-brand">
          <img className="foot-logo" src="/logo.png" alt="Millan Exquisite Designs" />
          <p>Paint protection film, fitted the way it should be. Clear, patient, exquisite.</p>
          <span className="ft-live">
            <i></i>Karen, Nairobi{time && <> &middot; {time} EAT</>}
          </span>
        </div>

        <nav className="ft-col" aria-label="Footer">
          <h4>Explore</h4>
          {LINKS.map(([id, l]) => (
            <a key={id} href={'#' + id} onClick={(e) => go(e, id)}>
              <span>{l}</span>
            </a>
          ))}
        </nav>

        <div className="ft-col">
          <h4>Say hello</h4>
          <a href="tel:0795557083"><span>0795 557 083</span></a>
          <a href={PHONE_WA} target="_blank" rel="noopener noreferrer"><span>WhatsApp</span></a>
          <a href="https://www.instagram.com/millanautocustoms" target="_blank" rel="noopener noreferrer"><span>Instagram</span></a>
          <a href="https://www.tiktok.com/@millancustomz" target="_blank" rel="noopener noreferrer"><span>TikTok</span></a>
        </div>

        <div className="ft-top">
          <button type="button" className="ft-up" onClick={(e) => go(e, 'top')} aria-label="Back to top">
            <svg viewBox="0 0 44 44" aria-hidden="true">
              <circle cx="22" cy="22" r="20" className="bg" />
              <circle cx="22" cy="22" r="20" className="fg" />
              <path d="M22 29V15M15 21l7-7 7 7" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <small>Back to top</small>
        </div>
      </div>

      <div className="ft-mark" ref={mark} onPointerMove={move} onPointerLeave={leave} aria-hidden="true">
        <span className="base">MILLAN</span>
        <span className="fill">MILLAN</span>
      </div>

      <div className="wrap foot">
        <span>&copy; 2026 Millan Exquisite Designs. Karen, Nairobi.</span>
        <span>PPF &middot; Drive exquisite.</span>
      </div>
    </footer>
  )
}
