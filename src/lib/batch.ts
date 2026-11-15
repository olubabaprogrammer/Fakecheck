import { isRegion } from "@/lib/regions";

export const MIN_QUANTITY = 1;
export const MAX_QUANTITY = 5000;

export type BatchFormValues = {
  productName: string;
  quantity: string;
  producedAt: string;
  expectedRegion: string;
};

export type BatchFormField =
  | "productName"
  | "quantity"
  | "producedAt"
  | "expectedRegion";

export type BatchFormErrors = Partial<Record<BatchFormField, string>>;

export type BatchActionState = {
  errors: BatchFormErrors;
  message: string | null;
};

function parseQuantity(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  return Number(trimmed);
}

function parseDate(value: string): Date | null {
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  const date = new Date(`${trimmed}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

/**
 * The same rules run on the client (before the request) and on the server
 * (inside the server action). The server always has the final word.
 */
export function validateBatchInput(values: BatchFormValues): BatchFormErrors {
  const errors: BatchFormErrors = {};

  const productName = values.productName.trim();
  if (!productName) {
    errors.productName = "Product name is required.";
  } else if (productName.length > 120) {
    errors.productName = "Product name must be 120 characters or fewer.";
  }

  const quantity = parseQuantity(values.quantity);
  if (quantity === null) {
    errors.quantity = `Quantity must be a whole number between ${MIN_QUANTITY} and ${MAX_QUANTITY}.`;
  } else if (quantity < MIN_QUANTITY || quantity > MAX_QUANTITY) {
    errors.quantity = `Quantity must be between ${MIN_QUANTITY} and ${MAX_QUANTITY}.`;
  }

  if (!parseDate(values.producedAt)) {
    errors.producedAt = "Pick the date the batch was produced.";
  }

  if (!isRegion(values.expectedRegion.trim())) {
    errors.expectedRegion = "Choose the region where the batch is expected.";
  }

  return errors;
}

export function hasErrors(errors: BatchFormErrors): boolean {
  return Object.keys(errors).length > 0;
}
