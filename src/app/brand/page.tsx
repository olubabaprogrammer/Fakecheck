import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";

import { BatchForm } from "@/app/brand/batch-form";
import { BrandShell } from "@/components/brand/BrandShell";
import { ButtonLink } from "@/components/ui/Button";
import { Table } from "@/components/ui/Table";
import { getCurrentUser } from "@/lib/auth";
import { categoryLabel } from "@/lib/categories";
import { isBrandWithdrawn } from "@/lib/brandWithdrawal";
import { getCurrentBrand } from "@/lib/currentBrand";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { isEditableStatus, statusLabels } from "@/lib/verification";

export const metadata = {
  title: "Brand dashboard | FakeCheck",
};

const statusBadgeStyle: Record<string, string> = {
  APPROVED: "bg-[#9cc06a] text-[#071322]",
  PENDING: "bg-[#f5b938] text-[#141613]",
  REJECTED: "bg-[#eb8b71] text-[#141613]",
};

export default function BrandPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl px-6 py-16">
          <p className="text-[15px] text-muted-text">Loading dashboard...</p>
        </main>
      }
    >
      <BrandContent />
    </Suspense>
  );
}

async function BrandContent() {
  await connection();
  const [user, brand] = await Promise.all([
    getCurrentUser(),
    getCurrentBrand(),
  ]);

  if (!user || !brand) {
    redirect("/login");
  }

  const isApproved = brand.status === "APPROVED";

  const isRejected = brand.status === "REJECTED";

  const [batches, totalCodes, totalScans, openFlags, withdrawn, review] = await Promise.all([
    prisma.batch.findMany({
      where: { brandId: brand.id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.code.count({ where: { batch: { brandId: brand.id } } }),
    prisma.scanEvent.count({ where: { code: { batch: { brandId: brand.id } } } }),
    prisma.flag.count({
      where: { batch: { brandId: brand.id }, resolved: false },
    }),
    isBrandWithdrawn(prisma, brand),
    isRejected
      ? prisma.brandVerification.findUnique({
          where: { brandId: brand.id },
          select: { reviewNote: true },
        })
      : null,
  ]);

  return (
    <BrandShell brandName={brand.name} userEmail={user.email}>
      {/* Top breadcrumb + brand identity */}
      <header>
        <nav aria-label="Breadcrumb" className="mb-3 text-sm text-muted-text">
          <Link
            href="/"
            className="hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
          >
            FakeCheck
          </Link>
          {" / Brand"}
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3.5">
            <h1 className="text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
              {brand.name}
            </h1>
            <span
              className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold tracking-wide uppercase ${
                statusBadgeStyle[brand.status] ?? "bg-white/15 text-ink"
              }`}
            >
              {brand.status.replace("_", " ")}
            </span>
          </div>

          <ButtonLink href="/brand/dashboard" variant="secondary" trailingArrow>
            Analytics
          </ButtonLink>
        </div>

        <p className="mt-2.5 text-[15px] text-muted-text">
          Manage production batches, track verification activity, and generate
          QR sheets.
        </p>
      </header>

      <div className="mt-6 rounded-xl border border-border px-4 py-3 text-sm text-muted-text">
        <p>
          Verification: {statusLabels[brand.status]}.{" "}
          <Link
            href="/brand/verification"
            className="font-medium text-ink underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
          >
            {isRejected
              ? "Correct and resubmit"
              : isEditableStatus(brand.status)
                ? "Complete verification"
                : "View verification"}
          </Link>
        </p>
        {isApproved ? null : (
          <p className="mt-1">
            You can create batches and codes once a regulator approves your
            brand.{" "}
            {withdrawn
              ? "Until then, buyers who check your existing codes see a warning."
              : "Your existing batches and codes keep working."}
          </p>
        )}
        {review?.reviewNote ? (
          <div className="mt-3 border-t border-border pt-3">
            <p className="font-medium text-ink">Note from the regulator</p>
            <p className="mt-1 break-words whitespace-pre-wrap text-ink">
              {review.reviewNote}
            </p>
          </div>
        ) : null}
      </div>

      {/* Open KPI row */}
      <section
        aria-label="Brand overview"
        className="mt-8 grid grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-4"
      >
        <div>
          <p className="text-4xl font-normal tabular-nums tracking-tight text-ink sm:text-5xl">
            {batches.length.toLocaleString("en-NG")}
          </p>
          <p className="mt-1.5 text-sm text-muted-text">Batches</p>
        </div>
        <div>
          <p className="text-4xl font-normal tabular-nums tracking-tight text-ink sm:text-5xl">
            {totalCodes.toLocaleString("en-NG")}
          </p>
          <p className="mt-1.5 text-sm text-muted-text">Active codes</p>
        </div>
        <div>
          <p className="text-4xl font-normal tabular-nums tracking-tight text-ink sm:text-5xl">
            {totalScans.toLocaleString("en-NG")}
          </p>
          <p className="mt-1.5 text-sm text-muted-text">Total scans</p>
        </div>
        <div>
          <p className="text-4xl font-normal tabular-nums tracking-tight text-ink sm:text-5xl">
            {openFlags.toLocaleString("en-NG")}
          </p>
          <p className="mt-1.5 text-sm text-muted-text">Open flags</p>
        </div>
      </section>

      {/* Production batches full-width table */}
      <section id="batches" className="mt-10">
        <div className="mb-4 flex items-baseline justify-between gap-2">
          <h2 className="text-xl font-semibold tracking-tight text-ink">
            Production batches
          </h2>
          <span className="text-sm tabular-nums text-muted-text">
            {batches.length} {batches.length === 1 ? "batch" : "batches"}
          </span>
        </div>

        {batches.length === 0 ? (
          <div className="border-t border-white/10 pt-5 space-y-2">
            <p className="text-[15px] font-medium text-ink">
              {brand.name} has no batches yet.
            </p>
            <p className="text-sm leading-relaxed text-muted-text">
              {!isApproved
                ? "Batches can be created once the account is approved."
                : "Use the form below to create your first batch. Codes are generated immediately and can be printed as a QR sheet."}
            </p>
          </div>
        ) : (
          <div className="border-t border-white/10">
            <Table
              headers={[
                "Product",
                "Category",
                "Quantity",
                "Region",
                "Produced",
                "Created",
              ]}
            >
              {batches.map((batch) => (
                <tr
                  key={batch.id}
                  className="motion-safe:transition-colors hover:bg-white/[0.04]"
                >
                  <td className="px-4 py-4">
                    <Link
                      href={`/brand/batches/${batch.id}`}
                      className="font-semibold text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
                    >
                      {batch.productName}
                    </Link>
                  </td>
                  <td className="px-4 py-4 text-muted-text">
                    {categoryLabel(batch.category)}
                  </td>
                  <td className="px-4 py-4 tabular-nums text-ink">
                    {batch.quantity}
                  </td>
                  <td className="px-4 py-4 text-muted-text">
                    {batch.expectedRegion}
                  </td>
                  <td className="px-4 py-4 tabular-nums text-muted-text">
                    {formatDate(batch.producedAt)}
                  </td>
                  <td className="px-4 py-4 tabular-nums text-muted-text">
                    {formatDate(batch.createdAt)}
                  </td>
                </tr>
              ))}
            </Table>
          </div>
        )}
      </section>

      {/* Create batch section */}
      {isApproved && (
        <section
          id="create-batch"
          className="mt-12 border-t border-white/10 pt-8"
        >
          <div className="max-w-xl">
            <h2 className="text-xl font-semibold tracking-tight text-ink">
              Create a batch
            </h2>
            <p className="mt-1 mb-6 text-sm text-muted-text">
              Codes are generated as soon as the batch is created.
            </p>
            <BatchForm />
          </div>
        </section>
      )}

      {/* Footer account line */}
      <footer className="mt-12 border-t border-white/10 pt-5 text-sm text-muted-text">
        Signed in as <span className="text-ice">{brand.name}</span>
      </footer>
    </BrandShell>
  );
}
