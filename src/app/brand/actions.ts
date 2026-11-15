"use server";

import { redirect } from "next/navigation";

import {
  hasErrors,
  validateBatchInput,
  type BatchActionState,
} from "@/lib/batch";
import { requireBrandUser } from "@/lib/auth";
import { insertCodes } from "@/lib/codes";
import { prisma } from "@/lib/prisma";

export async function createBatch(
  _previous: BatchActionState,
  formData: FormData,
): Promise<BatchActionState> {
  const brand = await requireBrandUser();

  const values = {
    productName: String(formData.get("productName") ?? ""),
    quantity: String(formData.get("quantity") ?? ""),
    producedAt: String(formData.get("producedAt") ?? ""),
    expectedRegion: String(formData.get("expectedRegion") ?? ""),
  };

  const errors = validateBatchInput(values);
  if (hasErrors(errors)) {
    return { errors, message: null };
  }

  const quantity = Number(values.quantity.trim());

  const batch = await prisma.$transaction(async (tx) => {
    const created = await tx.batch.create({
      data: {
        brandId: brand.brandId,
        productName: values.productName.trim(),
        quantity,
        producedAt: new Date(`${values.producedAt.trim()}T00:00:00.000Z`),
        expectedRegion: values.expectedRegion.trim(),
      },
    });

    await insertCodes(tx, created.id, quantity);

    return created;
  });

  redirect(`/brand/batches/${batch.id}`);
}
