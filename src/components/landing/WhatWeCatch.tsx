const patterns = [
  {
    title: "Cloned codes",
    body: "The same code turns up on more than one device. One pack, two buyers — one of them is holding a copy.",
  },
  {
    title: "Wrong region",
    body: "A code appears outside the state the batch was produced for. That raises a warning even when the code is real.",
  },
  {
    title: "Repeat scans from different devices",
    body: "One code scanned across multiple phones in a short window. After three devices, the code is burned.",
  },
  {
    title: "Unknown codes",
    body: "The code does not match any batch. It may be a typo, or the pack may be counterfeit.",
  },
];

export function WhatWeCatch() {
  return (
    <section
      aria-labelledby="catch-title"
      className="landing-section what-we-catch"
    >
      <div className="landing-section__inner what-we-catch__inner" data-reveal>
        <div className="what-we-catch__intro">
          <p className="landing-eyebrow">Detection</p>
          <h2 id="catch-title" className="landing-heading">
            What we catch.
          </h2>
          <p className="landing-copy what-we-catch__description">
            FakeCheck compares each new scan against earlier scans of the same
            code.
          </p>
          <p className="what-we-catch__action">
            <a
              href="/verify"
              className="landing-button landing-button--primary"
            >
              Check a code
            </a>
          </p>
        </div>

        <ul className="what-we-catch__grid">
          {patterns.map((pattern) => (
            <li key={pattern.title} className="what-we-catch__item">
              <h3 className="what-we-catch__title">{pattern.title}</h3>
              <p className="landing-copy what-we-catch__body">{pattern.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
