"use server";

import { redirect } from "next/navigation";

import {
  hasReportErrors,
  validateReportInput,
  type ReportActionState,
} from "@/lib/report";
import { prisma } from "@/lib/prisma";

export async function submitReport(
  _previous: ReportActionState,
  formData: FormData,
): Promise<ReportActionState> {
  const values = {
    productName: String(formData.get("productName") ?? ""),
    shopName: String(formData.get("shopName") ?? ""),
    region: String(formData.get("region") ?? ""),
    description: String(formData.get("description") ?? ""),
    code: String(formData.get("code") ?? ""),
  };

  const errors = validateReportInput(values);
  if (hasReportErrors(errors)) {
    return { errors };
  }

  const code = values.code.trim().toUpperCase();

  await prisma.report.create({
    data: {
      productName: values.productName.trim(),
      shopName: values.shopName.trim(),
      region: values.region.trim(),
      description: values.description.trim(),
      codeEntered: code || null,
    },
  });

  redirect("/report?sent=1");
}
