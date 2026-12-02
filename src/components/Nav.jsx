export default function Nav({ go, active }) {
  const link = (id, label) => (
    <a href={'#' + id} onClick={(e) => go(e, id)} className={active === id ? 'active' : ''} aria-current={active === id ? 'true' : undefined}>
      {label}
    </a>
  )
  return (
    <nav className="nav" aria-label="Main">
      <div className="wrap nav-in">
        <a className="logo" href="#top" onClick={(e) => go(e, 'top')} aria-label="Millan Exquisite Designs">
          <span className="logo-word display">Millan</span>
          <span className="logo-stripe" aria-hidden="true">
            <i></i>
            <i></i>
            <i></i>
            <b></b>
          </span>
          <span className="logo-sub">Exquisite Designs</span>
        </a>
        <div className="nav-links">
          {link('film', 'The film')}
          {link('quote', 'Quote')}
          {link('work', 'Results')}
          {link('process', 'Process')}
          {link('visit', 'Visit')}
        </div>
        <a className="btn btn-red btn-sm" href="#quote" onClick={(e) => go(e, 'quote')}>
          Get a quote
        </a>
      </div>
    </nav>
  )
}
