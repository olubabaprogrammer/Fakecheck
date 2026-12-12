import Image from "next/image";

import { HeroVerifyForm } from "./HeroVerifyForm";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="hero">
      <div className="hero__media">
        <Image
          src="/media/hero.jpeg"
          alt="Customer checking a medicine pack with a phone"
          fill
          preload
          sizes="100vw"
        />
      </div>

      <div className="hero__wash" aria-hidden />
      <div className="hero__bottom" aria-hidden />
      <div className="hero__vignette" aria-hidden />
      <div className="hero__grain" aria-hidden />

      <div className="hero__content">
        <div className="hero__title-block">
          <p className="hero__eyebrow">Buyer protection · Nigeria</p>
          <h1 id="hero-title" className="hero__title">
            <span>Is it real?</span> <span>Check first.</span>
          </h1>
        </div>

        <p className="hero__lead">
          Check a code in seconds. Know before you buy. FakeCheck shows whether a
          pack has been scanned before, where, and if the pattern looks like a
          clone.
        </p>

        <div className="hero__form">
          <HeroVerifyForm />

          <ul className="hero__links">
            <li>
              <a href="/verify">Open full verify page</a>
            </li>
            <li>
              <a href="/demo">Interactive Demo</a>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
