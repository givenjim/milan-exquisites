export default function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="foot">
          <span>&copy; 2026 Millan Exquisite Designs. Karen, Nairobi.</span>
          <span>PPF &middot; Drive exquisite.</span>
        </div>
        <details className="notes">
          <summary>Prototype notes (not part of the site)</summary>
          <ul>
            <li>Pricing logic is an assumption: the flyer prices (XPEL 100,000 / Llumar 120,000 / Scotchgard 140,000 / Colored 160,000) are treated as a full-front package on a sedan. Other panels, sizes and the 10% range are illustrative until Millan supplies the real rate card.</li>
            <li>Film descriptions, tags, finishes, process steps, timings and FAQ answers are placeholder copy for review.</li>
            <li>Brand names are set as text. Swap in the official logo files, plus real photography and install video, in the hero and results sections.</li>
            <li>The map is a stylised placeholder. Add the real pin and opening hours.</li>
            <li>The domain on the flyer is millancustomz.com and the logo reads Millan Exquisite Designs. Pick one primary name before launch.</li>
          </ul>
        </details>
      </div>
    </footer>
  )
}
