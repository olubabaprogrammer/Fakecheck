"use client";

import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { FormField, inputClassName } from "@/components/ui/FormField";
import { NIGERIA_REGIONS } from "@/lib/regions";

type DemoCode = { value: string; productName: string; status: string };

export function DemoForm({ codes }: { codes: DemoCode[] }) {
  const [selected, setSelected] = useState(codes[0]?.value ?? "");
  const [customCode, setCustomCode] = useState("");
  const [region, setRegion] = useState("");
  const [device, setDevice] = useState("phone-1");
  const [pending, setPending] = useState(false);
  const [response, setResponse] = useState<string>("");

  async function simulate() {
    const code = (customCode.trim() || selected).trim();
    if (!code) {
      setResponse(
        JSON.stringify({ error: "Choose or type a code first." }, null, 2),
      );
      return;
    }

    setPending(true);
    setResponse("");

    try {
      const result = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          region: region || null,
          deviceId: device.trim() || "phone-1",
        }),
      });

      const data = await result.json();
      setResponse(JSON.stringify(data, null, 2));
    } catch {
      setResponse(
        JSON.stringify({ error: "Could not reach the server." }, null, 2),
      );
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
          {pending ? "Scanning..." : "Simulate"}
        </Button>
      </div>

      <div>
        <h2 className="text-xs font-medium uppercase tracking-[0.12em] text-muted-text">
          Raw response
        </h2>
        <pre className="mt-2.5 overflow-x-auto rounded-xl border border-border bg-background p-4 font-mono text-xs leading-relaxed text-ink">
          {response || "No scan yet."}
        </pre>
      </div>
    </div>
  );
}
