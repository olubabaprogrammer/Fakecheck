import Link from "next/link";

import { ArrowRightIcon } from "@/components/ui/Icons";
import { SectionHeading } from "@/components/ui/SectionHeading";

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
      className="border-b border-border bg-surface"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 md:py-24">
        <SectionHeading
          id="how-title"
          eyebrow="How it works"
          title="Three steps. One clear answer."
        />

        <ol className="mt-12 divide-y divide-border border-y border-border md:grid md:grid-cols-3 md:divide-x md:divide-y-0">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="flex flex-col justify-between py-8 md:px-8 md:py-10 md:first:pl-0 md:last:pr-0"
            >
              <div>
                <p className="font-mono text-xs font-medium tracking-[0.12em] text-muted-text">
                  {String(index + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-4 text-xl font-light tracking-tight text-ink">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-[15px] leading-relaxed text-muted-text">
                  {step.body}
                </p>
              </div>
              {index === steps.length - 1 ? (
                <div className="mt-6">
                  <Link
                    href="/report"
                    className="group inline-flex min-h-11 items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-terracotta-text motion-safe:transition-colors hover:text-terracotta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
                  >
                    <span>Report a fake</span>
                    <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:translate-x-1" />
                  </Link>
                </div>
              ) : null}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
