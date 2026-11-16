"use server";

import { redirect } from "next/navigation";

import type { ProductCategory } from "@/generated/prisma/client";

import { prisma } from "@/lib/prisma";
import {
  hasReportErrors,
  validateReportInput,
  type ReportActionState,
} from "@/lib/report";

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
    category: String(formData.get("category") ?? ""),
  };

  const errors = validateReportInput(values);
  if (hasReportErrors(errors)) {
    return { errors };
  }

  const code = values.code.trim().toUpperCase();
  const category = values.category.trim();

  await prisma.report.create({
    data: {
      productName: values.productName.trim(),
      shopName: values.shopName.trim(),
      region: values.region.trim(),
      description: values.description.trim(),
      codeEntered: code || null,
      category: category ? (category as ProductCategory) : null,
    },
  });

  redirect("/report?sent=1");
}
