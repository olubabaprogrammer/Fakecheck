export function Audience() {
  return (
    <section aria-labelledby="audience-title" className="space-y-6">
      <p>Access</p>
      <h2 id="audience-title">For brands and regulators.</h2>

      <div className="space-y-8">
        <article className="space-y-3">
          <p>For brands</p>
          <h3>Put a code on every unit.</h3>
          <p>
            Generate batch codes, track where products are scanned, and spot
            clones early.
          </p>
          <ul className="space-y-1">
            <li>
              <a href="/signup">Create brand account</a>
            </li>
            <li>
              <a href="/login">Log in</a>
            </li>
            <li>
              <a href="/brand">Manage batches</a>
            </li>
            <li>
              <a href="/brand/dashboard">Brand dashboard</a>
            </li>
          </ul>
        </article>

        <article className="space-y-3">
          <p>For regulators</p>
          <h3>See the pattern across brands.</h3>
          <p>
            Review hotspots by state, category breakdowns, open flags and buyer
            reports in one place.
          </p>
          <ul className="space-y-1">
            <li>
              <a href="/login">Regulator log in</a>
            </li>
            <li>
              <a href="/regulator">Regulator view</a>
            </li>
          </ul>
        </article>
      </div>

      <div className="space-y-2">
        <p>Demo login emails</p>
        <p>
          Brand: <span>brand@demo.test</span> · Regulator:{" "}
          <span>regulator@demo.test</span>
        </p>
      </div>
    </section>
  );
}
