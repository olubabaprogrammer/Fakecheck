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
    <div className={`py-5 sm:py-6 ${className}`}>
      <p className="text-4xl font-extralight tabular-nums tracking-[-0.03em] text-ink sm:text-5xl">
        {typeof value === "number" ? value.toLocaleString("en-NG") : value}
      </p>
      <p className="mt-2 text-sm text-ice">{label}</p>
      {hint ? <p className="mt-1 text-xs text-muted-text">{hint}</p> : null}
    </div>
  );
}
