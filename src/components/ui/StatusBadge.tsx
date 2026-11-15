const tones: Record<string, string> = {
  GENUINE: "bg-green-100 text-green-800",
  UNUSED: "bg-zinc-100 text-zinc-800",
  CLAIMED: "bg-blue-100 text-blue-800",
  BURNED: "bg-red-100 text-red-800",
  SUSPICIOUS: "bg-amber-100 text-amber-800",
  NOT_FOUND: "bg-zinc-100 text-zinc-700",
  LOW: "bg-zinc-100 text-zinc-800",
  MEDIUM: "bg-amber-100 text-amber-800",
  HIGH: "bg-red-100 text-red-800",
  NEW: "bg-blue-100 text-blue-800",
  REVIEWED: "bg-zinc-100 text-zinc-800",
};

export function StatusBadge({ value }: { value: string }) {
  const tone = tones[value] ?? "bg-zinc-100 text-zinc-800";
  return (
    <span
      className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${tone}`}
    >
      {value}
    </span>
  );
}
