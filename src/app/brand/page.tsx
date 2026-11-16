import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";

import { BatchForm } from "@/app/brand/batch-form";
import { Card } from "@/components/ui/Card";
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
        <Link href="/" className="hover:underline">
          FakeCheck
        </Link>
      }
      actions={
        <Link
          href="/brand/dashboard"
          className="rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium transition hover:bg-zinc-100"
        >
          Statistics
        </Link>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card title="Your batches">
          <Suspense fallback={<p className="text-sm text-zinc-600">Loading batches...</p>}>
            <BatchList />
          </Suspense>
        </Card>

        <Card
          title="Create a batch"
          description="Codes are generated as soon as the batch is created."
        >
          <BatchForm />
        </Card>
      </div>
    </PageShell>
  );
}

async function BatchList() {
  await connection();

  const brand = await getCurrentBrand();

  if (!brand) {
    redirect("/login");
  }

  const batches = await prisma.batch.findMany({
    where: { brandId: brand.id },
    orderBy: { createdAt: "desc" },
  });

  if (batches.length === 0) {
    return (
      <div className="space-y-2">
        <p className="text-sm font-medium">
          {brand.name} has no batches yet.
        </p>
        <p className="text-sm text-zinc-600">
          Use the form next to this box to create your first batch. The codes
          are generated straight away and you can print them as a QR sheet.
        </p>
      </div>
    );
  }

  return (
    <>
      <p className="mb-3 text-sm text-zinc-600">
        Signed in as <span className="font-medium">{brand.name}</span>
      </p>
      <Table
        headers={["Product", "Quantity", "Region", "Produced", "Created"]}
      >
        {batches.map((batch) => (
          <tr key={batch.id} className="border-b border-zinc-100 last:border-0">
            <td className="px-3 py-2">
              <Link
                href={`/brand/batches/${batch.id}`}
                className="font-medium hover:underline"
              >
                {batch.productName}
              </Link>
            </td>
            <td className="px-3 py-2 tabular-nums">{batch.quantity}</td>
            <td className="px-3 py-2">{batch.expectedRegion}</td>
            <td className="px-3 py-2 tabular-nums">
              {formatDate(batch.producedAt)}
            </td>
            <td className="px-3 py-2 tabular-nums">
              {formatDate(batch.createdAt)}
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
