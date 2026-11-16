import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";

import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Table } from "@/components/ui/Table";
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
    <PageShell
      title="Batch"
      breadcrumb={
        <>
          <Link href="/" className="hover:underline">
            FakeCheck
          </Link>
          {" / "}
          <Link href="/brand" className="hover:underline">
            Brand
          </Link>
          {" / Batch"}
        </>
      }
    >
      <Suspense fallback={<p className="text-sm text-zinc-600">Loading batch...</p>}>
        <BatchDetails params={params} />
      </Suspense>
    </PageShell>
  );
}

async function BatchDetails({ params }: { params: Promise<{ id: string }> }) {
  await connection();

  const { id } = await params;
  const brand = await getCurrentBrand();

  if (!brand) {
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-medium">{batch.productName}</h2>
          <p className="mt-1 text-sm text-zinc-600">
            Created {formatDate(batch.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink
            variant="secondary"
            href={`/api/batches/${batch.id}/codes.csv`}
            prefetch={false}
          >
            Download CSV
          </ButtonLink>
          <ButtonLink href={`/brand/batches/${batch.id}/sheet`}>
            Open QR sheet
          </ButtonLink>
        </div>
      </div>

      <dl className="grid gap-4 sm:grid-cols-4">
        <Detail label="Quantity" value={batch.quantity.toString()} />
        <Detail label="Region" value={batch.expectedRegion} />
        <Detail label="Produced" value={formatDate(batch.producedAt)} />
        <Detail label="Brand" value={brand.name} />
      </dl>

      <dl className="mt-4 grid gap-4 sm:grid-cols-4">
        <Detail label="Category" value={categoryLabel(batch.category)} />
        <Detail
          label="Expires"
          value={batch.expiryDate ? formatDate(batch.expiryDate) : "-"}
        />
        <Detail label="Regulatory number" value={batch.regulatoryNumber ?? "-"} />
        <Detail label="Manufacturer" value={batch.manufacturerName ?? "-"} />
      </dl>

      <Card title="Codes by status">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatusCard label="Unused" value={counts.UNUSED} />
          <StatusCard label="Claimed" value={counts.CLAIMED} />
          <StatusCard label="Burned" value={counts.BURNED} />
        </div>
      </Card>

      <Card title={`First ${codes.length} of ${batch.quantity} codes`}>
        <Table headers={["Code", "Status", "First scanned"]}>
          {codes.map((code) => (
            <tr key={code.id} className="border-b border-zinc-100 last:border-0">
              <td className="px-3 py-2 font-mono">{code.value}</td>
              <td className="px-3 py-2">
                <StatusBadge value={code.status} />
              </td>
              <td className="px-3 py-2 tabular-nums text-zinc-600">
                {code.firstScannedAt ? formatDate(code.firstScannedAt) : "-"}
              </td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white px-4 py-3">
      <dt className="text-xs uppercase tracking-wide text-zinc-500">{label}</dt>
      <dd className="mt-1 text-sm font-medium">{value}</dd>
    </div>
  );
}

function StatusCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white px-4 py-3 text-center">
      <p className="text-2xl font-semibold tabular-nums">{value}</p>
      <p className="mt-1 text-xs uppercase tracking-wide text-zinc-500">{label}</p>
    </div>
  );
}
