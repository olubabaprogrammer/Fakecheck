import Link from "next/link";

import { ArrowRightIcon } from "@/components/ui/Icons";
import { SectionHeading } from "@/components/ui/SectionHeading";

export function Audience() {
  return (
    <section
      aria-labelledby="audience-title"
      className="border-b border-background/15 bg-ink text-background"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 md:py-28">
        <SectionHeading
          id="audience-title"
          eyebrow="Access"
          title="For brands and regulators."
          dark
        />

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <article className="rounded-2xl border border-background/15 bg-background/[0.03] p-6 motion-safe:transition-colors motion-safe:duration-300 hover:border-background/30 sm:p-8">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-moss">
              For brands
            </p>
            <h3 className="mt-3 text-2xl font-light tracking-tight text-background sm:text-3xl">
              Put a code on every unit.
            </h3>
            <p className="mt-3 text-[15px] leading-relaxed text-background/70 sm:text-base">
              Generate batch codes, track where products are scanned, and spot
              clones early.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/signup"
                className="group inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-background px-5 py-2.5 text-xs font-medium uppercase tracking-[0.12em] text-ink motion-safe:transition-all motion-safe:duration-200 hover:bg-background/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
              >
                <span>Create brand account</span>
                <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:translate-x-1" />
              </Link>
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-background/25 px-5 py-2.5 text-xs font-medium uppercase tracking-[0.12em] text-background motion-safe:transition-colors hover:border-background/50 hover:bg-background/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
              >
                Log in
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-background/10 pt-5 text-xs font-medium uppercase tracking-[0.12em] text-background/60">
              <Link
                href="/brand"
                className="inline-flex min-h-11 items-center hover:text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
              >
                Manage batches
              </Link>
              <Link
                href="/brand/dashboard"
                className="inline-flex min-h-11 items-center hover:text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
              >
                Brand dashboard
              </Link>
            </div>
          </article>

          <article className="rounded-2xl border border-background/15 bg-background/[0.03] p-6 motion-safe:transition-colors motion-safe:duration-300 hover:border-background/30 sm:p-8">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-background/60">
              For regulators
            </p>
            <h3 className="mt-3 text-2xl font-light tracking-tight text-background sm:text-3xl">
              See the pattern across brands.
            </h3>
            <p className="mt-3 text-[15px] leading-relaxed text-background/70 sm:text-base">
              Review hotspots by state, category breakdowns, open flags and
              buyer reports in one place.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/login"
                className="group inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-background px-5 py-2.5 text-xs font-medium uppercase tracking-[0.12em] text-ink motion-safe:transition-all motion-safe:duration-200 hover:bg-background/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
              >
                <span>Regulator log in</span>
                <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:translate-x-1" />
              </Link>
              <Link
                href="/regulator"
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-background/25 px-5 py-2.5 text-xs font-medium uppercase tracking-[0.12em] text-background motion-safe:transition-colors hover:border-background/50 hover:bg-background/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
              >
                Regulator view
              </Link>
            </div>
          </article>
        </div>

        <div className="mt-8 rounded-2xl border border-background/15 px-5 py-4 sm:px-6">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-background/60">
            Demo login emails
          </p>
          <p className="mt-2 text-[15px] leading-relaxed text-background/80">
            Brand:{" "}
            <span className="font-mono text-sm text-background">
              brand@demo.test
            </span>{" "}
            · Regulator:{" "}
            <span className="font-mono text-sm text-background">
              regulator@demo.test
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
