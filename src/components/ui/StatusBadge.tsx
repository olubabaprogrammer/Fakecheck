import {
  AlertTriangleIcon,
  CheckCircleIcon,
  CloseCircleIcon,
} from "@/components/ui/Icons";

const tones: Record<string, string> = {
  GENUINE: "border-moss/30 bg-moss/15 text-moss-text",
  APPROVED: "border-moss/30 bg-moss/15 text-moss-text",
  SUSPICIOUS: "border-amber/30 bg-amber/15 text-amber-text",
  PENDING: "border-amber/30 bg-amber/15 text-amber-text",
  MEDIUM: "border-amber/30 bg-amber/15 text-amber-text",
  NOT_FOUND: "border-terracotta/30 bg-terracotta/15 text-terracotta-text",
  BURNED: "border-terracotta/30 bg-terracotta/15 text-terracotta-text",
  REJECTED: "border-terracotta/30 bg-terracotta/15 text-terracotta-text",
  HIGH: "border-terracotta/30 bg-terracotta/15 text-terracotta-text",
  UNUSED: "border-border bg-white/[0.06] text-muted-text",
  CLAIMED: "border-border bg-white/[0.08] text-ice",
  LOW: "border-border bg-white/[0.06] text-muted-text",
  NEW: "border-amber/30 bg-amber/15 text-amber-text",
  REVIEWED: "border-border bg-white/[0.06] text-muted-text",
};

function BadgeIcon({ value }: { value: string }) {
  if (value === "GENUINE" || value === "APPROVED") {
    return <CheckCircleIcon className="h-3.5 w-3.5 shrink-0" />;
  }
  if (
    value === "SUSPICIOUS" ||
    value === "PENDING" ||
    value === "MEDIUM" ||
    value === "NEW"
  ) {
    return <AlertTriangleIcon className="h-3.5 w-3.5 shrink-0" />;
  }
  if (
    value === "NOT_FOUND" ||
    value === "BURNED" ||
    value === "REJECTED" ||
    value === "HIGH"
  ) {
    return <CloseCircleIcon className="h-3.5 w-3.5 shrink-0" />;
  }
  return null;
}

export function StatusBadge({ value }: { value: string }) {
  const tone = tones[value] ?? "border-border bg-white/[0.06] text-ink";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-medium ${tone}`}
    >
      <BadgeIcon value={value} />
      <span>{value}</span>
    </span>
  );
}
