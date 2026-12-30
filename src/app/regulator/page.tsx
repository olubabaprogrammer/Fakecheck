import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";

import { Button } from "@/components/ui/Button";
import { FormField, inputClassName } from "@/components/ui/FormField";
import { PageShell } from "@/components/ui/PageShell";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Table } from "@/components/ui/Table";
import {
  categoryLabels,
  isProductCategory,
  PRODUCT_CATEGORIES,
} from "@/lib/categories";
import { requireRegulatorUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

import { markReportReviewed } from "./actions";
import { BrandVerificationCard } from "./brand-verification-card";

export const metadata = {
  title: "Regulator | FakeCheck",
};

const SEVERITIES = ["LOW", "MEDIUM", "HIGH"] as const;
const REPORTS_LIMIT = 20;

type Filters = {
  from: string;
  to: string;
  severity: string;
  category: string;
};

export default function RegulatorPage({
  searchParams,
}: PageProps<"/regulator">) {
  return (
    <PageShell
      title="Regulator view"
      description="Brand approvals, and clones and fake products reported across all brands."
      breadcrumb={
        <Link
          href="/"
          className="hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
        >
          FakeCheck
        </Link>
      }
    >
      <div className="space-y-10">
        <Suspense
          fallback={
            <p className="text-[15px] text-muted-text">Loading brands...</p>
          }
        >
          <BrandVerificationCard />
        </Suspense>
        <div className="border-t border-border pt-8">
          <Suspense
            fallback={
              <p className="text-[15px] text-muted-text">Loading data...</p>
            }
          >
            <RegulatorData searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </PageShell>
  );
}

async function RegulatorData({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await requireRegulatorUser();
  await connection();

  const query = await searchParams;
  const filters: Filters = {
    from: first(query.from),
    to: first(query.to),
    severity: first(query.severity),
    category: first(query.category),
  };

  const createdAt = dateFilter(filters);
  const severity = SEVERITIES.includes(
    filters.severity as (typeof SEVERITIES)[number],
  )
    ? filters.severity
    : "";
  const category =
    filters.category && isProductCategory(filters.category)
      ? filters.category
      : "";

  const flagWhere = {
    ...(createdAt ? { createdAt } : {}),
    ...(severity ? { severity: severity as "LOW" } : {}),
    ...(category ? { batch: { category } } : {}),
  };
  const reportWhere = {
    ...(createdAt ? { createdAt } : {}),
    ...(category ? { category } : {}),
  };
  const scanWhere = {
    ...(createdAt ? { scannedAt: createdAt } : {}),
    ...(category ? { code: { batch: { category } } } : {}),
  };

  const [
    flags,
    scans,
    reportCounts,
    reports,
    breakdownFlags,
    breakdownScans,
    breakdownReports,
  ] = await Promise.all([
    prisma.flag.findMany({
      where: flagWhere,
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        codeId: true,
        type: true,
        severity: true,
        details: true,
        createdAt: true,
        resolved: true,
        batch: {
          select: {
            productName: true,
            brand: { select: { name: true } },
          },
        },
        code: { select: { value: true } },
      },
    }),
    prisma.scanEvent.findMany({
      where: scanWhere,
      select: { codeId: true, region: true, result: true, scannedAt: true },
    }),
    prisma.report.groupBy({
      by: ["region"],
      where: reportWhere,
      _count: true,
    }),
    prisma.report.findMany({
      where: reportWhere,
      orderBy: { createdAt: "desc" },
      take: REPORTS_LIMIT,
      select: {
        id: true,
        productName: true,
        shopName: true,
        region: true,
        description: true,
        codeEntered: true,
        createdAt: true,
        status: true,
        category: true,
      },
    }),
    // The breakdown by category always shows every category, so it uses its
    // own queries without the category filter.
    prisma.flag.findMany({
      where: {
        ...(createdAt ? { createdAt } : {}),
        ...(severity ? { severity: severity as "LOW" } : {}),
      },
      select: { batch: { select: { category: true } } },
    }),
    prisma.scanEvent.findMany({
      where: createdAt ? { scannedAt: createdAt } : {},
      select: {
        result: true,
        code: { select: { batch: { select: { category: true } } } },
      },
    }),
    prisma.report.groupBy({
      by: ["category"],
      where: createdAt ? { createdAt } : {},
      _count: true,
    }),
  ]);

  const codeIds = [
    ...new Set(
      flags.map((flag) => flag.codeId).filter((id): id is string => Boolean(id)),
    ),
  ];

  const codeScans = codeIds.length
    ? await prisma.scanEvent.findMany({
        where: { codeId: { in: codeIds } },
        select: { codeId: true, region: true, scannedAt: true },
      })
    : [];

  const regionByCode = new Map<string, { region: string; at: Date }>();
  for (const scan of codeScans) {
    if (!scan.codeId || !scan.region) continue;
    const current = regionByCode.get(scan.codeId);
    if (!current || scan.scannedAt > current.at) {
      regionByCode.set(scan.codeId, { region: scan.region, at: scan.scannedAt });
    }
  }

  const hotspots = buildHotspots(flags, scans, regionByCode, reportCounts);
  const maxHotspotLoad = Math.max(
    1,
    ...hotspots.map(
      (row) => row.flags + row.suspiciousScans + row.notFoundScans + row.reports,
    ),
  );
  const byCategory = buildCategoryBreakdown(
    breakdownFlags,
    breakdownScans,
    breakdownReports,
  );

  return (
    <div className="space-y-10">
      <form
        method="get"
        className="grid gap-4 border-b border-border pb-8 sm:grid-cols-2 lg:grid-cols-5"
      >
        <FormField label="From" htmlFor="from">
          <input
            id="from"
            name="from"
            type="date"
            defaultValue={filters.from}
            className={inputClassName}
          />
        </FormField>
        <FormField label="To" htmlFor="to">
          <input
            id="to"
            name="to"
            type="date"
            defaultValue={filters.to}
            className={inputClassName}
          />
        </FormField>
        <FormField label="Category" htmlFor="category">
          <select
            id="category"
            name="category"
            defaultValue={filters.category}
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
        <FormField label="Severity" htmlFor="severity">
          <select
            id="severity"
            name="severity"
            defaultValue={filters.severity}
            className={inputClassName}
          >
            <option value="">Any</option>
            {SEVERITIES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </FormField>
        <div className="flex items-end">
          <Button type="submit" className="w-full sm:w-auto">
            Apply
          </Button>
        </div>
      </form>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-0 lg:divide-x lg:divide-border">
        <section className="min-w-0 lg:pr-10">
          <h2 className="mb-4 text-lg font-normal tracking-[-0.02em] text-ink">
            Hotspots by state
          </h2>
          <div className="border-t border-border">
            <Table
              headers={[
                "State",
                "Flags",
                "Suspicious",
                "Not found",
                "Reports",
                "Activity",
              ]}
              empty="No activity for these filters."
            >
              {hotspots.map((row) => {
                const total =
                  row.flags +
                  row.suspiciousScans +
                  row.notFoundScans +
                  row.reports;
                return (
                  <tr
                    key={row.region}
                    className="motion-safe:transition-colors hover:bg-white/[0.04]"
                  >
                    <td className="px-4 py-3.5 font-medium text-ink">
                      {row.region}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-ink">
                      {row.flags}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-amber-text">
                      {row.suspiciousScans}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-terracotta-text">
                      {row.notFoundScans}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-muted-text">
                      {row.reports}
                    </td>
                    <td className="w-28 px-4 py-3.5">
                      <ProgressBar
                        value={total}
                        max={maxHotspotLoad}
                        tone={row.flags > 0 ? "terracotta" : "amber"}
                        label={`${row.region} incident share`}
                      />
                    </td>
                  </tr>
                );
              })}
            </Table>
          </div>
        </section>

        <section className="min-w-0 border-t border-border pt-8 lg:border-t-0 lg:pl-10 lg:pt-0">
          <h2 className="mb-4 text-lg font-normal tracking-[-0.02em] text-ink">
            By category
          </h2>
          <div className="border-t border-border">
            <Table
              headers={[
                "Category",
                "Flags",
                "Suspicious",
                "Not found",
                "Reports",
              ]}
            >
              {byCategory.map((row) => (
                <tr
                  key={row.category}
                  className="motion-safe:transition-colors hover:bg-white/[0.04]"
                >
                  <td className="px-4 py-3.5 font-medium text-ink">
                    {row.label}
                  </td>
                  <td className="px-4 py-3.5 tabular-nums text-ink">
                    {row.flags}
                  </td>
                  <td className="px-4 py-3.5 tabular-nums text-amber-text">
                    {row.suspiciousScans}
                  </td>
                  <td className="px-4 py-3.5 tabular-nums text-terracotta-text">
                    {row.notFoundScans}
                  </td>
                  <td className="px-4 py-3.5 tabular-nums text-muted-text">
                    {row.reports}
                  </td>
                </tr>
              ))}
            </Table>
          </div>
        </section>
      </div>

      <section className="border-t border-border pt-8">
        <h2 className="mb-4 text-lg font-normal tracking-[-0.02em] text-ink">
          Latest flags
        </h2>
        <div className="border-t border-border">
          <Table
            headers={[
              "Brand",
              "Batch",
              "Code",
              "Type",
              "Severity",
              "Time",
              "Details",
              "Resolved",
            ]}
            empty="No flags for these filters."
          >
            {flags.map((flag) => (
              <tr
                key={flag.id}
                className="motion-safe:transition-colors hover:bg-white/[0.04]"
              >
                <td className="px-4 py-3.5 font-medium text-ink">
                  {flag.batch?.brand.name ?? "-"}
                </td>
                <td className="px-4 py-3.5 text-ink">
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
                  {flag.createdAt.toISOString().slice(0, 10)}
                </td>
                <td className="px-4 py-3.5 text-muted-text">{flag.details}</td>
                <td className="px-4 py-3.5 text-muted-text">
                  {flag.resolved ? "Yes" : "No"}
                </td>
              </tr>
            ))}
          </Table>
        </div>
      </section>

      <section className="border-t border-border pt-8">
        <h2 className="mb-4 text-lg font-normal tracking-[-0.02em] text-ink">
          Latest reports
        </h2>
        {reports.length === 0 ? (
          <p className="text-[15px] text-muted-text">
            No reports yet. They arrive through the public report form.
          </p>
        ) : (
          <div className="border-t border-border">
            <Table
              headers={[
                "Product",
                "Shop",
                "State",
                "Description",
                "Code",
                "Time",
                "Status",
                "",
              ]}
            >
              {reports.map((report) => (
                <tr
                  key={report.id}
                  className="motion-safe:transition-colors hover:bg-white/[0.04]"
                >
                  <td className="px-4 py-3.5 font-medium text-ink">
                    {report.productName}
                  </td>
                  <td className="px-4 py-3.5 text-ink">{report.shopName}</td>
                  <td className="px-4 py-3.5 text-muted-text">{report.region}</td>
                  <td className="px-4 py-3.5 text-muted-text">
                    {report.description}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-sm tracking-[0.06em] text-ink">
                    {report.codeEntered ?? "-"}
                  </td>
                  <td className="px-4 py-3.5 tabular-nums text-muted-text">
                    {report.createdAt.toISOString().slice(0, 10)}
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge value={report.status} />
                  </td>
                  <td className="px-4 py-3.5">
                    {report.status === "NEW" ? (
                      <form action={markReportReviewed}>
                        <input type="hidden" name="reportId" value={report.id} />
                        <Button type="submit" variant="secondary">
                          Mark reviewed
                        </Button>
                      </form>
                    ) : null}
                  </td>
                </tr>
              ))}
            </Table>
          </div>
        )}
      </section>
    </div>
  );
}

function first(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

function dateFilter(filters: Filters) {
  const from = filters.from ? new Date(`${filters.from}T00:00:00.000Z`) : null;
  const to = filters.to ? new Date(`${filters.to}T23:59:59.999Z`) : null;

  if (!from && !to) {
    return undefined;
  }

  if (from && to) {
    return { gte: from, lte: to };
  }
  if (from) {
    return { gte: from };
  }
  return { lte: to! };
}

type CategoryRow = {
  category: string;
  label: string;
  flags: number;
  suspiciousScans: number;
  notFoundScans: number;
  reports: number;
};

/**
 * Flags, scans and reports per category.
 *
 * A scan of a code that does not exist has no category (nobody can say what
 * an unknown code was supposed to be), and a report without a category has
 * none either. Those rows are counted as "Unknown".
 */
function buildCategoryBreakdown(
  flags: { batch: { category: string } | null }[],
  scans: {
    result: string;
    code: { batch: { category: string } } | null;
  }[],
  reports: { category: string | null; _count: number }[],
): CategoryRow[] {
  const rows = new Map<string, CategoryRow>();

  const row = (category: string | null): CategoryRow => {
    const key = category ?? "UNKNOWN";
    const existing = rows.get(key);
    if (existing) return existing;
    const created: CategoryRow = {
      category: key,
      label: category ? categoryLabels[category as never] ?? category : "Unknown",
      flags: 0,
      suspiciousScans: 0,
      notFoundScans: 0,
      reports: 0,
    };
    rows.set(key, created);
    return created;
  };

  for (const flag of flags) {
    row(flag.batch?.category ?? null).flags += 1;
  }

  for (const scan of scans) {
    const category = scan.code ? scan.code.batch.category : null;
    if (scan.result === "SUSPICIOUS") {
      row(category).suspiciousScans += 1;
    }
    if (scan.result === "NOT_FOUND") {
      row(category).notFoundScans += 1;
    }
  }

  for (const report of reports) {
    row(report.category).reports += report._count;
  }

  return Array.from(rows.values()).sort((a, b) => b.flags - a.flags);
}

type HotspotRow = {
  region: string;
  flags: number;
  suspiciousScans: number;
  notFoundScans: number;
  reports: number;
};

function buildHotspots(
  flags: { codeId: string | null }[],
  scans: { region: string | null; result: string }[],
  regionByCode: Map<string, { region: string; at: Date }>,
  reportCounts: { region: string; _count: number }[],
): HotspotRow[] {
  const rows = new Map<string, HotspotRow>();

  const row = (region: string): HotspotRow => {
    const existing = rows.get(region);
    if (existing) return existing;
    const created: HotspotRow = {
      region,
      flags: 0,
      suspiciousScans: 0,
      notFoundScans: 0,
      reports: 0,
    };
    rows.set(region, created);
    return created;
  };

  for (const flag of flags) {
    if (!flag.codeId) continue;
    const region = regionByCode.get(flag.codeId);
    if (region) {
      row(region.region).flags += 1;
    }
  }

  for (const scan of scans) {
    if (!scan.region) continue;
    if (scan.result === "SUSPICIOUS") {
      row(scan.region).suspiciousScans += 1;
    }
    if (scan.result === "NOT_FOUND") {
      row(scan.region).notFoundScans += 1;
    }
  }

  for (const count of reportCounts) {
    row(count.region).reports += count._count;
  }

  return Array.from(rows.values()).sort(
    (a, b) =>
      b.flags - a.flags ||
      b.suspiciousScans - a.suspiciousScans ||
      a.region.localeCompare(b.region),
  );
}
