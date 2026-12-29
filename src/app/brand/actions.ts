"use server";

import { redirect } from "next/navigation";

import type { ProductCategory } from "@/generated/prisma/client";

import { requireBrandUser } from "@/lib/auth";
import {
  hasErrors,
  validateBatchInput,
  type BatchActionState,
} from "@/lib/batch";
import { insertCodes } from "@/lib/codes";
import { prisma } from "@/lib/prisma";

export async function createBatch(
  _previous: BatchActionState,
  formData: FormData,
): Promise<BatchActionState> {
  const brandUser = await requireBrandUser();

  const brand = await prisma.brand.findUnique({
    where: { id: brandUser.brandId },
    select: { status: true },
  });

  if (brand?.status !== "APPROVED") {
    return {
      errors: {},
      message:
        "Your brand has to be approved before you can create batches. Open the verification page to see where it stands.",
    };
  }

  const values = {
    productName: String(formData.get("productName") ?? ""),
    quantity: String(formData.get("quantity") ?? ""),
    producedAt: String(formData.get("producedAt") ?? ""),
    expectedRegion: String(formData.get("expectedRegion") ?? ""),
    category: String(formData.get("category") ?? ""),
    expiryDate: String(formData.get("expiryDate") ?? ""),
    regulatoryNumber: String(formData.get("regulatoryNumber") ?? ""),
    manufacturerName: String(formData.get("manufacturerName") ?? ""),
  };

  const errors = validateBatchInput(values);
  if (hasErrors(errors)) {
    return { errors, message: null };
  }

  const quantity = Number(values.quantity.trim());

  const batch = await prisma.$transaction(async (tx) => {
    const created = await tx.batch.create({
      data: {
        brandId: brandUser.brandId,
        productName: values.productName.trim(),
        quantity,
        producedAt: new Date(`${values.producedAt.trim()}T00:00:00.000Z`),
        expectedRegion: values.expectedRegion.trim(),
        category: values.category.trim() as ProductCategory,
        expiryDate: values.expiryDate.trim()
          ? new Date(`${values.expiryDate.trim()}T00:00:00.000Z`)
          : null,
        regulatoryNumber: values.regulatoryNumber.trim() || null,
        manufacturerName: values.manufacturerName.trim() || null,
      },
    });

    await insertCodes(tx, created.id, quantity);

    return created;
  });

  redirect(`/brand/batches/${batch.id}`);
}
