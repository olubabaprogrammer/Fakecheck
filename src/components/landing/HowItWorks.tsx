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
    <section
      aria-labelledby="how-title"
      className="landing-section how-it-works"
    >
      <div className="landing-section__inner how-it-works__inner" data-reveal>
        <div className="how-it-works__header">
          <p className="landing-eyebrow">How it works</p>
          <h2 id="how-title" className="landing-heading">
            Three steps. One clear answer.
          </h2>
        </div>

        <ol className="how-it-works__steps">
          {steps.map((step, index) => (
            <li key={step.title} className="how-it-works__step">
              <p className="how-it-works__number">
                {String(index + 1).padStart(2, "0")}
              </p>
              <h3 className="how-it-works__title">{step.title}</h3>
              <p className="landing-copy how-it-works__body">{step.body}</p>
              {index === steps.length - 1 ? (
                <p className="how-it-works__action">
                  <a
                    href="/report"
                    className="landing-button landing-button--secondary"
                  >
                    Report a fake
                  </a>
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
