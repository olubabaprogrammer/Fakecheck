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
