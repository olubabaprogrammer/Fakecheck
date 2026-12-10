import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";

import type { ProductCategory } from "@/generated/prisma/client";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FormField, inputClassName } from "@/components/ui/FormField";
import { PageShell } from "@/components/ui/PageShell";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Stat } from "@/components/ui/Stat";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Table } from "@/components/ui/Table";
import {
  categoryLabels,
  isProductCategory,
  PRODUCT_CATEGORIES,
} from "@/lib/categories";
import { getCurrentBrand } from "@/lib/currentBrand";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";

import { markFlagResolved } from "./actions";

export const metadata = {
  title: "Brand dashboard | FakeCheck",
};

const DAYS = 14;

export default function BrandDashboardPage({
  searchParams,
}: PageProps<"/brand/dashboard">) {
  return (
    <PageShell
      title="Dashboard"
      description="What happened with your codes in the last two weeks."
      breadcrumb={
        <>
          <Link
            href="/"
            className="hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
          >
            FakeCheck
          </Link>
          {" / "}
          <Link
            href="/brand"
            className="hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
          >
            Brand
          </Link>
          {" / Dashboard"}
        </>
      }
    >
      <Suspense
        fallback={
          <p className="text-[15px] text-muted-text">Loading dashboard...</p>
        }
      >
        <BrandDashboard searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

async function BrandDashboard({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await connection();

  const brand = await getCurrentBrand();
  if (!brand) {
    redirect("/login");
  }

  const query = await searchParams;
  const rawCategory = Array.isArray(query.category)
    ? query.category[0]
    : query.category;
  const category: ProductCategory | "" =
    rawCategory && isProductCategory(rawCategory)
      ? (rawCategory as ProductCategory)
      : "";

  // Every number on this page belongs to the brand of the signed in user.
  // The category filter narrows them down further.
  const categoryFilter = category ? { category } : {};
  const brandFilter = {
    code: { batch: { brandId: brand.id, ...categoryFilter } },
  };
  const flagFilter = { batch: { brandId: brand.id, ...categoryFilter } };
  const startOfWindow = new Date();
  startOfWindow.setUTCHours(0, 0, 0, 0);
  startOfWindow.setUTCDate(startOfWindow.getUTCDate() - (DAYS - 1));

  const [batches, codes, scans, openFlags, flags, windowScans] =
    await Promise.all([
      prisma.batch.count({ where: { brandId: brand.id, ...categoryFilter } }),
      prisma.code.count({
        where: { batch: { brandId: brand.id, ...categoryFilter } },
      }),
      prisma.scanEvent.count({ where: brandFilter }),
      prisma.flag.count({ where: { ...flagFilter, resolved: false } }),
      prisma.flag.findMany({
        where: { ...flagFilter, resolved: false },
        orderBy: { createdAt: "desc" },
        take: 50,
        select: {
          id: true,
          type: true,
          severity: true,
          details: true,
          createdAt: true,
          batch: { select: { productName: true } },
          code: { select: { value: true } },
        },
      }),
      prisma.scanEvent.findMany({
        where: { ...brandFilter, scannedAt: { gte: startOfWindow } },
        select: { scannedAt: true, result: true },
      }),
    ]);

  const scansPerDay = countPerDay(windowScans, startOfWindow, DAYS);
  const perBatch = await batchScanCounts(brand.id, category);

  const outcomeTotals = perBatch.reduce(
    (acc, row) => ({
      genuine: acc.genuine + row.genuine,
      suspicious: acc.suspicious + row.suspicious,
      notFound: acc.notFound + row.notFound,
    }),
    { genuine: 0, suspicious: 0, notFound: 0 },
  );
  const outcomeSum =
    outcomeTotals.genuine + outcomeTotals.suspicious + outcomeTotals.notFound;

  if (batches === 0) {
    return (
      <Card title="Nothing to show yet">
        <div className="space-y-2.5">
          <p className="text-[15px] font-medium text-ink">
            {brand.name} has no batches yet.
          </p>
          <p className="text-[15px] leading-relaxed text-muted-text">
            Create your first batch and the numbers, the scans per day and the
            flags will show up here.
          </p>
          <p className="pt-1 text-sm">
            <Link
              href="/brand"
              className="font-medium text-ink underline decoration-border underline-offset-4 hover:decoration-moss focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
            >
              Go to the batches
            </Link>
          </p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      <Card title="Filters">
        <form method="get" className="flex flex-wrap items-end gap-4">
          <div className="w-56">
            <FormField label="Category" htmlFor="category">
              <select
                id="category"
                name="category"
                defaultValue={category}
                className={inputClassName}
              >
                <option value="">All categories</option>
                {PRODUCT_CATEGORIES.map((value) => (
                  <option key={value} value={value}>
                    {categoryLabels[value]}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <Button type="submit">Apply</Button>
        </form>
      </Card>

      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Batches" value={batches} />
        <Stat label="Codes" value={codes} />
        <Stat label="Scans" value={scans} />
        <Stat label="Open flags" value={openFlags} />
      </section>

      <Card title="Scan outcomes">
        <div className="grid gap-6 sm:grid-cols-3">
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-[0.12em] text-moss-text">
                GENUINE
              </span>
              <span className="text-2xl font-extralight tabular-nums text-ink">
                {outcomeTotals.genuine}
              </span>
            </div>
            <ProgressBar
              value={outcomeTotals.genuine}
              max={outcomeSum}
              tone="moss"
              label="Genuine scans share"
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-[0.12em] text-amber-text">
                SUSPICIOUS
              </span>
              <span className="text-2xl font-extralight tabular-nums text-ink">
                {outcomeTotals.suspicious}
              </span>
            </div>
            <ProgressBar
              value={outcomeTotals.suspicious}
              max={outcomeSum}
              tone="amber"
              label="Suspicious scans share"
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-[0.12em] text-terracotta-text">
                NOT FOUND
              </span>
              <span className="text-2xl font-extralight tabular-nums text-ink">
                {outcomeTotals.notFound}
              </span>
            </div>
            <ProgressBar
              value={outcomeTotals.notFound}
              max={outcomeSum}
              tone="terracotta"
              label="Not found scans share"
            />
          </div>
        </div>
      </Card>

      <Card title={`Scans per day (last ${DAYS} days)`}>
        <Table headers={["Day", "Scans"]}>
          {scansPerDay.map((entry) => (
            <tr
              key={entry.day}
              className="motion-safe:transition-colors hover:bg-muted/40"
            >
              <td className="px-4 py-3 tabular-nums text-muted-text">
                {entry.day}
              </td>
              <td className="px-4 py-3 tabular-nums font-medium text-ink">
                {entry.count}
              </td>
            </tr>
          ))}
        </Table>
      </Card>

      <Card title="Scans per batch">
        <Table headers={["Batch", "Genuine", "Suspicious", "Not found", "Share"]}>
          {perBatch.map((row) => {
            const total = row.genuine + row.suspicious + row.notFound;
            return (
              <tr
                key={row.batchId}
                className="motion-safe:transition-colors hover:bg-muted/40"
              >
                <td className="px-4 py-3.5 font-medium text-ink">
                  {row.productName}
                </td>
                <td className="px-4 py-3.5 tabular-nums text-moss-text">
                  {row.genuine}
                </td>
                <td className="px-4 py-3.5 tabular-nums text-amber-text">
                  {row.suspicious}
                </td>
                <td className="px-4 py-3.5 tabular-nums text-terracotta-text">
                  {row.notFound}
                </td>
                <td className="w-40 px-4 py-3.5">
                  <ProgressBar
                    value={row.genuine}
                    max={total}
                    tone="moss"
                    label={`${row.productName} genuine share`}
                  />
                </td>
              </tr>
            );
          })}
        </Table>
      </Card>

      <Card title="Open flags">
        <Table headers={["Batch", "Code", "Type", "Severity", "Time", "Details", ""]}>
          {flags.map((flag) => (
            <tr
              key={flag.id}
              className="motion-safe:transition-colors hover:bg-muted/40"
            >
              <td className="px-4 py-3.5 font-medium text-ink">
                {flag.batch?.productName ?? "-"}
              </td>
              <td className="px-4 py-3.5 font-mono text-sm tracking-[0.06em] text-ink">
                {flag.code?.value ?? "-"}
              </td>
              <td className="px-4 py-3.5">
                <StatusBadge value={flag.type} />
              </td>
              <td className="px-4 py-3.5">
                <StatusBadge value={flag.severity} />
              </td>
              <td className="px-4 py-3.5 tabular-nums text-muted-text">
                {formatDate(flag.createdAt)}
              </td>
              <td className="px-4 py-3.5 text-muted-text">{flag.details}</td>
              <td className="px-4 py-3.5">
                <form action={markFlagResolved}>
                  <input type="hidden" name="flagId" value={flag.id} />
                  <Button type="submit" variant="secondary">
                    Mark resolved
                  </Button>
                </form>
              </td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}

function countPerDay(
  scans: { scannedAt: Date }[],
  start: Date,
  days: number,
): { day: string; count: number }[] {
  const counts = new Map<string, number>();

  for (const scan of scans) {
    const day = scan.scannedAt.toISOString().slice(0, 10);
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }

  const rows: { day: string; count: number }[] = [];
  for (let index = 0; index < days; index++) {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    const day = date.toISOString().slice(0, 10);
    rows.push({ day, count: counts.get(day) ?? 0 });
  }

  return rows;
}

async function batchScanCounts(brandId: string, category: ProductCategory | "") {
  const categoryFilter = category ? { category } : {};

  const batches = await prisma.batch.findMany({
    where: { brandId, ...categoryFilter },
    select: { id: true, productName: true },
    orderBy: { createdAt: "desc" },
  });

  const codes = await prisma.code.findMany({
    where: { batch: { brandId, ...categoryFilter } },
    select: { id: true, batchId: true },
  });

  const batchByCode = new Map(codes.map((code) => [code.id, code.batchId]));

  const grouped = await prisma.scanEvent.groupBy({
    by: ["codeId", "result"],
    where: { codeId: { in: codes.map((code) => code.id) } },
    _count: true,
  });

  const counts = new Map<
    string,
    { genuine: number; suspicious: number; notFound: number }
  >();

  for (const batch of batches) {
    counts.set(batch.id, { genuine: 0, suspicious: 0, notFound: 0 });
  }

  for (const group of grouped) {
    const batchId = group.codeId ? batchByCode.get(group.codeId) : undefined;
    if (!batchId) continue;
    const row = counts.get(batchId);
    if (!row) continue;

    if (group.result === "GENUINE") row.genuine += group._count;
    if (group.result === "SUSPICIOUS") row.suspicious += group._count;
    if (group.result === "NOT_FOUND") row.notFound += group._count;
  }

  return batches.map((batch) => ({
    batchId: batch.id,
    productName: batch.productName,
    ...counts.get(batch.id)!,
  }));
}
