import { getCurrentUser, type AuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  DOCUMENT_KINDS,
  hasVerificationErrors,
  validateVerification,
  VERIFICATION_FIELDS,
  type VerificationValues,
} from "@/lib/verification";

export const REVIEW_DECISIONS = ["APPROVED", "NEEDS_INFO", "REJECTED"] as const;
export type ReviewDecision = (typeof REVIEW_DECISIONS)[number];

export const NOTE_MIN_LENGTH = 5;
export const NOTE_MAX_LENGTH = 1000;

export type ReviewResult = { ok: true } | { ok: false; error: string };

const ALREADY_REVIEWED =
  "This brand was already reviewed. Reload the page to see the decision.";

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
  if (input.status !== "PENDING") {
    return refuse(ALREADY_REVIEWED);
  }
  if (input.note.length > NOTE_MAX_LENGTH) {
    return refuse(`The note must be ${NOTE_MAX_LENGTH} characters or fewer.`);
  }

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
 * caller cannot forget to. `getUser` is there for the tests.
 */
export async function reviewBrand(
  input: { brandId: string; decision: unknown; note: string },
  getUser: () => Promise<Pick<AuthUser, "id" | "role"> | null> = getCurrentUser,
): Promise<ReviewResult> {
  const user = await getUser();
  if (user?.role !== "REGULATOR") {
    return refuse("Only a regulator can review a brand.");
  }

  const { brandId, decision } = input;
  const note = cleanNote(input.note);

  return prisma.$transaction(async (tx) => {
    // The lock makes a second regulator wait, and then see the new status.
    await tx.$queryRaw`SELECT 1 FROM "Brand" WHERE "id" = ${brandId} FOR UPDATE`;
    const brand = await tx.brand.findUnique({
      where: { id: brandId },
      select: {
        status: true,
        verification: true,
        documents: { select: { kind: true } },
      },
    });
    if (!brand) return refuse("This brand does not exist.");

    const values = Object.fromEntries(
      VERIFICATION_FIELDS.map((field) => [field, brand.verification?.[field] ?? ""]),
    ) as VerificationValues;

    const check = checkReview({
      role: user.role,
      status: brand.status,
      decision,
      note,
      values,
      documentKinds: brand.documents.map((document) => document.kind),
    });
    if (!check.ok) return check;
    if (!isReviewDecision(decision)) return refuse("Choose a decision.");

    const updated = await tx.brand.updateMany({
      where: { id: brandId, status: "PENDING" },
      data: { status: decision },
    });
    if (updated.count === 0) return refuse(ALREADY_REVIEWED);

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
      data: { brandId, reviewerId: user.id, decision, note: note || null },
    });

    return { ok: true as const };
  });
}
