import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { ReviewActions } from "@/app/regulator/brands/[id]/review-actions";
import { Card } from "@/components/ui/Card";
import { AlertTriangleIcon } from "@/components/ui/Icons";
import { PageShell } from "@/components/ui/PageShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireRegulatorUser } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import {
  DOCUMENT_KINDS,
  documentLabels,
  formatFileSize,
  isHttpUrl,
} from "@/lib/verification";
import { getDocumentInfos } from "@/lib/verificationStore";

export const metadata = {
  title: "Review brand | FakeCheck",
};

/** The public registers where a regulator can look the numbers up. */
const PUBLIC_REGISTERS = [
  { label: "CAC public search", url: "https://icrp.cac.gov.ng/public-search" },
  { label: "NAFDAC Greenbook", url: "https://greenbook.nafdac.gov.ng/" },
];

/** Entries of an approved brand that stayed approved. */
const specialLabels: Record<string, string | undefined> = {
  UPDATED: "Updated by brand",
  KEEP_APPROVED: "Kept approved",
};

/** For example "Rejected, was approved". */
function describeDecision(decision: string, previousStatus: string): string {
  const text = `${decision}, was ${previousStatus}`.replaceAll("_", " ").toLowerCase();
  return text[0].toUpperCase() + text.slice(1);
}

const linkClassName =
  "font-medium text-ink underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice";
const crumbClassName =
  "hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice";

export default function ReviewPage({
  params,
}: PageProps<"/regulator/brands/[id]">) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <p className="text-[15px] text-muted-text">Loading brand...</p>
        </main>
      }
    >
      <BrandReview params={params} />
    </Suspense>
  );
}

async function BrandReview({
  params,
}: Pick<PageProps<"/regulator/brands/[id]">, "params">) {
  await requireRegulatorUser();
  await connection();
  const { id } = await params;

  // The version is read first: a change made while the rest is loading then
  // makes the decision stale instead of going unnoticed.
  const version = await prisma.brand.findUnique({
    where: { id },
    select: { reviewVersion: true },
  });

  // `src/proxy.ts` answers most unknown ids before the page starts.
  if (!version) notFound();

  const [brand, documents, history] = await Promise.all([
    prisma.brand.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        status: true,
        changedSinceApprovalAt: true,
        verification: true,
      },
    }),
    getDocumentInfos(id),
    prisma.brandReviewLog.findMany({
      where: { brandId: id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        decision: true,
        previousStatus: true,
        note: true,
        createdAt: true,
        reviewer: { select: { email: true } },
      },
    }),
  ]);

  if (!brand) notFound();

  const record = brand.verification;
  const website = record?.website;
  const changedAt =
    brand.status === "APPROVED" ? brand.changedSinceApprovalAt : null;
  const lastUpdate = history.find((entry) => entry.decision === "UPDATED");
  const details = [
    ["Company name", record?.companyName],
    ["Account name", brand.name],
    ["CAC number", record?.cacNumber],
    ["Tax ID (TIN)", record?.tinNumber],
    ["NAFDAC number", record?.nafdacNumber],
    ["Phone", record?.phone],
    ["Address", record?.address],
  ];

  return (
    <PageShell
      title={record?.companyName || brand.name}
      description={
        record?.submittedAt
          ? `Submitted ${formatDate(record.submittedAt)}`
          : "Not submitted yet"
      }
      actions={<StatusBadge value={brand.status.replace("_", " ")} />}
      breadcrumb={
        <>
          <Link href="/regulator" className={crumbClassName}>
            Regulator view
          </Link>
          {" / "}
          <Link href="/regulator/brands" className={crumbClassName}>
            Brand verification
          </Link>
          {" / Review"}
        </>
      }
    >
      <div className="grid gap-6">
        {changedAt ? (
          <section
            aria-label="Updated since approval"
            className="rounded-xl border border-amber/30 bg-amber/15 p-4"
          >
            <h2 className="flex items-center gap-2 text-[15px] font-medium text-amber-text">
              <AlertTriangleIcon className="h-4 w-4 shrink-0" />
              <span>
                This brand updated its details after approval on{" "}
                {formatDate(changedAt)}
              </span>
            </h2>
            {lastUpdate?.note ? (
              <p className="mt-1 text-[15px] text-ink">
                {lastUpdate.note}. Every update is listed in the history below.
              </p>
            ) : null}
          </section>
        ) : null}

        <Card title="Company details">
          <dl className="grid gap-5 sm:grid-cols-2">
            {details.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-[13px] text-muted-text">{label}</dt>
                <dd className="mt-1 text-[15px] break-words text-ink">
                  {value || "-"}
                </dd>
              </div>
            ))}
            <div className="min-w-0">
              <dt className="text-[13px] text-muted-text">Website</dt>
              <dd className="mt-1 text-[15px] break-all text-ink">
                {website && isHttpUrl(website) ? (
                  <a
                    href={website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClassName}
                  >
                    {website}
                  </a>
                ) : (
                  website || "-"
                )}
              </dd>
            </div>
          </dl>
          <p className="mt-6 border-t border-border pt-4 text-sm text-muted-text">
            Check the numbers on the public registers:{" "}
            {PUBLIC_REGISTERS.map((register, index) => (
              <span key={register.url}>
                {index > 0 ? ", " : ""}
                <a
                  href={register.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClassName}
                >
                  {register.label}
                </a>
              </span>
            ))}
          </p>
        </Card>

        <Card title="Documents">
          <div className="grid gap-5 sm:grid-cols-2">
            {DOCUMENT_KINDS.map((kind) => {
              const document = documents.find((item) => item.kind === kind);
              return (
                <div key={kind} className="min-w-0">
                  <p className="text-[13px] text-muted-text">{documentLabels[kind]}</p>
                  {document ? (
                    <>
                      <p className="mt-1 text-[15px] break-all text-ink">
                        {document.filename}{" "}
                        <a
                          href={`/api/verification-documents/${document.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${documentLabels[kind]}`}
                          className={linkClassName}
                        >
                          Open
                        </a>
                      </p>
                      <p className="mt-0.5 text-sm text-muted-text">
                        {formatFileSize(document.sizeBytes)}, uploaded{" "}
                        {formatDate(document.uploadedAt)}
                      </p>
                    </>
                  ) : (
                    <p className="mt-1 text-[15px] text-ink">Not uploaded</p>
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        <ReviewActions
          brandId={brand.id}
          status={brand.status}
          reviewVersion={version.reviewVersion}
          changedSinceApproval={changedAt !== null}
        />

        <Card title="Decision history">
          {history.length === 0 ? (
            <p className="text-[15px] text-muted-text">No decisions yet.</p>
          ) : (
            <ol className="divide-y divide-border">
              {history.map((entry) => (
                <li key={entry.id} className="space-y-2 py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <StatusBadge
                      value={
                        specialLabels[entry.decision] ??
                        entry.decision.replace("_", " ")
                      }
                    />
                    {entry.previousStatus && !specialLabels[entry.decision] ? (
                      <p className="text-sm text-ink">
                        {describeDecision(entry.decision, entry.previousStatus)}
                      </p>
                    ) : null}
                    <p className="text-sm break-all text-muted-text">
                      {entry.decision === "UPDATED" ? "by brand" : entry.reviewer.email},{" "}
                      {formatDate(entry.createdAt)}
                    </p>
                  </div>
                  {entry.note ? (
                    <p className="text-[15px] break-words whitespace-pre-wrap text-ink">
                      {entry.note}
                    </p>
                  ) : null}
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </PageShell>
  );
}
