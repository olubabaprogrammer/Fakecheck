"use client";

import { useActionState, useState } from "react";

import { submitReport } from "@/app/report/actions";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { NIGERIA_REGIONS } from "@/lib/regions";
import {
  hasReportErrors,
  validateReportInput,
  type ReportActionState,
  type ReportFormErrors,
  type ReportFormValues,
} from "@/lib/report";

const initialState: ReportActionState = { errors: {} };

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10";

export function ReportForm({
  initialCode,
  initialRegion,
}: {
  initialCode: string;
  initialRegion: string;
}) {
  const [state, formAction, pending] = useActionState(
    submitReport,
    initialState,
  );
  const [clientErrors, setClientErrors] = useState<ReportFormErrors>({});

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    const values: ReportFormValues = {
      productName: String(formData.get("productName") ?? ""),
      shopName: String(formData.get("shopName") ?? ""),
      region: String(formData.get("region") ?? ""),
      description: String(formData.get("description") ?? ""),
      code: String(formData.get("code") ?? ""),
    };

    const errors = validateReportInput(values);
    setClientErrors(errors);

    if (hasReportErrors(errors)) {
      event.preventDefault();
    }
  }

  const error = (field: keyof ReportFormErrors) =>
    clientErrors[field] ?? state.errors[field];

  return (
    <form action={formAction} onSubmit={handleSubmit} className="space-y-4">
      <FormField label="Product name" htmlFor="productName" error={error("productName")}>
        <input
          id="productName"
          name="productName"
          type="text"
          required
          maxLength={120}
          className={inputClass}
        />
      </FormField>

      <FormField label="Shop or seller" htmlFor="shopName" error={error("shopName")}>
        <input
          id="shopName"
          name="shopName"
          type="text"
          required
          maxLength={120}
          className={inputClass}
        />
      </FormField>

      <FormField label="State" htmlFor="region" error={error("region")}>
        <select
          id="region"
          name="region"
          required
          defaultValue={initialRegion}
          className={inputClass}
        >
          <option value="" disabled>
            Choose a state
          </option>
          {NIGERIA_REGIONS.map((region) => (
            <option key={region} value={region}>
              {region}
            </option>
          ))}
        </select>
      </FormField>

      <FormField
        label="What did you see?"
        htmlFor="description"
        error={error("description")}
      >
        <textarea
          id="description"
          name="description"
          required
          rows={4}
          maxLength={2000}
          className={inputClass}
        />
      </FormField>

      <FormField
        label="Code on the pack (optional)"
        htmlFor="code"
        error={error("code")}
        hint="Leave it empty if you cannot read a code."
      >
        <input
          id="code"
          name="code"
          type="text"
          defaultValue={initialCode}
          autoComplete="off"
          spellCheck={false}
          className={`${inputClass} font-mono uppercase`}
        />
      </FormField>

      <Button type="submit" disabled={pending}>
        {pending ? "Sending..." : "Send report"}
      </Button>
    </form>
  );
}
