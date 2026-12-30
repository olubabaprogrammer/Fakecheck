import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { VerificationForm } from "@/app/brand/verification/verification-form";
import { BrandShell } from "@/components/brand/BrandShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getCurrentUser } from "@/lib/auth";
import { getCurrentBrand } from "@/lib/currentBrand";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import {
  isEditableStatus,
  VERIFICATION_FIELDS,
  type BrandStatusValue,
  type VerificationValues,
} from "@/lib/verification";
import { getDocumentInfos } from "@/lib/verificationStore";

export const metadata = {
  title: "Brand verification | FakeCheck",
};

const explanations: Record<BrandStatusValue, string> = {
  NOT_SUBMITTED:
    "Fill in your company details and upload both certificates, then submit them for review. You can save a draft and finish later.",
  PENDING:
    "Waiting for regulator review. Your details cannot be changed until then.",
  NEEDS_INFO:
    "The regulator needs more information. Update your details and submit again.",
  APPROVED: "Your brand is approved.",
  REJECTED:
    "Your verification was rejected. You can correct your details and submit again.",
};

export default function VerificationPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl px-6 py-16">
          <p className="text-[15px] text-muted-text">Loading verification...</p>
        </main>
      }
    >
      <VerificationContent />
    </Suspense>
  );
}

async function VerificationContent() {
  await connection();
  const [user, brand] = await Promise.all([getCurrentUser(), getCurrentBrand()]);

  if (!user || !brand) {
    redirect("/login");
  }

  const [record, documents] = await Promise.all([
    prisma.brandVerification.findUnique({ where: { brandId: brand.id } }),
    getDocumentInfos(brand.id),
  ]);

  const values = Object.fromEntries(
    VERIFICATION_FIELDS.map((field) => [field, record?.[field] ?? ""]),
  ) as VerificationValues;

  const reviewNote =
    brand.status === "NEEDS_INFO" || brand.status === "REJECTED"
      ? record?.reviewNote
      : null;

  return (
    <BrandShell
      brandName={brand.name}
      userEmail={user.email}
      status={brand.status}
    >
      <header className="border-b border-border pb-7">
        <nav aria-label="Breadcrumb" className="mb-3 text-sm text-muted-text">
          <Link
            href="/brand"
            className="hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
          >
            {brand.name}
          </Link>
          {" / Verification"}
        </nav>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Verification
          </h1>
          <StatusBadge value={brand.status.replace("_", " ")} />
        </div>
        <p className="mt-2 max-w-2xl text-[15px] text-muted-text">
          {explanations[brand.status]}
        </p>
        {record?.submittedAt ? (
          <p className="mt-1 text-sm text-muted-text">
            Last submitted {formatDate(record.submittedAt)}
          </p>
        ) : null}
      </header>

      {reviewNote ? (
        <section
          aria-label="Note from the regulator"
          className="mt-6 rounded-xl border border-amber/30 bg-amber/15 p-4"
        >
          <h2 className="text-sm font-medium text-amber-text">
            Note from the regulator
          </h2>
          <p className="mt-1 text-[15px] break-words whitespace-pre-wrap text-ink">
            {reviewNote}
          </p>
        </section>
      ) : null}

      <VerificationForm
        key={brand.status}
        initialValues={values}
        initialDocuments={documents}
        mode={
          brand.status === "APPROVED"
            ? "approved"
            : isEditableStatus(brand.status)
              ? "editable"
              : "locked"
        }
      />
    </BrandShell>
  );
}
