import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";

import { BatchForm } from "@/app/brand/batch-form";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AlertTriangleIcon, CloseCircleIcon } from "@/components/ui/Icons";
import { PageShell } from "@/components/ui/PageShell";
import { Table } from "@/components/ui/Table";
import { getCurrentBrand } from "@/lib/currentBrand";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata = {
  title: "Brand dashboard | FakeCheck",
};

export default function BrandPage() {
  return (
    <PageShell
      title="Brand dashboard"
      breadcrumb={
        <Link
          href="/"
          className="hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
        >
          FakeCheck
        </Link>
      }
      actions={
        <ButtonLink href="/brand/dashboard" variant="secondary" trailingArrow>
          Statistics
        </ButtonLink>
      }
    >
      <Suspense
        fallback={
          <p className="text-[15px] text-muted-text">Loading batches...</p>
        }
      >
        <BrandContent />
      </Suspense>
    </PageShell>
  );
}

async function BrandContent() {
  await connection();
  const brand = await getCurrentBrand();

  if (!brand) {
    redirect("/login");
  }

  const isPending = brand.status === "PENDING";
  const isRejected = brand.status === "REJECTED";

  const batches = await prisma.batch.findMany({
    where: { brandId: brand.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <>
      {isPending && (
        <div className="mb-8 rounded-2xl border border-amber/30 bg-amber/12 p-5 text-amber-text">
          <div className="flex items-center gap-2.5 text-xs font-medium uppercase tracking-[0.12em]">
            <AlertTriangleIcon className="h-4 w-4 shrink-0" />
            <span>Verification Pending Regulator Review</span>
          </div>
          <p className="mt-2 text-[15px] leading-relaxed text-ink">
            Your brand account has been registered and is currently pending
            verification by regulatory authorities. Batch creation and QR
            generation features are restricted until an official approval is
            granted.
          </p>
        </div>
      )}

      {isRejected && (
        <div className="mb-8 rounded-2xl border border-terracotta/30 bg-terracotta/12 p-5 text-terracotta-text">
          <div className="flex items-center gap-2.5 text-xs font-medium uppercase tracking-[0.12em]">
            <CloseCircleIcon className="h-4 w-4 shrink-0" />
            <span>Account Verification Rejected</span>
          </div>
          <p className="mt-2 text-[15px] leading-relaxed text-ink">
            Your brand verification was rejected by regulatory authorities. You
            cannot create production batches or generate authenticity codes.
          </p>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[1.65fr_1fr]">
        <Card title="Your batches">
          {batches.length === 0 ? (
            <div className="space-y-2">
              <p className="text-[15px] font-medium text-ink">
                {brand.name} has no batches yet.
              </p>
              <p className="text-[15px] leading-relaxed text-muted-text">
                Use the form next to this box to create your first batch. The
                codes are generated straight away and you can print them as a QR
                sheet.
              </p>
            </div>
          ) : (
            <>
              <p className="mb-4 text-sm text-muted-text">
                Signed in as{" "}
                <span className="font-medium text-ink">{brand.name}</span>
              </p>
              <Table
                headers={["Product", "Quantity", "Region", "Produced", "Created"]}
              >
                {batches.map((batch) => (
                  <tr
                    key={batch.id}
                    className="motion-safe:transition-colors hover:bg-muted/40"
                  >
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/brand/batches/${batch.id}`}
                        className="font-medium text-ink underline decoration-border underline-offset-4 hover:decoration-moss focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
                      >
                        {batch.productName}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-ink">
                      {batch.quantity}
                    </td>
                    <td className="px-4 py-3.5 text-muted-text">
                      {batch.expectedRegion}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-muted-text">
                      {formatDate(batch.producedAt)}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-muted-text">
                      {formatDate(batch.createdAt)}
                    </td>
                  </tr>
                ))}
              </Table>
            </>
          )}
        </Card>

        <Card
          title="Create a batch"
          description={
            isPending
              ? "Gated: Batch creation unlocks once your brand is verified by a regulator."
              : isRejected
              ? "Restricted: Brand verification was rejected."
              : "Codes are generated as soon as the batch is created."
          }
        >
          {isPending || isRejected ? (
            <div className="rounded-xl border border-dashed border-border p-6 text-center text-[15px] text-muted-text">
              Batch creation and QR code generation are locked until regulator
              approval.
            </div>
          ) : (
            <BatchForm />
          )}
        </Card>
      </div>
    </>
  );
}
