import type { Prisma } from "@/generated/prisma/client";

/**
 * True while buyers must be warned about the codes of a brand: from the
 * rejection until a regulator approves it again. Sending the verification in
 * once more does not lift the warning by itself.
 */
export function isWithdrawn(status: string, lastVerdict: string | null): boolean {
  if (status === "REJECTED") return true;
  if (status === "APPROVED") return false;
  return lastVerdict === "REJECTED";
}

/** Reads only the decision, never the note or the reviewer. */
export async function isBrandWithdrawn(
  db: Pick<Prisma.TransactionClient, "brandReviewLog">,
  brand: { id: string; status: string },
): Promise<boolean> {
  if (brand.status !== "PENDING" && brand.status !== "NEEDS_INFO") {
    return isWithdrawn(brand.status, null);
  }

  const last = await db.brandReviewLog.findFirst({
    where: { brandId: brand.id, decision: { in: ["APPROVED", "REJECTED"] } },
    orderBy: { createdAt: "desc" },
    select: { decision: true },
  });
  return isWithdrawn(brand.status, last?.decision ?? null);
}
