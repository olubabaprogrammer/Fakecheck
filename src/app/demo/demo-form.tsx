"use client";

import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { FormField, inputClassName } from "@/components/ui/FormField";
import { AlertCircleIcon } from "@/components/ui/Icons";
import { NIGERIA_REGIONS } from "@/lib/regions";

import { DemoResult, type DemoVerifyOutcome } from "./DemoResult";

type DemoCode = { value: string; productName: string; status: string };

const VERDICTS = ["GENUINE", "SUSPICIOUS", "NOT_FOUND"];

function isOutcome(value: unknown): value is DemoVerifyOutcome {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.result === "string" &&
    VERDICTS.includes(candidate.result) &&
    typeof candidate.message === "string" &&
    (candidate.code === null ||
      (typeof candidate.code === "object" && candidate.code !== null)) &&
    Array.isArray(candidate.flags)
  );
}

export function DemoForm({ codes }: { codes: DemoCode[] }) {
  const [selected, setSelected] = useState(codes[0]?.value ?? "");
  const [customCode, setCustomCode] = useState("");
  const [region, setRegion] = useState("");
  const [device, setDevice] = useState("phone-1");
  const [pending, setPending] = useState(false);
  const [outcome, setOutcome] = useState<DemoVerifyOutcome | null>(null);
  const [raw, setRaw] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [scanMeta, setScanMeta] = useState<{
    region: string | null;
    deviceId: string;
  } | null>(null);

  async function simulate() {
    if (pending) return;

    const code = (customCode.trim() || selected).trim();
    if (!code) {
      setOutcome(null);
      setRaw("");
      setError("Choose or type a code first.");
      return;
    }

    const usedRegion = region || null;
    const usedDeviceId = device.trim() || "phone-1";

    setPending(true);
    setOutcome(null);
    setRaw("");
    setError(null);

    try {
      const result = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          region: usedRegion,
          deviceId: usedDeviceId,
        }),
      });

      let data: unknown = null;
      try {
        data = await result.json();
      } catch {
        data = null;
      }

      if (!result.ok) {
        const bodyError =
          typeof data === "object" &&
          data !== null &&
          "error" in data &&
          typeof (data as { error: unknown }).error === "string"
            ? (data as { error: string }).error
            : null;

        if (result.status === 429) {
          const retryAfter = result.headers.get("Retry-After");
          const base = bodyError ?? "Too many verification attempts.";
          const retryNumber = retryAfter !== null ? Number(retryAfter) : NaN;
          setError(
            retryAfter !== null && Number.isFinite(retryNumber)
              ? `${base} Try again in ${retryNumber} seconds`
              : base,
          );
        } else if (result.status === 400) {
          setError(bodyError ?? "Something went wrong. Try again.");
        } else {
          setError("Something went wrong. Try again.");
        }
        return;
      }

      if (!isOutcome(data)) {
        setError("Something went wrong. Try again.");
        return;
      }

      setScanMeta({ region: usedRegion, deviceId: usedDeviceId });
      setOutcome(data);
      setRaw(JSON.stringify(data, null, 2));
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="space-y-5">
        <FormField label="Code" htmlFor="code">
          <select
            id="code"
            value={selected}
            onChange={(event) => setSelected(event.target.value)}
            className={inputClassName}
          >
            {codes.map((code) => (
              <option key={code.value} value={code.value}>
                {code.value} - {code.productName} ({code.status})
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          label="Or type a code"
          htmlFor="customCode"
          hint="Use this to try a code that no product matches."
        >
          <input
            id="customCode"
            type="text"
            value={customCode}
            onChange={(event) => setCustomCode(event.target.value)}
            placeholder="ABCD123456"
            className={`${inputClassName} font-mono uppercase tracking-[0.12em]`}
          />
        </FormField>

        <FormField label="Region" htmlFor="region">
          <select
            id="region"
            value={region}
            onChange={(event) => setRegion(event.target.value)}
            className={inputClassName}
          >
            <option value="">No region</option>
            {NIGERIA_REGIONS.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          label="Device"
          htmlFor="device"
          hint="Every different label looks like a different phone."
        >
          <input
            id="device"
            type="text"
            value={device}
            onChange={(event) => setDevice(event.target.value)}
            placeholder="phone-1"
            className={inputClassName}
          />
        </FormField>

        <Button
          type="button"
          onClick={simulate}
          disabled={pending}
          trailingArrow={!pending}
        >
          {pending ? "Simulating..." : "Simulate"}
        </Button>
      </div>

      <div role="status" aria-live="polite" className="w-full">
        {error ? (
          <p className="flex items-start gap-2 rounded-xl border border-terracotta/35 bg-terracotta/12 px-4 py-3 text-sm text-terracotta-text">
            <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </p>
        ) : null}
        {outcome && scanMeta ? (
          <DemoResult
            outcome={outcome}
            raw={raw}
            region={scanMeta.region}
            deviceId={scanMeta.deviceId}
          />
        ) : null}
      </div>
    </div>
  );
}
