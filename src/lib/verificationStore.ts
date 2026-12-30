import { Prisma } from "@/generated/prisma/client";

import { prisma } from "@/lib/prisma";
import { isEditableStatus, type DocumentInfo } from "@/lib/verification";

/** Everything about a document except the file itself. */
export const documentInfoSelect = {
  id: true,
  kind: true,
  filename: true,
  sizeBytes: true,
  uploadedAt: true,
} satisfies Prisma.VerificationDocumentSelect;

export async function getDocumentInfos(brandId: string): Promise<DocumentInfo[]> {
  const documents = await prisma.verificationDocument.findMany({
    where: { brandId },
    select: documentInfoSelect,
  });

  return documents.map((document) => ({
    ...document,
    uploadedAt: document.uploadedAt.toISOString(),
  }));
}

/** Runs a change only while the brand may still edit its verification. */
export function changeWhileEditable<T>(
  brandId: string,
  change: (tx: Prisma.TransactionClient) => Promise<T>,
) {
  return changeBrand(brandId, isEditableStatus, change);
}

/**
 * Runs a change only in the statuses that `allows` accepts. The brand row is
 * locked, so the status cannot change in between.
 */
export async function changeBrand<T>(
  brandId: string,
  allows: (status: string) => boolean,
  change: (tx: Prisma.TransactionClient, status: string) => Promise<T>,
): Promise<{ ok: true; value: T } | { ok: false }> {
  return prisma.$transaction(
    async (tx) => {
      const [brand] = await tx.$queryRaw<{ status: string }[]>`
        SELECT "status"::text AS "status" FROM "Brand" WHERE "id" = ${brandId} FOR UPDATE`;

      if (!brand || !allows(brand.status)) {
        return { ok: false as const };
      }

      return { ok: true as const, value: await change(tx, brand.status) };
    },
    // A file of 5 MB can take a while to reach the database.
    { maxWait: 10_000, timeout: 30_000 },
  );
}
