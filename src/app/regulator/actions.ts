"use server";

import { revalidatePath } from "next/cache";

import { requireRegulatorUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function markReportReviewed(formData: FormData) {
  await requireRegulatorUser();

  const reportId = String(formData.get("reportId") ?? "").trim();
  if (!reportId) {
    return;
  }

  const report = await prisma.report.findUnique({
    where: { id: reportId },
    select: { id: true },
  });

  if (!report) {
    return;
  }

  await prisma.report.update({
    where: { id: report.id },
    data: { status: "REVIEWED" },
  });

  revalidatePath("/regulator");
}

/**
 * Approves or rejects a brand. A regulator can change the decision later.
 * It only decides who can create batches: codes that already exist keep
 * verifying as before.
 */
export async function setBrandStatus(formData: FormData) {
  await requireRegulatorUser();

  const brandId = String(formData.get("brandId") ?? "").trim();
  const status = formData.get("status");
  if (!brandId || (status !== "APPROVED" && status !== "REJECTED")) {
    return;
  }

  // `updateMany` does nothing when the brand does not exist.
  await prisma.brand.updateMany({ where: { id: brandId }, data: { status } });

  revalidatePath("/regulator");
}
