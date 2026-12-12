import Image from "next/image";

import { HeroVerifyForm } from "./HeroVerifyForm";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="hero">
      <div className="stage__atmosphere" aria-hidden />

      <div className="stage-product" data-stage-product aria-hidden>
        <Image
          src="/media/product.jpeg"
          alt=""
          fill
          sizes="(max-width: 700px) 125vw, 88vw"
          className="stage-product__image"
          data-product-image="product"
        />
        <Image
          src="/media/exploded.jpeg"
          alt=""
          fill
          loading="eager"
          sizes="(max-width: 700px) 125vw, 88vw"
          className="stage-product__image"
          data-product-image="exploded"
        />
      </div>

      <div className="hero__portrait" data-stage-portrait>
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
      </div>

      <div className="hero__vignette" aria-hidden />
      <div className="hero__grain" aria-hidden />

      <div className="hero__content">
        <div className="hero__title-block">
          <p className="hero__eyebrow">Buyer protection · Nigeria</p>
          <h1 id="hero-title" className="hero__title">
            <span className="hero__line">
              <span className="hero__line-inner" data-stage-line>
                Is it real?
              </span>
            </span>{" "}
            <span className="hero__line">
              <span className="hero__line-inner" data-stage-line>
                Check first.
              </span>
            </span>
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
