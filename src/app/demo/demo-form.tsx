"use client";

import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { NIGERIA_REGIONS } from "@/lib/regions";

type DemoCode = { value: string; productName: string; status: string };

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10";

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
      setResponse(JSON.stringify({ error: "Choose or type a code first." }, null, 2));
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
      setResponse(JSON.stringify({ error: "Could not reach the server." }, null, 2));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <FormField label="Code" htmlFor="code">
          <select
            id="code"
            value={selected}
            onChange={(event) => setSelected(event.target.value)}
            className={inputClass}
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
            className={`${inputClass} font-mono uppercase`}
          />
        </FormField>

        <FormField label="Region" htmlFor="region">
          <select
            id="region"
            value={region}
            onChange={(event) => setRegion(event.target.value)}
            className={inputClass}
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
            className={inputClass}
          />
        </FormField>

        <Button type="button" onClick={simulate} disabled={pending}>
          {pending ? "Scanning..." : "Simulate"}
        </Button>
      </div>

      <div>
        <h2 className="text-base font-medium">Raw response</h2>
        <pre className="mt-2 overflow-x-auto rounded-md border border-zinc-200 bg-zinc-50 p-3 text-xs">
          {response || "No scan yet."}
        </pre>
      </div>
    </div>
  );
}
