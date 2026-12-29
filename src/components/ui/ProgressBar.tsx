type Tone = "moss" | "amber" | "terracotta" | "ink";

const fillByTone: Record<Tone, string> = {
  moss: "bg-moss",
  amber: "bg-amber",
  terracotta: "bg-terracotta",
  ink: "bg-ice",
};

export function ProgressBar({
  value,
  max,
  tone = "moss",
  label,
}: {
  value: number;
  max: number;
  tone?: Tone;
  label?: string;
}) {
  const safeMax = max > 0 ? max : 1;
  const pct = Math.max(0, Math.min(100, Math.round((value / safeMax) * 100)));

  return (
    <div className="w-full">
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        className="h-1 w-full overflow-hidden rounded-full bg-white/[0.1]"
      >
        <div
          className={`h-full rounded-full motion-safe:transition-all motion-safe:duration-500 ${fillByTone[tone]}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
