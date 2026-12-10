import Link from "next/link";

import { HeroVerifyForm } from "./HeroVerifyForm";
import { ScanResultMock } from "./ScanResultMock";

export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative flex min-h-[560px] items-center overflow-hidden border-b border-border bg-ink text-background lg:min-h-[800px]"
    >
      {/* Subtle single gradient overlay over ink background */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-ink/60 via-transparent to-ink/60"
        aria-hidden
      />

      <div className="relative mx-auto grid w-full max-w-6xl gap-12 px-4 py-12 sm:px-6 md:py-20 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-16 lg:py-28">
        <div className="fc-rise min-w-0">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-background/60">
            Buyer protection · Nigeria
          </p>

          <h1
            id="hero-title"
            className="mt-6 tracking-tight text-background"
          >
            <span className="block text-5xl font-extralight leading-none text-background/85 lg:text-7xl">
              Is it real?
            </span>
            <span className="-mt-1.5 block text-5xl font-semibold leading-none tracking-tight text-background sm:-mt-2 lg:-mt-4 lg:text-9xl">
              Check first.
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-background/70 sm:text-base">
            Check a code in seconds. Know before you buy. FakeCheck shows
            whether a pack has been scanned before, where, and if the pattern
            looks like a clone.
          </p>

          <div className="mt-8">
            <HeroVerifyForm />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium uppercase tracking-[0.12em] text-background/60">
            <Link
              href="/verify"
              className="inline-flex min-h-11 items-center text-background underline decoration-background/30 underline-offset-4 motion-safe:transition-colors hover:decoration-moss focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
            >
              Open full verify page
            </Link>
            <Link
              href="/demo"
              className="inline-flex min-h-11 items-center text-background/80 underline decoration-background/25 underline-offset-4 motion-safe:transition-colors hover:text-background hover:decoration-moss focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
            >
              Interactive Demo
            </Link>
          </div>
        </div>

        <div className="fc-rise fc-rise-2 min-w-0">
          <ScanResultMock />
        </div>
      </div>
    </section>
  );
}
