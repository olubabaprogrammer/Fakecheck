import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";

import { BrandShell } from "@/components/brand/BrandShell";
import { ButtonLink } from "@/components/ui/Button";
import { Stat } from "@/components/ui/Stat";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Table } from "@/components/ui/Table";
import { getCurrentUser } from "@/lib/auth";
import { categoryLabel } from "@/lib/categories";
import { getCurrentBrand } from "@/lib/currentBrand";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata = {
  title: "Batch | FakeCheck",
};

const STATUS_ORDER = ["UNUSED", "CLAIMED", "BURNED"] as const;

export default function BatchPage({ params }: PageProps<"/brand/batches/[id]">) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl px-6 py-16">
          <p className="text-[15px] text-muted-text">Loading batch...</p>
        </main>
      }
    >
      <BatchDetails params={params} />
    </Suspense>
  );
}

async function BatchDetails({ params }: { params: Promise<{ id: string }> }) {
  await connection();

  const { id } = await params;
  const [user, brand] = await Promise.all([
    getCurrentUser(),
    getCurrentBrand(),
  ]);

  if (!user || !brand) {
    redirect("/login");
  }

  const batch = await prisma.batch.findFirst({
    where: { id, brandId: brand.id },
  });

  if (!batch) {
    notFound();
  }

  const [codes, grouped] = await Promise.all([
    prisma.code.findMany({
      where: { batchId: batch.id },
      orderBy: { createdAt: "asc" },
      take: 50,
      select: { id: true, value: true, status: true, firstScannedAt: true },
    }),
    prisma.code.groupBy({
      by: ["status"],
      where: { batchId: batch.id },
      _count: { _all: true },
    }),
  ]);

  const counts = Object.fromEntries(
    STATUS_ORDER.map((status) => [
      status,
      grouped.find((group) => group.status === status)?._count._all ?? 0,
    ]),
  ) as Record<(typeof STATUS_ORDER)[number], number>;

  return (
    <BrandShell
      brandName={brand.name}
      userEmail={user.email}
      status={brand.status}
    >
      <header className="border-b border-border pb-7">
        <nav aria-label="Breadcrumb" className="mb-3 text-sm text-muted-text">
          <Link
            href="/"
            className="hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
          >
            FakeCheck
          </Link>
          {" / "}
          <Link
            href="/brand"
            className="hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
          >
            {brand.name}
          </Link>
          {" / Batch"}
        </nav>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              {batch.productName}
            </h1>
            <p className="mt-2 text-sm text-muted-text">
              Created {formatDate(batch.createdAt)}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink
              variant="secondary"
              href={`/api/batches/${batch.id}/codes.csv`}
              prefetch={false}
            >
              Download CSV
            </ButtonLink>
            <ButtonLink href={`/brand/batches/${batch.id}/sheet`} trailingArrow>
              Open QR sheet
            </ButtonLink>
          </div>
        </div>
      </header>

      <div className="mt-8 space-y-10">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-b border-border pb-7 sm:grid-cols-4">
          <Detail label="Quantity" value={batch.quantity.toString()} />
          <Detail label="Region" value={batch.expectedRegion} />
          <Detail label="Produced" value={formatDate(batch.producedAt)} />
          <Detail label="Brand" value={brand.name} />
          <Detail label="Category" value={categoryLabel(batch.category)} />
          <Detail
            label="Expires"
            value={batch.expiryDate ? formatDate(batch.expiryDate) : "-"}
          />
          <Detail label="Regulatory number" value={batch.regulatoryNumber ?? "-"} />
          <Detail label="Manufacturer" value={batch.manufacturerName ?? "-"} />
        </dl>

        <section>
          <h2 className="text-sm font-medium text-ice">Codes by status</h2>
          <div className="mt-3 grid border-y border-border divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <Stat label="Unused" value={counts.UNUSED} className="sm:pr-6" />
            <Stat label="Claimed" value={counts.CLAIMED} className="sm:px-6" />
            <Stat label="Burned" value={counts.BURNED} className="sm:pl-6" />
          </div>
        </section>

        <section>
          <h2 className="mb-4 text-lg font-semibold tracking-tight text-ink">
            First {codes.length} of {batch.quantity} codes
          </h2>
          <div className="border-t border-border">
            <Table headers={["Code", "Status", "First scanned"]}>
              {codes.map((code) => (
                <tr
                  key={code.id}
                  className="motion-safe:transition-colors hover:bg-white/[0.04]"
                >
                  <td className="px-4 py-3.5 font-mono text-sm tracking-[0.06em] text-ink">
                    {code.value}
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge value={code.status} />
                  </td>
                  <td className="px-4 py-3.5 tabular-nums text-muted-text">
                    {code.firstScannedAt ? formatDate(code.firstScannedAt) : "-"}
                  </td>
                </tr>
              ))}
            </Table>
          </div>
        </section>
      </div>
    </BrandShell>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium text-muted-text">{label}</dt>
      <dd className="mt-1 text-[15px] font-medium text-ink">{value}</dd>
    </div>
  );
}
