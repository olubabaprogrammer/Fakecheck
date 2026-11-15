"use client";

import { useActionState, useState } from "react";

import { createBatch } from "@/app/brand/actions";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import {
  hasErrors,
  validateBatchInput,
  type BatchActionState,
  type BatchFormErrors,
  type BatchFormValues,
} from "@/lib/batch";
import { NIGERIA_REGIONS } from "@/lib/regions";

const initialState: BatchActionState = { errors: {}, message: null };

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10";

export function BatchForm() {
  const [state, formAction, pending] = useActionState(createBatch, initialState);
  const [clientErrors, setClientErrors] = useState<BatchFormErrors>({});

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    const values: BatchFormValues = {
      productName: String(formData.get("productName") ?? ""),
      quantity: String(formData.get("quantity") ?? ""),
      producedAt: String(formData.get("producedAt") ?? ""),
      expectedRegion: String(formData.get("expectedRegion") ?? ""),
    };

    const errors = validateBatchInput(values);
    setClientErrors(errors);

    if (hasErrors(errors)) {
      event.preventDefault();
    }
  }

  const productNameError = clientErrors.productName ?? state.errors.productName;
  const quantityError = clientErrors.quantity ?? state.errors.quantity;
  const producedAtError = clientErrors.producedAt ?? state.errors.producedAt;
  const regionError = clientErrors.expectedRegion ?? state.errors.expectedRegion;

  return (
    <form action={formAction} onSubmit={handleSubmit} className="space-y-4">
      <FormField label="Product name" htmlFor="productName" error={productNameError}>
        <input
          id="productName"
          name="productName"
          type="text"
          required
          maxLength={120}
          placeholder="Demo Water 50cl"
          className={inputClass}
        />
      </FormField>

      <FormField label="Quantity" htmlFor="quantity" error={quantityError}>
        <input
          id="quantity"
          name="quantity"
          type="number"
          inputMode="numeric"
          required
          min={1}
          max={5000}
          step={1}
          placeholder="500"
          className={inputClass}
        />
      </FormField>

      <FormField label="Produced on" htmlFor="producedAt" error={producedAtError}>
        <input
          id="producedAt"
          name="producedAt"
          type="date"
          required
          className={inputClass}
        />
      </FormField>

      <FormField
        label="Expected region"
        htmlFor="expectedRegion"
        error={regionError}
      >
        <select
          id="expectedRegion"
          name="expectedRegion"
          required
          defaultValue=""
          className={inputClass}
        >
          <option value="" disabled>
            Choose a region
          </option>
          {NIGERIA_REGIONS.map((region) => (
            <option key={region} value={region}>
              {region}
            </option>
          ))}
        </select>
      </FormField>

      {state.message ? (
        <p className="text-sm text-red-600">{state.message}</p>
      ) : null}

      <Button type="submit" disabled={pending}>
        {pending ? "Creating batch..." : "Create batch and generate codes"}
      </Button>
    </form>
  );
}
