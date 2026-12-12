const states = [
  {
    key: "GENUINE",
    label: "GENUINE",
    title: "First scan. Looks real.",
    body: "This code has only been scanned on this device.",
    meta: "Lagos · Demo Water 50cl",
    note: "A genuine result proves scan history, not pack contents.",
  },
  {
    key: "SUSPICIOUS",
    label: "SUSPICIOUS",
    title: "Scanned on another device.",
    body: "This code is already claimed, and a second phone has scanned it.",
    meta: "Abuja · Demo Water 50cl",
    note: "Treat the pack as a possible clone until verified.",
  },
  {
    key: "NOT_FOUND",
    label: "NOT FOUND",
    title: "No product matches.",
    body: "This code is not in any batch on FakeCheck.",
    meta: "Unknown code",
    note: "Check spelling, or report the pack to a regulator.",
  },
] as const;

export function ScanResultMock() {
  return (
    <section
      aria-label="Sample verdict"
      className="landing-section scan-verdict"
    >
      <div
        className="landing-section__inner scan-verdict__inner"
        data-reveal
      >
        <div className="scan-verdict__header">
          <h2 className="landing-heading scan-verdict__heading">
            Sample verdict
          </h2>
          <p className="scan-verdict__sample-code">7K2M9Q4P8X</p>
        </div>

        <ul className="scan-verdict__states">
          {states.map((state) => (
            <li
              key={state.key}
              className={`scan-verdict__state scan-verdict__state--${state.key
                .toLowerCase()
                .replace("_", "-")}`}
            >
              <p className="scan-verdict__status">{state.label}</p>
              <h3 className="scan-verdict__title">{state.title}</h3>
              <p className="scan-verdict__body">{state.body}</p>
              <p className="scan-verdict__code-label">Product code</p>
              <p className="scan-verdict__code">7K2M9Q4P8X</p>
              <p className="scan-verdict__meta">{state.meta}</p>
              <p className="scan-verdict__note">{state.note}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
