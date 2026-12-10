import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import QRCode from "qrcode";

import { ButtonLink } from "@/components/ui/Button";
import { buildVerifyUrl } from "@/lib/appUrl";
import { categoryLabel } from "@/lib/categories";
import { getCurrentBrand } from "@/lib/currentBrand";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";

import { PrintButton } from "./print-button";

export const metadata = {
  title: "QR sheet | FakeCheck",
};

const CODES_PER_PAGE = 200;

const printStyles = `
@page {
  size: A4;
  margin: 8mm;
}

.qr-cell {
  break-inside: avoid;
  page-break-inside: avoid;
}

@media print {
  .no-print {
    display: none !important;
  }

  body {
    background: #ffffff !important;
    color: #000000 !important;
  }
}
`;

export default function SheetPage({
  params,
  searchParams,
}: PageProps<"/brand/batches/[id]/sheet">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 md:py-16">
      <style>{printStyles}</style>
      <Suspense
        fallback={
          <p className="text-[15px] text-muted-text">Preparing sheet...</p>
        }
      >
        <QrSheet params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function QrSheet({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await connection();

  const [{ id }, query] = await Promise.all([params, searchParams]);

  const brand = await getCurrentBrand();
  if (!brand) {
    redirect("/login");
  }

  const batch = await prisma.batch.findFirst({
    where: { id, brandId: brand.id },
    select: {
      id: true,
      productName: true,
      quantity: true,
      category: true,
      expiryDate: true,
      regulatoryNumber: true,
      manufacturerName: true,
    },
  });

  if (!batch) {
    notFound();
  }

  const total = await prisma.code.count({ where: { batchId: batch.id } });
  const totalPages = Math.max(1, Math.ceil(total / CODES_PER_PAGE));

  const requested = Number(Array.isArray(query.page) ? query.page[0] : query.page);
  const currentPage =
    Number.isFinite(requested) && requested >= 1
      ? Math.min(Math.floor(requested), totalPages)
      : 1;

  const codes = await prisma.code.findMany({
    where: { batchId: batch.id },
    orderBy: { value: "asc" },
    skip: (currentPage - 1) * CODES_PER_PAGE,
    take: CODES_PER_PAGE,
    select: { value: true },
  });

  const qrImages = await Promise.all(
    codes.map((code) =>
      QRCode.toDataURL(buildVerifyUrl(code.value), {
        margin: 0,
        width: 96,
        errorCorrectionLevel: "M",
      }),
    ),
  );

  return (
    <>
      <div className="no-print mb-8 flex flex-wrap items-start justify-between gap-6 border-b border-border pb-8">
        <div>
          <nav
            aria-label="Breadcrumb"
            className="text-xs font-medium uppercase tracking-[0.12em] text-muted-text"
          >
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
            {" / "}
            <Link
              href={`/brand/batches/${batch.id}`}
              className="hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
            >
              Batch
            </Link>
            {" / QR sheet"}
          </nav>
          <h1 className="mt-3 text-3xl font-light tracking-tight text-ink sm:text-4xl">
            {batch.productName}
          </h1>
          <p className="mt-2 text-[15px] text-muted-text">
            Page {currentPage} of {totalPages} - {total} codes -{" "}
            {CODES_PER_PAGE} per page
          </p>
          <p className="mt-1 text-sm text-muted-text">
            {categoryLabel(batch.category)}
            {batch.expiryDate
              ? ` - expires ${formatDate(batch.expiryDate)}`
              : ""}
            {batch.manufacturerName ? ` - ${batch.manufacturerName}` : ""}
            {batch.regulatoryNumber
              ? ` - regulatory number ${batch.regulatoryNumber}`
              : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {currentPage > 1 ? (
            <ButtonLink
              variant="secondary"
              href={`/brand/batches/${batch.id}/sheet?page=${currentPage - 1}`}
            >
              Previous
            </ButtonLink>
          ) : null}
          {currentPage < totalPages ? (
            <ButtonLink
              variant="secondary"
              href={`/brand/batches/${batch.id}/sheet?page=${currentPage + 1}`}
            >
              Next
            </ButtonLink>
          ) : null}
          <PrintButton />
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-[#ffffff] p-4 text-[#000000] print:rounded-none print:border-0 print:p-0">
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
          {codes.map((code, index) => (
            <div key={code.value} className="qr-cell flex flex-col items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrImages[index]}
                alt={code.value}
                width={96}
                height={96}
                className="h-auto w-full"
              />
              <p className="mt-0.5 text-center font-mono text-[9px] leading-tight tracking-tight text-[#000000]">
                {code.value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
