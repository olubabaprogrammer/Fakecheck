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
    <section aria-labelledby="catch-title" className="space-y-4">
      <p>Detection</p>
      <h2 id="catch-title">What we catch.</h2>
      <p>
        FakeCheck compares each new scan against earlier scans of the same code.
      </p>
      <p>
        <a href="/verify">Check a code</a>
      </p>

      <ul className="space-y-6">
        {patterns.map((pattern) => (
          <li key={pattern.title} className="space-y-1">
            <h3>{pattern.title}</h3>
            <p>{pattern.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
