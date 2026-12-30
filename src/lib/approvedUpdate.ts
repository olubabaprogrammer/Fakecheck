import type { Prisma } from "@/generated/prisma/client";

import {
  changedFieldNames,
  DOCUMENT_KINDS,
  documentLabels,
  VERIFICATION_FIELDS,
  type DocumentInfo,
  type DocumentKind,
  type VerificationValues,
} from "@/lib/verification";
import { changeBrand, documentInfoSelect } from "@/lib/verificationStore";

type Actor = { brandId: string; userId: string };

/** The regulator sees which fields changed, never the values. */
async function recordUpdate(
  tx: Prisma.TransactionClient,
  { brandId, userId }: Actor,
  changed: string[],
) {
  await tx.brand.update({
    where: { id: brandId },
    data: { changedSinceApprovalAt: new Date(), reviewVersion: { increment: 1 } },
    select: { id: true },
  });
  await tx.brandReviewLog.create({
    data: {
      brandId,
      reviewerId: userId,
      decision: "UPDATED",
      previousStatus: "APPROVED",
      note: `Updated: ${changed.join(", ")}`,
    },
  });
}

/** Saves the details of an approved brand. The brand stays approved. */
export async function saveApprovedDetails(
  actor: Actor,
  values: VerificationValues,
): Promise<"saved" | "unchanged" | "missing-documents" | "not-approved"> {
  const { brandId } = actor;

  const result = await changeBrand(
    brandId,
    (status) => status === "APPROVED",
    async (tx) => {
      const documents = await tx.verificationDocument.count({ where: { brandId } });
      if (documents < DOCUMENT_KINDS.length) return "missing-documents" as const;

      const old = await tx.brandVerification.findUnique({ where: { brandId } });
      const changed = changedFieldNames(old ?? {}, values);
      if (changed.length === 0) return "unchanged" as const;

      const data = Object.fromEntries(
        VERIFICATION_FIELDS.map((field) => [field, values[field].trim() || null]),
      );
      await tx.brandVerification.upsert({
        where: { brandId },
        create: { brandId, ...data },
        update: data,
      });
      await recordUpdate(tx, actor, changed);
      return "saved" as const;
    },
  );
  return result.ok ? result.value : "not-approved";
}

type NewDocument = {
  filename: string;
  mimeType: string;
  sizeBytes: number;
  data: Uint8Array<ArrayBuffer>;
};

type StoredDocument = Omit<DocumentInfo, "uploadedAt"> & { uploadedAt: Date };

/** Stores or replaces a certificate. `null`: the brand is under review. */
export async function storeDocument(
  actor: Actor,
  kind: DocumentKind,
  file: NewDocument,
): Promise<{ document: StoredDocument; unchanged: boolean } | null> {
  const { brandId } = actor;
  const where = { brandId_kind: { brandId, kind } };

  const result = await changeBrand(
    brandId,
    (status) => status !== "PENDING",
    async (tx, status) => {
      const approved = status === "APPROVED";

      if (approved) {
        const old = await tx.verificationDocument.findUnique({
          where,
          select: { ...documentInfoSelect, data: true },
        });
        if (old && Buffer.compare(old.data, file.data) === 0) {
          const { data: _data, ...document } = old;
          void _data;
          return { document, unchanged: true };
        }
      }

      const stored = { ...file, uploadedAt: new Date() };
      const document = await tx.verificationDocument.upsert({
        where,
        create: { brandId, kind, ...stored },
        update: stored,
        select: documentInfoSelect,
      });

      if (approved) {
        await recordUpdate(tx, actor, [documentLabels[kind]]);
      } else {
        await tx.brand.update({
          where: { id: brandId },
          data: { reviewVersion: { increment: 1 } },
          select: { id: true },
        });
      }
      return { document, unchanged: false };
    },
  );
  return result.ok ? result.value : null;
}
