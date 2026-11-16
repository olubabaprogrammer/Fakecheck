import { buildVerifyUrl } from "@/lib/appUrl";
import { getCurrentBrand } from "@/lib/currentBrand";
import { prisma } from "@/lib/prisma";

function escapeCsv(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function fileName(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${slug || "batch"}-codes.csv`;
}

export async function GET(
  _request: Request,
  context: RouteContext<"/api/batches/[id]/codes.csv">,
) {
  const { id } = await context.params;

  const brand = await getCurrentBrand();
  if (!brand) {
    return new Response("Not found", { status: 404 });
  }

  const batch = await prisma.batch.findFirst({
    where: { id, brandId: brand.id },
    select: { id: true, productName: true, category: true },
  });

  if (!batch) {
    return new Response("Not found", { status: 404 });
  }

  const codes = await prisma.code.findMany({
    where: { batchId: batch.id },
    orderBy: { createdAt: "asc" },
    select: { value: true, status: true },
  });

  const lines = [
    "code,status,category,verifyUrl",
    ...codes.map(
      (code) =>
        `${escapeCsv(code.value)},${escapeCsv(code.status)},${escapeCsv(
          batch.category,
        )},${escapeCsv(buildVerifyUrl(code.value))}`,
    ),
  ];

  return new Response(`${lines.join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName(batch.productName)}"`,
      "Cache-Control": "no-store",
    },
  });
}
