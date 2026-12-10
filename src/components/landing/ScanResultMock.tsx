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
    <section aria-label="Sample verdict" className="space-y-4">
      <h2>Sample verdict</h2>
      <p>7K2M9Q4P8X</p>

      <ul className="space-y-6">
        {states.map((state) => (
          <li key={state.key} className="space-y-1">
            <p>{state.label}</p>
            <h3>{state.title}</h3>
            <p>{state.body}</p>
            <p>Product code</p>
            <p>7K2M9Q4P8X</p>
            <p>{state.meta}</p>
            <p>{state.note}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
