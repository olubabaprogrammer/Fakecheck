import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";
import { PageShell } from "@/components/ui/PageShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Table } from "@/components/ui/Table";
import { requireRegulatorUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

import { markReportReviewed } from "./actions";

export const metadata = {
  title: "Regulator | FakeCheck",
};

const SEVERITIES = ["LOW", "MEDIUM", "HIGH"] as const;
const REPORTS_LIMIT = 20;

type Filters = {
  from: string;
  to: string;
  severity: string;
};

export default function RegulatorPage({
  searchParams,
}: PageProps<"/regulator">) {
  return (
    <PageShell
      title="Regulator view"
      description="Clones and fake products reported across all brands."
      breadcrumb={
        <Link href="/" className="hover:underline">
          FakeCheck
        </Link>
      }
    >
      <Suspense fallback={<p className="text-sm text-zinc-600">Loading data...</p>}>
        <RegulatorData searchParams={searchParams} />
      </Suspense>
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
  };

  const createdAt = dateFilter(filters);
  const severity = SEVERITIES.includes(
    filters.severity as (typeof SEVERITIES)[number],
  )
    ? filters.severity
    : "";

  const flagWhere = {
    ...(createdAt ? { createdAt } : {}),
    ...(severity ? { severity: severity as "LOW" } : {}),
  };
  const reportWhere = createdAt ? { createdAt } : {};

  const [flags, scans, reportCounts, reports] = await Promise.all([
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
      where: createdAt ? { scannedAt: createdAt } : {},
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
      },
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

  return (
    <div className="space-y-6">
      <Card title="Filters">
        <form method="get" className="grid gap-4 sm:grid-cols-4">
          <FormField label="From" htmlFor="from">
            <input
              id="from"
              name="from"
              type="date"
              defaultValue={filters.from}
              className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
            />
          </FormField>
          <FormField label="To" htmlFor="to">
            <input
              id="to"
              name="to"
              type="date"
              defaultValue={filters.to}
              className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
            />
          </FormField>
          <FormField label="Severity" htmlFor="severity">
            <select
              id="severity"
              name="severity"
              defaultValue={filters.severity}
              className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm"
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
            <Button type="submit">Apply</Button>
          </div>
        </form>
      </Card>

      <Card title="Hotspots by state">
        <Table
          headers={[
            "State",
            "Flags",
            "Suspicious scans",
            "Not found scans",
            "Reports",
          ]}
        >
          {hotspots.map((row) => (
            <tr key={row.region} className="border-b border-zinc-100 last:border-0">
              <td className="px-3 py-2">{row.region}</td>
              <td className="px-3 py-2 tabular-nums">{row.flags}</td>
              <td className="px-3 py-2 tabular-nums">{row.suspiciousScans}</td>
              <td className="px-3 py-2 tabular-nums">{row.notFoundScans}</td>
              <td className="px-3 py-2 tabular-nums">{row.reports}</td>
            </tr>
          ))}
        </Table>
      </Card>

      <Card title="Latest flags">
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
        >
          {flags.map((flag) => (
            <tr key={flag.id} className="border-b border-zinc-100 last:border-0">
              <td className="px-3 py-2">{flag.batch?.brand.name ?? "-"}</td>
              <td className="px-3 py-2">{flag.batch?.productName ?? "-"}</td>
              <td className="px-3 py-2 font-mono">{flag.code?.value ?? "-"}</td>
              <td className="px-3 py-2">
                <StatusBadge value={flag.type} />
              </td>
              <td className="px-3 py-2">
                <StatusBadge value={flag.severity} />
              </td>
              <td className="px-3 py-2 tabular-nums">
                {flag.createdAt.toISOString().slice(0, 10)}
              </td>
              <td className="px-3 py-2 text-zinc-600">{flag.details}</td>
              <td className="px-3 py-2">{flag.resolved ? "Yes" : "No"}</td>
            </tr>
          ))}
        </Table>
      </Card>

      <Card title="Latest reports">
        {reports.length === 0 ? (
          <p className="text-sm text-zinc-600">
            No reports yet. They arrive through the public report form.
          </p>
        ) : (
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
              <tr key={report.id} className="border-b border-zinc-100 last:border-0">
                <td className="px-3 py-2">{report.productName}</td>
                <td className="px-3 py-2">{report.shopName}</td>
                <td className="px-3 py-2">{report.region}</td>
                <td className="px-3 py-2 text-zinc-600">
                  {report.description}
                </td>
                <td className="px-3 py-2 font-mono">
                  {report.codeEntered ?? "-"}
                </td>
                <td className="px-3 py-2 tabular-nums">
                  {report.createdAt.toISOString().slice(0, 10)}
                </td>
                <td className="px-3 py-2">
                  <StatusBadge value={report.status} />
                </td>
                <td className="px-3 py-2">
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
        )}
      </Card>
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
