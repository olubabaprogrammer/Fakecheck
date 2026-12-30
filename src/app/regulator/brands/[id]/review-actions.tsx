"use client";

import { useActionState, useState } from "react";

import {
  decideBrand,
  type ReviewState,
} from "@/app/regulator/brands/[id]/actions";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FormField, inputClassName } from "@/components/ui/FormField";

const choices = [
  {
    decision: "APPROVED",
    label: "Approve",
    question: "Approve this brand? It will be able to create batches and codes.",
    confirm: "Yes, approve",
    noteRequired: false,
  },
  {
    decision: "NEEDS_INFO",
    label: "Request more info",
    question: "Ask this brand for more information? It can then submit again.",
    confirm: "Yes, send request",
    noteRequired: true,
  },
  {
    decision: "REJECTED",
    label: "Reject",
    question: "Reject this brand? It can correct its details and submit again.",
    confirm: "Yes, reject",
    noteRequired: true,
  },
] as const;

const keepChoice = {
  decision: "KEEP_APPROVED",
  label: "Keep approved",
  question: "Keep this brand approved? Its update is then marked as reviewed.",
  confirm: "Yes, keep approved",
  noteRequired: false,
} as const;

const withdrawChoices = [
  {
    decision: "REJECTED",
    label: "Reject brand",
    question:
      "This blocks the brand from creating new batches and marks all of its existing codes as suspicious for buyers until it is approved again. The reason is shown to the brand, not to buyers.",
    confirm: "Yes, reject brand",
    noteRequired: true,
  },
] as const;

/**
 * Stays on the page after a decision, so the success message is still there
 * when the buttons are gone.
 */
export function ReviewActions({
  brandId,
  status,
  reviewVersion,
  changedSinceApproval,
}: {
  brandId: string;
  status: string;
  reviewVersion: number;
  changedSinceApproval: boolean;
}) {
  const [state, formAction, pending] = useActionState<ReviewState, FormData>(
    decideBrand,
    null,
  );
  const [decision, setDecision] = useState<string | null>(null);
  const [note, setNote] = useState("");

  // The brand changed or was decided: a half written decision is dropped.
  const [shownVersion, setShownVersion] = useState(reviewVersion);
  if (reviewVersion !== shownVersion) {
    setShownVersion(reviewVersion);
    setDecision(null);
    setNote("");
  }

  const withdrawing = status === "APPROVED";
  const open = status === "PENDING" || withdrawing;
  const available = !withdrawing
    ? choices
    : changedSinceApproval
      ? [keepChoice, ...withdrawChoices]
      : withdrawChoices;
  const choice = available.find((item) => item.decision === decision);
  const noteReady = !choice?.noteRequired || note.trim().length >= 5;

  if (!open && !state) return null;

  return (
    <Card title="Decision">
      {open ? (
        <>
          <div className="flex flex-wrap gap-3">
            {available.map((item) => (
              <Button
                key={item.decision}
                type="button"
                variant={
                  item.decision === "APPROVED" || item.decision === "KEEP_APPROVED"
                    ? "primary"
                    : "secondary"
                }
                aria-expanded={item.decision === decision}
                disabled={pending}
                onClick={() => setDecision(item.decision)}
              >
                {item.label}
              </Button>
            ))}
          </div>

          {choice ? (
            <form
              action={formAction}
              className="mt-5 max-w-xl space-y-4 border-t border-border pt-5"
            >
              <input type="hidden" name="brandId" value={brandId} />
              <input type="hidden" name="decision" value={choice.decision} />
              <input type="hidden" name="expectedVersion" value={reviewVersion} />
              <p className="text-[15px] text-ink">{choice.question}</p>
              <FormField
                label={
                  withdrawing && choice.noteRequired
                    ? "Reason for the brand"
                    : choice.noteRequired
                      ? "Note to the brand"
                      : "Note (optional)"
                }
                htmlFor="note"
                hint={
                  choice.noteRequired
                    ? "Say what is wrong or missing, 5 to 1000 characters. The brand will read this."
                    : "Kept in the history. 1000 characters at most."
                }
              >
                <textarea
                  id="note"
                  name="note"
                  rows={4}
                  maxLength={1000}
                  required={choice.noteRequired}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  className={inputClassName}
                />
              </FormField>
              <div className="flex flex-wrap gap-3">
                <Button type="submit" disabled={pending || !noteReady}>
                  {pending ? "Saving..." : choice.confirm}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={pending}
                  onClick={() => setDecision(null)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          ) : null}
        </>
      ) : null}
      {state ? (
        <p
          role="status"
          className={`text-[15px] ${open ? "mt-4" : ""} ${state.ok ? "text-moss-text" : "text-terracotta-text"}`}
        >
          {state.message}
        </p>
      ) : null}
    </Card>
  );
}
