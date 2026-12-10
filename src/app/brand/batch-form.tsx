"use client";

import { useActionState, useState } from "react";

import { createBatch } from "@/app/brand/actions";
import { Button } from "@/components/ui/Button";
import { FormField, inputClassName } from "@/components/ui/FormField";
import { AlertCircleIcon } from "@/components/ui/Icons";
import {
  hasErrors,
  validateBatchInput,
  type BatchActionState,
  type BatchFormErrors,
  type BatchFormValues,
} from "@/lib/batch";
import { categoryLabels, PRODUCT_CATEGORIES } from "@/lib/categories";
import { NIGERIA_REGIONS } from "@/lib/regions";

const initialState: BatchActionState = { errors: {}, message: null };

export function BatchForm() {
  const [state, formAction, pending] = useActionState(createBatch, initialState);
  const [clientErrors, setClientErrors] = useState<BatchFormErrors>({});
  const [category, setCategory] = useState("DRINK");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    const values: BatchFormValues = {
      productName: String(formData.get("productName") ?? ""),
      quantity: String(formData.get("quantity") ?? ""),
      producedAt: String(formData.get("producedAt") ?? ""),
      expectedRegion: String(formData.get("expectedRegion") ?? ""),
      category: String(formData.get("category") ?? ""),
      expiryDate: String(formData.get("expiryDate") ?? ""),
      regulatoryNumber: String(formData.get("regulatoryNumber") ?? ""),
      manufacturerName: String(formData.get("manufacturerName") ?? ""),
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
  const categoryError = clientErrors.category ?? state.errors.category;
  const expiryDateError = clientErrors.expiryDate ?? state.errors.expiryDate;
  const regulatoryNumberError =
    clientErrors.regulatoryNumber ?? state.errors.regulatoryNumber;
  const manufacturerNameError =
    clientErrors.manufacturerName ?? state.errors.manufacturerName;

  return (
    <form action={formAction} onSubmit={handleSubmit} className="space-y-5">
      <FormField label="Product name" htmlFor="productName" error={productNameError}>
        <input
          id="productName"
          name="productName"
          type="text"
          required
          maxLength={120}
          placeholder="Demo Water 50cl"
          className={inputClassName}
        />
      </FormField>

      <FormField
        label="Category"
        htmlFor="category"
        error={categoryError}
        hint="Drinks, food, drugs and supplements have different rules."
      >
        <select
          id="category"
          name="category"
          required
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className={inputClassName}
        >
          {PRODUCT_CATEGORIES.map((value) => (
            <option key={value} value={value}>
              {categoryLabels[value]}
            </option>
          ))}
        </select>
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
          className={inputClassName}
        />
      </FormField>

      <FormField label="Produced on" htmlFor="producedAt" error={producedAtError}>
        <input
          id="producedAt"
          name="producedAt"
          type="date"
          required
          className={inputClassName}
        />
      </FormField>

      <FormField
        label="Expiry date"
        htmlFor="expiryDate"
        error={expiryDateError}
        hint="Required for food, drugs and supplements. It must be after the produced date."
      >
        <input
          id="expiryDate"
          name="expiryDate"
          type="date"
          className={inputClassName}
        />
      </FormField>

      <FormField
        label="Regulatory number"
        htmlFor="regulatoryNumber"
        error={regulatoryNumberError}
        hint="The NAFDAC number. Required for drugs and supplements."
      >
        <input
          id="regulatoryNumber"
          name="regulatoryNumber"
          type="text"
          maxLength={60}
          placeholder="NAFDAC-0000-0000"
          className={inputClassName}
        />
      </FormField>

      <FormField
        label="Manufacturer"
        htmlFor="manufacturerName"
        error={manufacturerNameError}
      >
        <input
          id="manufacturerName"
          name="manufacturerName"
          type="text"
          maxLength={120}
          placeholder="Demo Manufacturing Ltd"
          className={inputClassName}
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
          className={inputClassName}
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
        <p className="flex items-center gap-1.5 text-sm text-terracotta-text">
          <AlertCircleIcon className="h-4 w-4 shrink-0" />
          <span>{state.message}</span>
        </p>
      ) : null}

      <Button type="submit" disabled={pending} trailingArrow={!pending} className="w-full">
        {pending ? "Creating batch..." : "Create batch and generate codes"}
      </Button>
    </form>
  );
}
