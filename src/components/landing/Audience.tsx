export function Audience() {
  return (
    <section
      aria-labelledby="audience-title"
      className="landing-section audience"
    >
      <div className="landing-section__inner audience__inner" data-reveal>
        <div className="audience__header">
          <p className="landing-eyebrow">Access</p>
          <h2 id="audience-title" className="landing-heading">
            For brands and regulators.
          </h2>
        </div>

        <div className="audience__halves">
          <article className="audience__half">
            <p className="landing-eyebrow">For brands</p>
            <h3 className="audience__title">Put a code on every unit.</h3>
            <p className="landing-copy audience__body">
              Generate batch codes, track where products are scanned, and spot
              clones early.
            </p>
            <ul className="audience__actions">
              <li>
                <a
                  href="/signup"
                  className="landing-button landing-button--primary"
                >
                  Create brand account
                </a>
              </li>
              <li>
                <a
                  href="/login"
                  className="landing-button landing-button--secondary"
                >
                  Log in
                </a>
              </li>
              <li>
                <a
                  href="/brand"
                  className="landing-button landing-button--secondary"
                >
                  Manage batches
                </a>
              </li>
              <li>
                <a
                  href="/brand/dashboard"
                  className="landing-button landing-button--secondary"
                >
                  Brand dashboard
                </a>
              </li>
            </ul>
          </article>

          <article className="audience__half">
            <p className="landing-eyebrow">For regulators</p>
            <h3 className="audience__title">
              See the pattern across brands.
            </h3>
            <p className="landing-copy audience__body">
              Review hotspots by state, category breakdowns, open flags and
              buyer reports in one place.
            </p>
            <ul className="audience__actions">
              <li>
                <a
                  href="/login"
                  className="landing-button landing-button--primary"
                >
                  Regulator log in
                </a>
              </li>
              <li>
                <a
                  href="/regulator"
                  className="landing-button landing-button--secondary"
                >
                  Regulator view
                </a>
              </li>
            </ul>
          </article>
        </div>

        <div className="audience__demo">
          <p className="landing-eyebrow audience__demo-label">
            Demo login emails
          </p>
          <p className="audience__demo-emails">
            Brand: <span>brand@demo.test</span> · Regulator:{" "}
            <span>regulator@demo.test</span>
          </p>
        </div>
      </div>
    </section>
  );
}
