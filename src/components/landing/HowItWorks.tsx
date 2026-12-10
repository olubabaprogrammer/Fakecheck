const steps = [
  {
    title: "Scan or type the code",
    body: "Use the QR on the pack, or type the letters and numbers printed under the scratch panel.",
  },
  {
    title: "Get an instant verdict",
    body: "See whether the code is genuine, suspicious or not found, along with its scan history.",
  },
  {
    title: "Report fakes",
    body: "Send the shop name, state and code to a regulator in one short form.",
  },
];

export function HowItWorks() {
  return (
    <section aria-labelledby="how-title" className="space-y-4">
      <p>How it works</p>
      <h2 id="how-title">Three steps. One clear answer.</h2>

      <ol className="space-y-6">
        {steps.map((step, index) => (
          <li key={step.title} className="space-y-1">
            <p>{String(index + 1).padStart(2, "0")}</p>
            <h3>{step.title}</h3>
            <p>{step.body}</p>
            {index === steps.length - 1 ? (
              <p>
                <a href="/report">Report a fake</a>
              </p>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
