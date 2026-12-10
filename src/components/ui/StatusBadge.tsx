import {
  AlertTriangleIcon,
  CheckCircleIcon,
  CloseCircleIcon,
} from "@/components/ui/Icons";

const tones: Record<string, string> = {
  GENUINE: "bg-moss/12 text-moss-text",
  APPROVED: "bg-moss/12 text-moss-text",
  SUSPICIOUS: "bg-amber/12 text-amber-text",
  PENDING: "bg-amber/12 text-amber-text",
  MEDIUM: "bg-amber/12 text-amber-text",
  NOT_FOUND: "bg-terracotta/12 text-terracotta-text",
  BURNED: "bg-terracotta/12 text-terracotta-text",
  REJECTED: "bg-terracotta/12 text-terracotta-text",
  HIGH: "bg-terracotta/12 text-terracotta-text",
  UNUSED: "bg-muted text-muted-text",
  CLAIMED: "bg-muted text-ink",
  LOW: "bg-muted text-muted-text",
  NEW: "bg-amber/12 text-amber-text",
  REVIEWED: "bg-muted text-muted-text",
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
  const tone = tones[value] ?? "bg-muted text-ink";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium uppercase tracking-[0.12em] ${tone}`}
    >
      <BadgeIcon value={value} />
      <span>{value}</span>
    </span>
  );
}
