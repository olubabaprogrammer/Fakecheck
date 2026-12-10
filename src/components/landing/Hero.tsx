import { HeroVerifyForm } from "./HeroVerifyForm";
import { ScanResultMock } from "./ScanResultMock";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="space-y-4">
      <p>Buyer protection · Nigeria</p>

      <h1 id="hero-title">
        <span>Is it real?</span> <span>Check first.</span>
      </h1>

      <p>
        Check a code in seconds. Know before you buy. FakeCheck shows whether a
        pack has been scanned before, where, and if the pattern looks like a
        clone.
      </p>

      <HeroVerifyForm />

      <ul className="space-y-1">
        <li>
          <a href="/verify">Open full verify page</a>
        </li>
        <li>
          <a href="/demo">Interactive Demo</a>
        </li>
      </ul>

      <ScanResultMock />
    </section>
  );
}
