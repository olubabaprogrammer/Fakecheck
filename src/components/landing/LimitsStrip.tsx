import { AlertTriangleIcon } from "@/components/ui/Icons";

export function LimitsStrip() {
  return (
    <section
      aria-labelledby="limits-title"
      className="border-b border-border bg-background"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 md:py-20">
        <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-6 sm:flex-row sm:items-start sm:gap-5 sm:p-8">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber/12 text-amber-text">
            <AlertTriangleIcon className="h-5 w-5" />
          </span>
          <div>
            <h2
              id="limits-title"
              className="text-xl font-light tracking-tight text-ink sm:text-2xl"
            >
              Honest limits
            </h2>
            <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-muted-text sm:text-base">
              A code proves a unit&apos;s scan history, not that the contents are
              safe. Drug registration numbers are entered by brands and are not
              checked against external registers.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
