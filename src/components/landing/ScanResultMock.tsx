import {
  AlertTriangleIcon,
  CheckCircleIcon,
  CloseCircleIcon,
} from "@/components/ui/Icons";

const states = [
  {
    key: "GENUINE",
    cycleClass: "fc-cycle-1",
    label: "GENUINE",
    title: "First scan. Looks real.",
    body: "This code has only been scanned on this device.",
    meta: "Lagos · Demo Water 50cl",
    note: "A genuine result proves scan history, not pack contents.",
    pillClass: "bg-moss/12 text-moss-text",
    iconTone: "text-moss",
    Icon: CheckCircleIcon,
  },
  {
    key: "SUSPICIOUS",
    cycleClass: "fc-cycle-2",
    label: "SUSPICIOUS",
    title: "Scanned on another device.",
    body: "This code is already claimed, and a second phone has scanned it.",
    meta: "Abuja · Demo Water 50cl",
    note: "Treat the pack as a possible clone until verified.",
    pillClass: "bg-amber/12 text-amber-text",
    iconTone: "text-amber",
    Icon: AlertTriangleIcon,
  },
  {
    key: "NOT_FOUND",
    cycleClass: "fc-cycle-3",
    label: "NOT FOUND",
    title: "No product matches.",
    body: "This code is not in any batch on FakeCheck.",
    meta: "Unknown code",
    note: "Check spelling, or report the pack to a regulator.",
    pillClass: "bg-terracotta/12 text-terracotta-text",
    iconTone: "text-terracotta",
    Icon: CloseCircleIcon,
  },
] as const;

export function ScanResultMock() {
  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-background/15 bg-surface text-ink">
      <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
        <span className="text-xs font-medium uppercase tracking-[0.12em] text-muted-text">
          Sample verdict
        </span>
        <span className="font-mono text-xs tracking-[0.08em] text-muted-text">
          7K2M9Q4P8X
        </span>
      </div>

      <div className="grid">
        {states.map((state) => {
          const StateIcon = state.Icon;
          return (
            <div
              key={state.key}
              className={`col-start-1 row-start-1 p-6 ${state.cycleClass}`}
            >
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium uppercase tracking-[0.12em] ${state.pillClass}`}
              >
                <StateIcon className={`h-3.5 w-3.5 shrink-0 ${state.iconTone}`} />
                <span>{state.label}</span>
              </span>

              <p className="mt-5 text-2xl font-light tracking-tight text-ink">
                {state.title}
              </p>
              <p className="mt-2 text-[15px] leading-relaxed text-muted-text">
                {state.body}
              </p>

              <div className="mt-6 rounded-xl border border-border bg-background px-4 py-3">
                <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-text">
                  Product code
                </p>
                <p className="mt-1 font-mono text-sm font-medium tracking-[0.14em] text-ink">
                  7K2M9Q4P8X
                </p>
                <p className="mt-1.5 text-xs text-muted-text">{state.meta}</p>
              </div>

              <p className="mt-4 border-t border-border pt-3 text-xs leading-relaxed text-muted-text">
                {state.note}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
