import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";

import { Card } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";
import { getCurrentBrand } from "@/lib/currentBrand";
import { prisma } from "@/lib/prisma";

import { DemoForm } from "./demo-form";

export const metadata = {
  title: "Demo scans | FakeCheck",
};

export default function DemoPage() {
  // The demo writes fake scans, so it only exists outside production.
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <PageShell
      title="Demo scans"
      description="Simulate scans from different phones to see how clone detection reacts."
      breadcrumb={
        <Link href="/" className="hover:underline">
          FakeCheck
        </Link>
      }
    >
      <Card>
        <Suspense fallback={<p className="text-sm text-zinc-600">Loading codes...</p>}>
          <DemoLoader />
        </Suspense>
      </Card>
    </PageShell>
  );
}

async function DemoLoader() {
  await connection();

  const brand = await getCurrentBrand();
  if (!brand) {
    redirect("/login");
  }

  const codes = brand
    ? await prisma.code.findMany({
        where: { batch: { brandId: brand.id } },
        orderBy: { createdAt: "asc" },
        take: 50,
        select: {
          value: true,
          status: true,
          batch: { select: { productName: true } },
        },
      })
    : [];

  return (
    <DemoForm
      codes={codes.map((code) => ({
        value: code.value,
        status: code.status,
        productName: code.batch.productName,
      }))}
    />
  );
}
