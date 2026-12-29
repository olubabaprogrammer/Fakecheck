"use client";

import {
  AlertTriangleIcon,
  CheckCircleIcon,
  CloseCircleIcon,
} from "@/components/ui/Icons";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { categoryLabel } from "@/lib/categories";

export type DemoVerifyOutcome = {
  result: "GENUINE" | "SUSPICIOUS" | "NOT_FOUND";
  message: string;
  code: {
    value: string;
    status: string;
    productName: string;
    brandName: string;
    expectedRegion: string;
    category: string;
    expiryDate: string | null;
    regulatoryNumber: string | null;
    manufacturerName: string | null;
    expired: boolean;
  } | null;
  flags: { type: string; severity: string; details: string }[];
};

const verdictAppearance: Record<
  DemoVerifyOutcome["result"],
  {
    surface: string;
    label: string;
    text: string;
    Icon: typeof CheckCircleIcon;
  }
> = {
  GENUINE: {
    surface: "border-moss/35 bg-moss/12",
    label: "GENUINE",
    text: "text-moss-text",
    Icon: CheckCircleIcon,
  },
  SUSPICIOUS: {
    surface: "border-amber/35 bg-amber/12",
    label: "SUSPICIOUS",
    text: "text-amber-text",
    Icon: AlertTriangleIcon,
  },
  NOT_FOUND: {
    surface: "border-terracotta/35 bg-terracotta/12",
    label: "NOT FOUND",
    text: "text-terracotta-text",
    Icon: CloseCircleIcon,
  },
};

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}

function formatFlagType(value: string): string {
  return value.replace(/_/g, " ").toLowerCase();
}

export function DemoResult({
  outcome,
  raw,
  region,
  deviceId,
}: {
  outcome: DemoVerifyOutcome;
  raw: string;
  region: string | null;
  deviceId: string;
}) {
  const verdict = verdictAppearance[outcome.result];

  return (
    <section
      className={`w-full rounded-xl border p-6 sm:p-7 ${verdict.surface}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className={`flex items-center gap-3 ${verdict.text}`}>
          <verdict.Icon className="h-7 w-7 shrink-0" />
          <p className="text-3xl font-normal tracking-[-0.03em] sm:text-4xl">
            {verdict.label}
          </p>
        </div>
        <StatusBadge value={outcome.result} />
      </div>

      <p className="mt-4 text-base leading-relaxed text-ink">
        {outcome.message}
      </p>

      <p className="mt-2 text-xs text-muted-text">
        Simulated from: {region ?? "no region"}, device {deviceId}
      </p>

      {outcome.code ? (
        <div className="mt-6 border-t border-border pt-6">
          <dl className="grid grid-cols-1 gap-4 text-[15px] sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-muted-text">Product</dt>
              <dd className="mt-1 font-medium text-ink">
                {outcome.code.productName}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-text">Brand</dt>
              <dd className="mt-1 font-medium text-ink">
                {outcome.code.brandName}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-text">Code</dt>
              <dd className="mt-1 break-all font-mono text-sm text-ink">
                {outcome.code.value}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-text">
                Code status
              </dt>
              <dd className="mt-1 font-mono text-sm text-ink">
                {outcome.code.status}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-text">
                Expected region
              </dt>
              <dd className="mt-1 text-ink">{outcome.code.expectedRegion}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-text">Category</dt>
              <dd className="mt-1 text-ink">
                {categoryLabel(outcome.code.category)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-text">Expires</dt>
              <dd className="mt-1 text-ink">
                {outcome.code.expiryDate
                  ? formatDate(outcome.code.expiryDate)
                  : "-"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-text">
                Regulatory number
              </dt>
              <dd className="mt-1 break-all font-mono text-sm text-ink">
                {outcome.code.regulatoryNumber ?? "-"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-text">
                Manufacturer
              </dt>
              <dd className="mt-1 break-all text-ink">
                {outcome.code.manufacturerName ?? "-"}
              </dd>
            </div>
          </dl>

          {outcome.code.expired ? (
            <p className="mt-5 flex items-center gap-2 border-l-2 border-amber bg-amber/12 px-4 py-3 text-sm font-medium text-amber-text">
              <AlertTriangleIcon className="h-4 w-4 shrink-0" />
              <span>This product is past its expiry date</span>
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="mt-6 border-t border-border pt-6">
        <h2 className="text-xs font-medium uppercase tracking-[0.12em] text-muted-text">
          Flags
        </h2>
        {outcome.flags.length > 0 ? (
          <ul className="mt-3 space-y-2.5">
            {outcome.flags.map((flag, index) => (
              <li
                key={`${flag.type}-${index}`}
                className="flex flex-wrap items-start gap-2 rounded-lg border border-border bg-background/40 px-3 py-2.5"
              >
                <span className="text-sm font-medium capitalize text-ink">
                  {formatFlagType(flag.type)}
                </span>
                <StatusBadge value={flag.severity} />
                <p className="w-full text-sm leading-relaxed text-muted-text">
                  {flag.details}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-text">No flags raised</p>
        )}
      </div>

      <details className="mt-6 border-t border-border pt-4">
        <summary className="cursor-pointer text-xs font-medium text-muted-text">
          Raw response
        </summary>
        <pre className="mt-2.5 overflow-x-auto rounded-xl border border-border bg-background p-4 font-mono text-xs leading-relaxed text-ink">
          {raw}
        </pre>
      </details>
    </section>
  );
}
