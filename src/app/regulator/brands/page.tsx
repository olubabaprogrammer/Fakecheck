import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { PageShell } from "@/components/ui/PageShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Table } from "@/components/ui/Table";
import { requireRegulatorUser } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import type { BrandStatusValue } from "@/lib/verification";

export const metadata = {
  title: "Brand verification | FakeCheck",
};

const BRANDS_LIMIT = 100;

/** Approved brands that changed their details after a regulator approved them. */
const UPDATED_WHERE = {
  status: "APPROVED",
  changedSinceApprovalAt: { not: null },
} as const;

const tabs: { status: BrandStatusValue | "UPDATED"; label: string; empty: string }[] = [
  {
    status: "PENDING",
    label: "Pending review",
    empty: "No brands are waiting for review.",
  },
  {
    status: "NEEDS_INFO",
    label: "Needs info",
    empty: "No brands have been asked for more information.",
  },
  { status: "APPROVED", label: "Approved", empty: "No approved brands yet." },
  {
    status: "UPDATED",
    label: "Updated since approval",
    empty: "No approved brand has changed its details.",
  },
  { status: "REJECTED", label: "Rejected", empty: "No rejected brands." },
  {
    status: "NOT_SUBMITTED",
    label: "Not submitted",
    empty: "Every brand has submitted its details.",
  },
];

const linkClassName =
  "font-medium text-ink underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice";

export default function BrandsPage({
  searchParams,
}: PageProps<"/regulator/brands">) {
  return (
    <PageShell
      title="Brand verification"
      description="Check the details and certificates of each brand, then decide."
      breadcrumb={
        <>
          <Link
            href="/regulator"
            className="hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
          >
            Regulator view
          </Link>
          {" / Brand verification"}
        </>
      }
    >
      <Suspense
        fallback={<p className="text-[15px] text-muted-text">Loading brands...</p>}
      >
        <BrandList searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

function RowBadges({ status, updated }: { status: string; updated: boolean }) {
  return (
    <span className="flex flex-wrap gap-2">
      <StatusBadge value={status} />
      {updated ? <StatusBadge value="Updated since approval" /> : null}
    </span>
  );
}

async function BrandList({
  searchParams,
}: Pick<PageProps<"/regulator/brands">, "searchParams">) {
  await requireRegulatorUser();
  await connection();

  const query = await searchParams;
  const tab = tabs.find((item) => item.status === query.status) ?? tabs[0];

  const [groups, updated, brands] = await Promise.all([
    prisma.brand.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.brand.count({ where: UPDATED_WHERE }),
    prisma.brand.findMany({
      where: tab.status === "UPDATED" ? UPDATED_WHERE : { status: tab.status },
      orderBy:
        tab.status === "PENDING"
          ? [
              { verification: { submittedAt: { sort: "asc", nulls: "first" } } },
              { createdAt: "asc" },
            ]
          : tab.status === "UPDATED"
            ? [{ changedSinceApprovalAt: "asc" }]
            : [
              { verification: { submittedAt: { sort: "desc", nulls: "last" } } },
              { createdAt: "desc" },
            ],
      take: BRANDS_LIMIT,
      select: {
        id: true,
        name: true,
        status: true,
        changedSinceApprovalAt: true,
        verification: { select: { companyName: true, submittedAt: true } },
      },
    }),
  ]);

  const countOf = (status: string) =>
    status === "UPDATED"
      ? updated
      : (groups.find((group) => group.status === status)?._count._all ?? 0);
  const total = countOf(tab.status);

  const rows = brands.map((brand) => ({
    id: brand.id,
    name: brand.verification?.companyName || brand.name,
    status: brand.status.replace("_", " "),
    updated: brand.status === "APPROVED" && brand.changedSinceApprovalAt !== null,
    submitted: brand.verification?.submittedAt
      ? formatDate(brand.verification.submittedAt)
      : "-",
  }));

  return (
    <>
      <nav aria-label="Brands by status" className="mb-6 flex flex-wrap gap-2">
        {tabs.map((item) => (
          <Link
            key={item.status}
            href={`/regulator/brands?status=${item.status}`}
            aria-current={item === tab ? "page" : undefined}
            className={`inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-3.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice ${
              item === tab
                ? "bg-white/[0.14] text-ink"
                : "text-muted-text hover:text-ink"
            }`}
          >
            {item.label}
            <span className="tabular-nums">{countOf(item.status)}</span>
          </Link>
        ))}
      </nav>

      {/* A table is too wide for a phone: the link would be off screen. */}
      {rows.length > 0 ? (
        <ul className="divide-y divide-border border-y border-border sm:hidden">
          {rows.map((row) => (
            <li key={row.id} className="space-y-2 py-4">
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 font-medium break-words text-ink">{row.name}</p>
                <RowBadges status={row.status} updated={row.updated} />
              </div>
              <p className="text-sm text-muted-text">Submitted: {row.submitted}</p>
              <Link
                href={`/regulator/brands/${row.id}`}
                aria-label={`Review ${row.name}`}
                className={`inline-flex min-h-11 items-center ${linkClassName}`}
              >
                Review
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      <div className={rows.length > 0 ? "hidden sm:block" : ""}>
        <Table headers={["Company", "Submitted", "Status", ""]} empty={tab.empty}>
          {rows.map((row) => (
            <tr key={row.id}>
              <td className="px-4 py-3 font-medium break-words text-ink">{row.name}</td>
              <td className="px-4 py-3 whitespace-nowrap text-muted-text">
                {row.submitted}
              </td>
              <td className="px-4 py-3">
                <RowBadges status={row.status} updated={row.updated} />
              </td>
              <td className="px-4 py-3 text-right">
                <Link
                  href={`/regulator/brands/${row.id}`}
                  aria-label={`Review ${row.name}`}
                  className={linkClassName}
                >
                  Review
                </Link>
              </td>
            </tr>
          ))}
        </Table>
      </div>
      {total > rows.length ? (
        <p className="mt-4 text-sm text-muted-text">
          Showing {rows.length} of {total} brands.
        </p>
      ) : null}
    </>
  );
}
