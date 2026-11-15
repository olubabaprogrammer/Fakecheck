"use server";

import { revalidatePath } from "next/cache";

import { requireBrandUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function markFlagResolved(formData: FormData) {
  const brand = await requireBrandUser();

  const flagId = String(formData.get("flagId") ?? "").trim();
  if (!flagId) {
    return;
  }

  const flag = await prisma.flag.findFirst({
    where: { id: flagId, batch: { brandId: brand.brandId } },
    select: { id: true },
  });

  if (!flag) {
    return;
  }

  await prisma.flag.update({ where: { id: flag.id }, data: { resolved: true } });

  revalidatePath("/brand/dashboard");
}
