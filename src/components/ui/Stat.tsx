export function Stat({
  label,
  value,
  hint,
  className = "",
}: {
  label: string;
  value: string | number;
  hint?: string;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-border bg-surface px-5 py-5 motion-safe:transition-colors motion-safe:duration-300 hover:border-ink/25 sm:px-6 sm:py-6 ${className}`}
    >
      <p className="text-4xl font-extralight tabular-nums tracking-tight text-ink sm:text-5xl">
        {typeof value === "number" ? value.toLocaleString("en-NG") : value}
      </p>
      <p className="mt-2 text-xs font-medium uppercase tracking-[0.12em] text-muted-text">
        {label}
      </p>
      {hint ? <p className="mt-1 text-xs text-muted-text">{hint}</p> : null}
    </div>
  );
}
