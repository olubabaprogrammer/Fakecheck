"use server";

import { revalidatePath } from "next/cache";

import { reviewBrand, type ReviewDecision } from "@/lib/brandReview";

export type ReviewState = { ok: boolean; message: string } | null;

const successMessages: Record<ReviewDecision, string> = {
  APPROVED: "Brand approved. It can now create batches.",
  NEEDS_INFO: "Request sent. The brand can see your note and submit again.",
  KEEP_APPROVED: "The brand stays approved. Its update is marked as reviewed.",
  REJECTED: "Brand rejected. The brand can see your note.",
};

/** `reviewBrand` checks the session and every rule. */
export async function decideBrand(
  _previous: ReviewState,
  formData: FormData,
): Promise<ReviewState> {
  const brandId = String(formData.get("brandId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const note = String(formData.get("note") ?? "");

  // Anything but a plain number becomes a version no brand has.
  const version = String(formData.get("expectedVersion") ?? "");
  const expectedVersion = /^\d{1,9}$/.test(version) ? Number(version) : -1;

  const result = await reviewBrand({ brandId, decision, note, expectedVersion });
  if (!result.ok) {
    return { ok: false, message: result.error };
  }

  revalidatePath("/regulator", "layout");
  revalidatePath("/brand", "layout");
  return { ok: true, message: successMessages[decision as ReviewDecision] };
}
