import { connection } from "next/server";

import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Table } from "@/components/ui/Table";
import { requireRegulatorUser } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";

import { setBrandStatus } from "./actions";

const BRANDS_LIMIT = 100;

/**
 * Every brand with its approval status. Only an approved brand can create
 * batches. The filters of the page do not apply here, so a pending brand is
 * never hidden by a date range.
 */
export async function BrandApprovals() {
  await requireRegulatorUser();
  await connection();

  const [brands, total, pending] = await Promise.all([
    prisma.brand.findMany({
      // The database sorts an enum in the order of the schema: PENDING first.
      orderBy: [{ status: "asc" }, { createdAt: "asc" }],
      take: BRANDS_LIMIT,
      select: {
        id: true,
        name: true,
        status: true,
        createdAt: true,
        users: {
          orderBy: { createdAt: "asc" },
          take: 1,
          select: { email: true },
        },
        _count: { select: { batches: true } },
      },
    }),
    prisma.brand.count(),
    prisma.brand.count({ where: { status: "PENDING" } }),
  ]);

  return (
    <section id="brands">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-normal tracking-[-0.02em] text-ink">
          Brands
        </h2>
        <p className="text-sm tabular-nums text-muted-text">
          {pending === 0 ? "None waiting for review" : `${pending} waiting for review`}
          {total > brands.length
            ? `, showing ${brands.length} of ${total} brands`
            : ""}
        </p>
      </div>
      {brands.length === 0 ? (
        <p className="text-[15px] text-muted-text">
          No brands yet. They appear here when they sign up.
        </p>
      ) : (
        <div className="border-t border-border">
          <Table
            headers={["Brand", "Account", "Batches", "Registered", "Status", ""]}
          >
            {brands.map((brand) => (
              <tr
                key={brand.id}
                className="motion-safe:transition-colors hover:bg-white/[0.04]"
              >
                <td className="px-4 py-3.5 font-medium text-ink">{brand.name}</td>
                <td className="px-4 py-3.5 text-muted-text">
                  {brand.users[0]?.email ?? "-"}
                </td>
                <td className="px-4 py-3.5 tabular-nums text-ink">
                  {brand._count.batches}
                </td>
                <td className="px-4 py-3.5 tabular-nums whitespace-nowrap text-muted-text">
                  {formatDate(brand.createdAt)}
                </td>
                <td className="px-4 py-3.5">
                  <StatusBadge value={brand.status} />
                </td>
                <td className="px-4 py-3.5">
                  <form
                    action={setBrandStatus}
                    className="flex justify-end gap-2"
                  >
                    <input type="hidden" name="brandId" value={brand.id} />
                    {brand.status !== "APPROVED" ? (
                      <Button
                        type="submit"
                        name="status"
                        value="APPROVED"
                        aria-label={`Approve ${brand.name}`}
                      >
                        Approve
                      </Button>
                    ) : null}
                    {brand.status !== "REJECTED" ? (
                      <Button
                        type="submit"
                        name="status"
                        value="REJECTED"
                        variant="secondary"
                        aria-label={`Reject ${brand.name}`}
                      >
                        Reject
                      </Button>
                    ) : null}
                  </form>
                </td>
              </tr>
            ))}
          </Table>
        </div>
      )}
    </section>
  );
}
