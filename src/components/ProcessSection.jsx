const STEPS = [
  ['Inspect', 'We check your paint under light, note existing marks and agree the coverage.'],
  ['Prepare', 'Wash, decontaminate and correct, so the film bonds to clean paint.'],
  ['Apply', 'Film is cut to your panels and applied wet, squeegeed edge to edge.'],
  ['Cure', 'Edges settle and moisture clears. We check every panel again.'],
  ['Hand over', 'Care guide, warranty paperwork and first-wash advice.'],
]

const FAQ = [
  ['What is paint protection film?', 'An ultra-clear, hydrophobic film applied over your paint. It takes the stone chips, scratches and stains so your paint does not.'],
  ['What does the 8-year warranty cover?', 'Film performance for eight years from the day of install. Full terms will be set out here once Millan confirms the wording.'],
  ['How long will my car be with you?', 'A full-front package usually takes a day or two. A full-body install takes longer. We confirm the timing when you book.'],
  ['Can I get a price before I visit?', 'Yes. Use the quote builder above. It gives you an estimate for your car size, film and panels, and we confirm the final figure after inspection.'],
]

export default function ProcessSection() {
  return (
    <section className="sec" id="process" style={{ paddingTop: 30 }}>
      <div className="wrap">
        <div className="sec-head">
          <p className="eyebrow">
            <i></i>Process
          </p>
          <h2 className="h2 display">
            How a car
            <br />
            leaves Millan.
          </h2>
        </div>
        <div className="steps">
          {STEPS.map(([h, p], i) => (
            <div className="pstep" key={h}>
              <div className="dot">0{i + 1}</div>
              <div>
                <h4>{h}</h4>
                <p>{p}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="faq">
          <div>
            <p className="eyebrow">
              <i></i>Questions
            </p>
            <h3 className="h2 display" style={{ fontSize: 'clamp(28px,3.6vw,48px)', marginTop: 20 }}>
              Before you book.
            </h3>
          </div>
          <div>
            {FAQ.map(([q, a], i) => (
              <details key={q} open={i === 0 ? true : undefined}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
