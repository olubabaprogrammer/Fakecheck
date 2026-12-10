import { ButtonLink } from "@/components/ui/Button";
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  CloseCircleIcon,
} from "@/components/ui/Icons";
import { SectionHeading } from "@/components/ui/SectionHeading";

const patterns = [
  {
    title: "Cloned codes",
    body: "The same code turns up on more than one device. One pack, two buyers — one of them is holding a copy.",
    tone: "text-terracotta-text bg-terracotta/12",
    Icon: CloseCircleIcon,
  },
  {
    title: "Wrong region",
    body: "A code appears outside the state the batch was produced for. That raises a warning even when the code is real.",
    tone: "text-amber-text bg-amber/12",
    Icon: AlertTriangleIcon,
  },
  {
    title: "Repeat scans from different devices",
    body: "One code scanned across multiple phones in a short window. After three devices, the code is burned.",
    tone: "text-terracotta-text bg-terracotta/12",
    Icon: AlertCircleIcon,
  },
  {
    title: "Unknown codes",
    body: "The code does not match any batch. It may be a typo, or the pack may be counterfeit.",
    tone: "text-terracotta-text bg-terracotta/12",
    Icon: CloseCircleIcon,
  },
];

export function WhatWeCatch() {
  return (
    <section
      aria-labelledby="catch-title"
      className="border-b border-border bg-background"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 md:py-24">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            id="catch-title"
            eyebrow="Detection"
            title="What we catch."
            description="FakeCheck compares each new scan against earlier scans of the same code."
          />
          <ButtonLink href="/verify" variant="secondary" trailingArrow>
            Check a code
          </ButtonLink>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {patterns.map((pattern) => {
            const PatternIcon = pattern.Icon;
            return (
              <article
                key={pattern.title}
                className="rounded-2xl border border-border bg-surface p-6 motion-safe:transition-colors motion-safe:duration-300 hover:border-ink/25 sm:p-7"
              >
                <span
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full ${pattern.tone}`}
                >
                  <PatternIcon className="h-4 w-4" />
                </span>
                <h3 className="mt-5 text-xl font-light tracking-tight text-ink">
                  {pattern.title}
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted-text">
                  {pattern.body}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
