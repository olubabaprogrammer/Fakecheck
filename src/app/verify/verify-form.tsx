"use client";

import { useState } from "react";

import { Button, ButtonLink } from "@/components/ui/Button";
import { FormField, inputClassName } from "@/components/ui/FormField";
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  CloseCircleIcon,
} from "@/components/ui/Icons";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { categoryLabel, needsMedicineNotice } from "@/lib/categories";
import { NIGERIA_REGIONS } from "@/lib/regions";

type VerifyResponse = {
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
};

const verdictAppearance: Record<
  VerifyResponse["result"],
  {
    surface: string;
    label: string;
    text: string;
    Icon: typeof CheckCircleIcon;
  }
> = {
  GENUINE: {
    surface: "border-moss/30 bg-moss/12",
    label: "GENUINE",
    text: "text-moss-text",
    Icon: CheckCircleIcon,
  },
  SUSPICIOUS: {
    surface: "border-amber/30 bg-amber/12",
    label: "SUSPICIOUS",
    text: "text-amber-text",
    Icon: AlertTriangleIcon,
  },
  NOT_FOUND: {
    surface: "border-terracotta/30 bg-terracotta/12",
    label: "NOT FOUND",
    text: "text-terracotta-text",
    Icon: CloseCircleIcon,
  },
};

export function VerifyForm({ initialCode }: { initialCode: string }) {
  const [region, setRegion] = useState("");
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(
    null,
  );
  const [locationError, setLocationError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<VerifyResponse | null>(null);
  const [submitted, setSubmitted] = useState({ code: "", region: "" });

  function useMyLocation() {
    setLocationError(null);

    if (!("geolocation" in navigator)) {
      setLocationError("This browser cannot share a location.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (result) => {
        setPosition({
          lat: Number(result.coords.latitude.toFixed(6)),
          lng: Number(result.coords.longitude.toFixed(6)),
        });
      },
      () => {
        setLocationError("Could not read your location.");
      },
      { enableHighAccuracy: false, timeout: 10000 },
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const code = String(formData.get("code") ?? "").trim();
    if (!code) {
      setError("Enter the code from the product.");
      return;
    }

    setPending(true);
    setError(null);
    setOutcome(null);
    setSubmitted({ code, region });

    try {
      const response = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          region: region || null,
          lat: position?.lat ?? null,
          lng: position?.lng ?? null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? "Something went wrong.");
        return;
      }

      setOutcome(data as VerifyResponse);
    } catch {
      setError("Could not reach the server.");
    } finally {
      setPending(false);
    }
  }

  const verdict = outcome ? verdictAppearance[outcome.result] : null;

  return (
    <div className="space-y-8">
      <form onSubmit={handleSubmit} className="space-y-5">
        <FormField
          label="Product code"
          htmlFor="code"
          hint="The code printed on the pack, for example ABCD123456."
        >
          <input
            id="code"
            name="code"
            type="text"
            defaultValue={initialCode}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="ABCD123456"
            required
            className={`${inputClassName} h-16 px-4 text-center font-mono text-xl uppercase tracking-[0.18em] sm:text-2xl`}
          />
        </FormField>

        <FormField
          label="Region (optional)"
          htmlFor="region"
          hint="Where you are right now. It helps spot cloned codes."
        >
          <select
            id="region"
            name="region"
            value={region}
            onChange={(event) => setRegion(event.target.value)}
            className={inputClassName}
          >
            <option value="">I do not want to say</option>
            {NIGERIA_REGIONS.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </FormField>

        <div className="rounded-xl border border-border bg-background px-4 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-text">
              {position
                ? `Location: ${position.lat}, ${position.lng}`
                : "No location shared."}
            </p>
            <Button type="button" variant="secondary" onClick={useMyLocation}>
              Use my location
            </Button>
          </div>
          {locationError ? (
            <p className="mt-2 flex items-center gap-1.5 text-sm text-terracotta-text">
              <AlertCircleIcon className="h-4 w-4 shrink-0" />
              <span>{locationError}</span>
            </p>
          ) : null}
        </div>

        {error ? (
          <p className="flex items-center gap-1.5 text-sm text-terracotta-text">
            <AlertCircleIcon className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </p>
        ) : null}

        <Button
          type="submit"
          disabled={pending}
          trailingArrow={!pending}
          className="w-full sm:w-auto"
        >
          {pending ? "Checking..." : "Verify"}
        </Button>
      </form>

      <div aria-live="polite">
        {outcome && verdict ? (
          <section
            className={`fc-fade rounded-2xl border p-6 sm:p-8 ${verdict.surface}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className={`flex items-center gap-3 ${verdict.text}`}>
                <verdict.Icon className="h-7 w-7 shrink-0" />
                <p className="text-3xl font-semibold tracking-tight sm:text-4xl">
                  {verdict.label}
                </p>
              </div>
              <StatusBadge value={outcome.result} />
            </div>

            <p className="mt-4 text-base leading-relaxed text-ink">
              {outcome.message}
            </p>

            {outcome.code ? (
              <div className="mt-6 rounded-2xl border border-border bg-surface p-5 sm:p-6">
                <dl className="grid gap-4 text-[15px] sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-[0.12em] text-muted-text">
                      Product
                    </dt>
                    <dd className="mt-1 font-medium text-ink">
                      {outcome.code.productName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-[0.12em] text-muted-text">
                      Brand
                    </dt>
                    <dd className="mt-1 font-medium text-ink">
                      {outcome.code.brandName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-[0.12em] text-muted-text">
                      Code status
                    </dt>
                    <dd className="mt-1 font-mono text-sm text-ink">
                      {outcome.code.status}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-[0.12em] text-muted-text">
                      Expected region
                    </dt>
                    <dd className="mt-1 text-ink">{outcome.code.expectedRegion}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-[0.12em] text-muted-text">
                      Category
                    </dt>
                    <dd className="mt-1 text-ink">
                      {categoryLabel(outcome.code.category)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-[0.12em] text-muted-text">
                      Expires
                    </dt>
                    <dd className="mt-1 text-ink">
                      {outcome.code.expiryDate
                        ? formatDate(outcome.code.expiryDate)
                        : "-"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-[0.12em] text-muted-text">
                      Regulatory number
                    </dt>
                    <dd className="mt-1 font-mono text-sm text-ink">
                      {outcome.code.regulatoryNumber ?? "-"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-[0.12em] text-muted-text">
                      Manufacturer
                    </dt>
                    <dd className="mt-1 text-ink">
                      {outcome.code.manufacturerName ?? "-"}
                    </dd>
                  </div>
                </dl>

                {outcome.code.expired ? (
                  <p className="mt-5 flex items-center gap-2 rounded-xl border border-amber/30 bg-amber/12 px-4 py-3 text-sm font-medium text-amber-text">
                    <AlertTriangleIcon className="h-4 w-4 shrink-0" />
                    <span>This product is past its expiry date</span>
                  </p>
                ) : null}

                {needsMedicineNotice(outcome.code.category) ? (
                  <p className="mt-4 border-t border-border pt-4 text-sm leading-relaxed text-muted-text">
                    Always confirm medicines with a pharmacist or the NAFDAC
                    verification service.
                  </p>
                ) : null}
              </div>
            ) : null}

            {outcome.result !== "GENUINE" ? (
              <div className="mt-6">
                <ButtonLink
                  href={reportHref(
                    submitted.code,
                    submitted.region,
                    outcome.code?.category ?? null,
                  )}
                  variant="primary"
                  trailingArrow
                >
                  Report this product
                </ButtonLink>
              </div>
            ) : null}
          </section>
        ) : null}
      </div>
    </div>
  );
}

function reportHref(
  code: string,
  region: string,
  category: string | null,
): string {
  const params = new URLSearchParams();
  if (code) params.set("code", code);
  if (region) params.set("region", region);
  if (category) params.set("category", category);
  const query = params.toString();
  return query ? `/report?${query}` : "/report";
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}
