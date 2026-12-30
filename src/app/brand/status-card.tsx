import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/format";
import type { BrandStatusValue } from "@/lib/verification";

const sentences: Record<BrandStatusValue, string> = {
  NOT_SUBMITTED:
    "Add your business details and documents so a regulator can approve your brand.",
  PENDING: "A regulator is reviewing your details.",
  NEEDS_INFO: "The regulator needs more information before approving your brand.",
  APPROVED: "Your brand is approved.",
  REJECTED: "The regulator rejected your brand. Correct your details and submit again.",
};

function buttonLabel(status: BrandStatusValue, hasDetails: boolean): string {
  switch (status) {
    case "NOT_SUBMITTED":
      return hasDetails ? "Continue" : "Start verification";
    case "NEEDS_INFO":
    case "REJECTED":
      return "Correct and resubmit";
    case "PENDING":
      return "View";
    case "APPROVED":
      return hasDetails ? "Update details" : "Add your details";
  }
}

/** Where the brand stands, and the one thing to do about it. */
export function StatusCard({
  status,
  hasDetails,
  withdrawn,
  reviewNote,
  changedSinceApprovalAt,
}: {
  status: BrandStatusValue;
  hasDetails: boolean;
  /** Buyers are warned about the codes of this brand. */
  withdrawn: boolean;
  reviewNote: string | null;
  changedSinceApprovalAt: Date | null;
}) {
  const showNote = status === "NEEDS_INFO" || status === "REJECTED";

  return (
    <Card title="Brand verification" className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div className="max-w-xl min-w-0 space-y-2">
          <StatusBadge value={status.replace("_", " ")} />
          <p className="text-[15px] text-ink">{sentences[status]}</p>
          {status === "APPROVED" ? (
            changedSinceApprovalAt ? (
              <p className="text-sm text-muted-text">
                You updated your details on {formatDate(changedSinceApprovalAt)}.
                The regulator can see this.
              </p>
            ) : null
          ) : (
            <p className="text-sm text-muted-text">
              You can create batches and codes once your brand is approved.
              {withdrawn
                ? " Until then, buyers who check your existing codes see a warning."
                : ""}
            </p>
          )}
        </div>
        <ButtonLink
          href="/brand/verification"
          variant={status === "PENDING" ? "secondary" : "primary"}
          trailingArrow
        >
          {buttonLabel(status, hasDetails)}
        </ButtonLink>
      </div>
      {showNote && reviewNote ? (
        <div className="mt-5 border-t border-border pt-4">
          <h3 className="text-sm font-medium text-ink">Note from the regulator</h3>
          <p className="mt-1 text-[15px] break-words whitespace-pre-wrap text-ink">
            {reviewNote}
          </p>
        </div>
      ) : null}
    </Card>
  );
}
