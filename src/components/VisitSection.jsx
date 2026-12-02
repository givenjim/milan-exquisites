import { PHONE_WA } from '../data.js'

export default function VisitSection({ go }) {
  return (
    <section className="sec" id="visit" style={{ paddingTop: 20 }}>
      <div className="wrap">
        <div className="visit">
          <div className="visit-card glass">
            <p className="eyebrow">
              <i></i>Visit the studio
            </p>
            <h3 className="display">
              Karen,
              <br />
              Nairobi.
            </h3>
            <div className="rows">
              <div className="row">
                <span>Call</span>
                <a href="tel:0795557083">0795 557 083</a>
              </div>
              <div className="row">
                <span>Web</span>
                <a href="#top" onClick={(e) => go(e, 'top')}>
                  www.millancustomz.com
                </a>
              </div>
              <div className="row">
                <span>Instagram</span>
                <a href="https://www.instagram.com/millanautocustoms" target="_blank" rel="noopener noreferrer">
                  millanautocustoms
                </a>
              </div>
              <div className="row">
                <span>TikTok</span>
                <a href="https://www.tiktok.com/@millancustomz" target="_blank" rel="noopener noreferrer">
                  millancustomz
                </a>
              </div>
            </div>
            <div className="cta">
              <a className="btn btn-red" href={PHONE_WA} target="_blank" rel="noopener noreferrer">
                Message on WhatsApp
              </a>
              <a
                className="btn btn-ghost"
                href="https://www.google.com/maps/search/?api=1&query=Millan+Exquisite+Designs+Karen+Nairobi"
                target="_blank"
                rel="noopener noreferrer"
              >
                Open in Maps
              </a>
            </div>
          </div>
          <div className="map" aria-hidden="true">
            <svg viewBox="0 0 600 440" preserveAspectRatio="xMidYMid slice">
              <defs>
                <pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M40 0H0V40" fill="none" stroke="rgba(180,212,242,.07)" />
                </pattern>
              </defs>
              <rect width="600" height="440" fill="url(#g)" />
              <g fill="none" stroke="rgba(180,212,242,.22)" strokeWidth="2" strokeLinecap="round">
                <path d="M-20 330C120 300 200 250 300 230S500 150 640 90" />
                <path d="M120 -20C150 120 240 180 300 230S380 380 420 460" />
                <path d="M-20 120C100 140 200 120 300 230" strokeWidth="1.2" />
                <path d="M300 230C400 260 520 300 640 380" strokeWidth="1.2" />
              </g>
              <g transform="translate(300 230)">
                <circle className="pulse" r="150" fill="none" stroke="#a8cdf2" strokeWidth="1.2" />
                <circle className="pulse p2" r="150" fill="none" stroke="#a8cdf2" strokeWidth="1.2" />
                <circle r="9" fill="#e8323c" />
                <circle r="22" fill="#e8323c" opacity=".22" />
              </g>
            </svg>
            <span className="map-lab">Karen &middot; exact pin to be added with the map embed</span>
          </div>
        </div>
        <div className="finale">
          <p className="eyebrow">
            <i></i>Ready when you are
          </p>
          <h2 className="display">
            Drive exquisite<b>.</b>
          </h2>
          <div className="cta">
            <a className="btn btn-red" href="#quote" onClick={(e) => go(e, 'quote')}>
              Build my quote
            </a>
            <a className="btn btn-ghost" href={PHONE_WA} target="_blank" rel="noopener noreferrer">
              Talk to us
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
