import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";

import type { ProductCategory } from "@/generated/prisma/client";

import { BrandShell } from "@/components/brand/BrandShell";
import { Button } from "@/components/ui/Button";
import { FormField, inputClassName } from "@/components/ui/FormField";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Stat } from "@/components/ui/Stat";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Table } from "@/components/ui/Table";
import { getCurrentUser } from "@/lib/auth";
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
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl px-6 py-16">
          <p className="text-[15px] text-muted-text">Loading dashboard...</p>
        </main>
      }
    >
      <BrandDashboard searchParams={searchParams} />
    </Suspense>
  );
}

async function BrandDashboard({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await connection();

  const [user, brand] = await Promise.all([
    getCurrentUser(),
    getCurrentBrand(),
  ]);
  if (!user || !brand) {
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
          {" / Analytics"}
        </nav>
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Analytics
        </h1>
        <p className="mt-2 text-[15px] text-muted-text">
          What happened with your codes in the last two weeks.
        </p>
      </header>

      {batches === 0 ? (
        <div className="mt-8 space-y-2.5">
          <p className="text-[15px] font-medium text-ink">
            {brand.name} has no batches yet.
          </p>
          <p className="text-sm leading-relaxed text-muted-text">
            Create your first batch and the numbers, the scans per day and the
            flags will show up here.
          </p>
          <p className="pt-1 text-sm">
            <Link
              href="/brand"
              className="font-medium text-ink underline decoration-border underline-offset-4 hover:decoration-ice"
            >
              Go to the batches
            </Link>
          </p>
        </div>
      ) : (
        <div className="mt-8 space-y-10">
          <form
            method="get"
            className="flex flex-wrap items-end gap-4 border-b border-border pb-7"
          >
            <div className="w-60">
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

          <section
            aria-label="Totals"
            className="grid grid-cols-2 border-b border-border divide-y divide-border sm:grid-cols-4 sm:divide-x sm:divide-y-0"
          >
            <Stat label="Batches" value={batches} className="pr-4 sm:pr-6" />
            <Stat label="Codes" value={codes} className="pl-4 sm:px-6" />
            <Stat label="Scans" value={scans} className="pr-4 sm:px-6" />
            <Stat label="Open flags" value={openFlags} className="pl-4 sm:pl-6" />
          </section>

          <section className="border-b border-border pb-8">
            <h2 className="mb-5 text-lg font-semibold tracking-tight text-ink">
              Scan outcomes
            </h2>
            <div className="grid gap-6 sm:grid-cols-3">
              <div className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium text-moss-text">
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
              <div className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium text-amber-text">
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
              <div className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium text-terracotta-text">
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
          </section>

          <div className="grid gap-10 lg:grid-cols-[1.4fr_0.6fr] lg:gap-0 lg:divide-x lg:divide-border">
            <section className="min-w-0 lg:pr-10">
              <h2 className="mb-4 text-lg font-semibold tracking-tight text-ink">
                Scans per batch
              </h2>
              <div className="border-t border-border">
                <Table
                  headers={[
                    "Batch",
                    "Genuine",
                    "Suspicious",
                    "Not found",
                    "Share",
                  ]}
                >
                  {perBatch.map((row) => {
                    const total = row.genuine + row.suspicious + row.notFound;
                    return (
                      <tr
                        key={row.batchId}
                        className="motion-safe:transition-colors hover:bg-white/[0.04]"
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
                        <td className="w-36 px-4 py-3.5">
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
              </div>
            </section>

            <section className="min-w-0 border-t border-border pt-8 lg:border-t-0 lg:pl-10 lg:pt-0">
              <h2 className="mb-4 text-lg font-semibold tracking-tight text-ink">
                Scans per day (last {DAYS} days)
              </h2>
              <div className="border-t border-border">
                <Table headers={["Day", "Scans"]}>
                  {scansPerDay.map((entry) => (
                    <tr
                      key={entry.day}
                      className="motion-safe:transition-colors hover:bg-white/[0.04]"
                    >
                      <td className="px-4 py-2.5 tabular-nums text-muted-text">
                        {entry.day}
                      </td>
                      <td className="px-4 py-2.5 tabular-nums font-medium text-ink">
                        {entry.count}
                      </td>
                    </tr>
                  ))}
                </Table>
              </div>
            </section>
          </div>

          <section className="border-t border-border pt-8">
            <h2 className="mb-4 text-lg font-semibold tracking-tight text-ink">
              Open flags
            </h2>
            <div className="border-t border-border">
              <Table
                headers={[
                  "Batch",
                  "Code",
                  "Type",
                  "Severity",
                  "Time",
                  "Details",
                  "",
                ]}
                empty="No open flags. Nothing needs your attention."
              >
                {flags.map((flag) => (
                  <tr
                    key={flag.id}
                    className="motion-safe:transition-colors hover:bg-white/[0.04]"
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
                    <td className="px-4 py-3.5 text-muted-text">
                      {flag.details}
                    </td>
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
            </div>
          </section>
        </div>
      )}
    </BrandShell>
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
