import { getCurrentUser, type AuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  DOCUMENT_KINDS,
  hasVerificationErrors,
  validateVerification,
  VERIFICATION_FIELDS,
  type VerificationValues,
} from "@/lib/verification";

export const REVIEW_DECISIONS = [
  "APPROVED",
  "NEEDS_INFO",
  "REJECTED",
  "KEEP_APPROVED",
] as const;
export type ReviewDecision = (typeof REVIEW_DECISIONS)[number];

export const NOTE_MIN_LENGTH = 5;
export const NOTE_MAX_LENGTH = 1000;

export type ReviewResult = { ok: true } | { ok: false; error: string };

const ALREADY_REVIEWED =
  "This brand was already reviewed. Reload the page to see the decision.";

const STALE_REVIEW =
  "This brand changed while you were looking. Reload the page and review it again.";

function refuse(error: string): { ok: false; error: string } {
  return { ok: false, error };
}

export function isReviewDecision(value: unknown): value is ReviewDecision {
  return REVIEW_DECISIONS.includes(value as ReviewDecision);
}

/** Every rule of a decision, without the database. */
export function checkReview(input: {
  role: string | null;
  status: string;
  /** An approved brand changed its details and nobody looked yet. */
  changedSinceApproval: boolean;
  decision: unknown;
  note: string;
  values: VerificationValues;
  documentKinds: string[];
}): ReviewResult {
  if (input.role !== "REGULATOR") {
    return refuse("Only a regulator can review a brand.");
  }
  if (!isReviewDecision(input.decision)) {
    return refuse("Choose a decision.");
  }
  if (input.status === "NOT_SUBMITTED") {
    return refuse("This brand has not submitted its verification yet.");
  }
  // An approved brand can only be rejected, or kept approved after it changed
  // its details. Everything else needs PENDING.
  const keep = input.decision === "KEEP_APPROVED";
  if (keep && input.status === "APPROVED" && !input.changedSinceApproval) {
    return refuse("This brand has no update to review.");
  }
  const allowed = keep
    ? input.status === "APPROVED"
    : input.status === "PENDING" ||
      (input.status === "APPROVED" && input.decision === "REJECTED");
  if (!allowed) {
    return refuse(ALREADY_REVIEWED);
  }
  if (input.note.length > NOTE_MAX_LENGTH) {
    return refuse(`The note must be ${NOTE_MAX_LENGTH} characters or fewer.`);
  }

  if (keep) return { ok: true };

  if (input.decision !== "APPROVED") {
    return input.note.length < NOTE_MIN_LENGTH
      ? refuse(`Write a note of at least ${NOTE_MIN_LENGTH} characters for the brand.`)
      : { ok: true };
  }

  if (hasVerificationErrors(validateVerification(input.values, "submit"))) {
    return refuse("This brand cannot be approved: company details are missing.");
  }
  if (!DOCUMENT_KINDS.every((kind) => input.documentKinds.includes(kind))) {
    return refuse("This brand cannot be approved: a certificate is missing.");
  }
  return { ok: true };
}

/** One line break style and no NUL, which PostgreSQL cannot store. */
function cleanNote(note: string): string {
  return note.replace(/\r\n?/g, "\n").replaceAll("\u0000", "").trim();
}

/**
 * The only way to decide about a brand. It checks the session itself, so a
 * caller cannot forget to. `expectedVersion` is the Brand.reviewVersion the
 * regulator was shown. `getUser` is there for the tests.
 */
export async function reviewBrand(
  input: {
    brandId: string;
    decision: unknown;
    note: string;
    expectedVersion: number;
  },
  getUser: () => Promise<Pick<AuthUser, "id" | "role"> | null> = getCurrentUser,
): Promise<ReviewResult> {
  const user = await getUser();
  if (user?.role !== "REGULATOR") {
    return refuse("Only a regulator can review a brand.");
  }

  const { brandId, decision, expectedVersion } = input;
  const note = cleanNote(input.note);

  return prisma.$transaction(async (tx) => {
    // The lock makes a second regulator wait, and then see the new status.
    await tx.$queryRaw`SELECT 1 FROM "Brand" WHERE "id" = ${brandId} FOR UPDATE`;
    const brand = await tx.brand.findUnique({
      where: { id: brandId },
      select: {
        status: true,
        reviewVersion: true,
        changedSinceApprovalAt: true,
        verification: true,
        documents: { select: { kind: true } },
      },
    });
    if (!brand) return refuse("This brand does not exist.");
    if (brand.reviewVersion !== expectedVersion) return refuse(STALE_REVIEW);

    const values = Object.fromEntries(
      VERIFICATION_FIELDS.map((field) => [field, brand.verification?.[field] ?? ""]),
    ) as VerificationValues;

    const check = checkReview({
      role: user.role,
      status: brand.status,
      changedSinceApproval: brand.changedSinceApprovalAt !== null,
      decision,
      note,
      values,
      documentKinds: brand.documents.map((document) => document.kind),
    });
    if (!check.ok) return check;
    if (!isReviewDecision(decision)) return refuse("Choose a decision.");

    const updated = await tx.brand.updateMany({
      where: { id: brandId, status: brand.status, reviewVersion: expectedVersion },
      data: {
        status: decision === "KEEP_APPROVED" ? "APPROVED" : decision,
        // Every decision covers the changes made so far.
        changedSinceApprovalAt: null,
        reviewVersion: { increment: 1 },
      },
    });
    if (updated.count === 0) return refuse(STALE_REVIEW);

    const review = {
      reviewNote: note || null,
      reviewedById: user.id,
      reviewedAt: new Date(),
    };
    await tx.brandVerification.upsert({
      where: { brandId },
      create: { brandId, ...review },
      update: review,
    });
    await tx.brandReviewLog.create({
      data: {
        brandId,
        reviewerId: user.id,
        decision,
        previousStatus: brand.status,
        note: note || null,
      },
    });

    return { ok: true as const };
  });
}
