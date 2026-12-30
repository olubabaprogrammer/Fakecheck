"use server";

import { revalidatePath } from "next/cache";

import { saveApprovedDetails } from "@/lib/approvedUpdate";
import { requireBrandUser } from "@/lib/auth";
import {
  DOCUMENT_KINDS,
  hasVerificationErrors,
  validateVerification,
  VERIFICATION_FIELDS,
  type VerificationErrors,
  type VerificationValues,
} from "@/lib/verification";
import { changeWhileEditable } from "@/lib/verificationStore";

export type VerificationActionResult = {
  ok: boolean;
  errors: VerificationErrors;
  message: string;
};

const updateResults = {
  saved: { ok: true, message: "Changes saved." },
  unchanged: { ok: true, message: "Nothing changed." },
  "missing-documents": { ok: false, message: "Upload both certificates first." },
  "not-approved": {
    ok: false,
    message: "The status of your brand changed. Reload the page.",
  },
};

/** The values of this form are private: do not log them. */
export async function saveVerification(
  formData: FormData,
): Promise<VerificationActionResult> {
  const { brandId, id: userId } = await requireBrandUser();
  const intent = formData.get("intent");
  const submit = intent === "submit";
  const update = intent === "update";
  if (!submit && !update && intent !== "draft") {
    return { ok: false, errors: {}, message: "Could not save. Please try again." };
  }

  const values = Object.fromEntries(
    VERIFICATION_FIELDS.map((field) => [
      field,
      String(formData.get(field) ?? "").trim(),
    ]),
  ) as VerificationValues;

  const errors = validateVerification(values, submit || update ? "submit" : "draft");
  if (hasVerificationErrors(errors)) {
    return { ok: false, errors, message: "Please check the marked fields." };
  }

  if (update) {
    const outcome = await saveApprovedDetails({ brandId, userId }, values);
    if (outcome === "saved") revalidatePath("/brand", "layout");
    return { errors: {}, ...updateResults[outcome] };
  }

  const data = Object.fromEntries(
    VERIFICATION_FIELDS.map((field) => [field, values[field] || null]),
  );

  const result = await changeWhileEditable(brandId, async (tx) => {
    if (submit) {
      const documents = await tx.verificationDocument.count({ where: { brandId } });
      if (documents < DOCUMENT_KINDS.length) return "missing-documents";
    }

    const record = submit ? { ...data, submittedAt: new Date() } : data;
    await tx.brandVerification.upsert({
      where: { brandId },
      create: { brandId, ...record },
      update: record,
    });

    if (submit) {
      await tx.brand.update({
        where: { id: brandId },
        data: { status: "PENDING", reviewVersion: { increment: 1 } },
      });
    }
    return "saved";
  });

  if (!result.ok) {
    return {
      ok: false,
      errors: {},
      message: "This verification can no longer be changed.",
    };
  }
  if (result.value === "missing-documents") {
    return { ok: false, errors: {}, message: "Upload both certificates first." };
  }

  revalidatePath("/brand", "layout");
  return {
    ok: true,
    errors: {},
    message: submit ? "Submitted for review." : "Draft saved.",
  };
}
