"use client";

import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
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

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10";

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

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-4">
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
            spellCheck={false}
            required
            className={`${inputClass} font-mono uppercase`}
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
            className={inputClass}
          >
            <option value="">I do not want to say</option>
            {NIGERIA_REGIONS.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </FormField>

        <div>
          <Button type="button" variant="secondary" onClick={useMyLocation}>
            Use my location
          </Button>
          <p className="mt-2 text-sm text-zinc-600">
            {position
              ? `Location: ${position.lat}, ${position.lng}`
              : "No location shared."}
          </p>
          {locationError ? (
            <p className="mt-1 text-sm text-red-600">{locationError}</p>
          ) : null}
        </div>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <Button type="submit" disabled={pending}>
          {pending ? "Checking..." : "Verify"}
        </Button>
      </form>

      {outcome ? (
        <section className="rounded-lg border border-zinc-200 p-4">
          <h2 className="text-base font-medium">Result</h2>
          <div className="mt-2">
            <StatusBadge value={outcome.result} />
          </div>
          <p className="mt-2 text-sm">{outcome.message}</p>
          {outcome.code ? (
            <>
              <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs uppercase tracking-wide text-zinc-500">
                    Product
                  </dt>
                  <dd>{outcome.code.productName}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-zinc-500">
                    Brand
                  </dt>
                  <dd>{outcome.code.brandName}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-zinc-500">
                    Code status
                  </dt>
                  <dd>{outcome.code.status}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-zinc-500">
                    Expected region
                  </dt>
                  <dd>{outcome.code.expectedRegion}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-zinc-500">
                    Category
                  </dt>
                  <dd>{categoryLabel(outcome.code.category)}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-zinc-500">
                    Expires
                  </dt>
                  <dd>
                    {outcome.code.expiryDate
                      ? formatDate(outcome.code.expiryDate)
                      : "-"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-zinc-500">
                    Regulatory number
                  </dt>
                  <dd>{outcome.code.regulatoryNumber ?? "-"}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-zinc-500">
                    Manufacturer
                  </dt>
                  <dd>{outcome.code.manufacturerName ?? "-"}</dd>
                </div>
              </dl>

              {outcome.code.expired ? (
                <p className="mt-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                  This product is past its expiry date
                </p>
              ) : null}

              {needsMedicineNotice(outcome.code.category) ? (
              <p className="mt-3 text-sm text-zinc-700">
                  Always confirm medicines with a pharmacist or the NAFDAC
                  verification service.
                </p>
              ) : null}
            </>
          ) : null}

          {outcome.result !== "GENUINE" ? (
            <p className="mt-4">
              <Link
                href={reportHref(
                  submitted.code,
                  submitted.region,
                  outcome.code?.category ?? null,
                )}
                className="rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-zinc-700"
              >
                Report this product
              </Link>
            </p>
          ) : null}
        </section>
      ) : null}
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
