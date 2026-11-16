import { isProductCategory } from "@/lib/categories";
import { isRegion } from "@/lib/regions";

export const MAX_NAME_LENGTH = 120;
export const MAX_DESCRIPTION_LENGTH = 2000;

export type ReportFormValues = {
  productName: string;
  shopName: string;
  region: string;
  description: string;
  code: string;
  category: string;
};

export type ReportFormField =
  | "productName"
  | "shopName"
  | "region"
  | "description"
  | "code"
  | "category";

export type ReportFormErrors = Partial<Record<ReportFormField, string>>;

export type ReportActionState = {
  errors: ReportFormErrors;
};

/**
 * The same rules run on the client (before the request) and on the server
 * (inside the server action). The server always has the final word.
 */
export function validateReportInput(values: ReportFormValues): ReportFormErrors {
  const errors: ReportFormErrors = {};

  const productName = values.productName.trim();
  if (!productName) {
    errors.productName = "The product name is required.";
  } else if (productName.length > MAX_NAME_LENGTH) {
    errors.productName = `The product name must be ${MAX_NAME_LENGTH} characters or fewer.`;
  }

  const shopName = values.shopName.trim();
  if (!shopName) {
    errors.shopName = "The shop or seller is required.";
  } else if (shopName.length > MAX_NAME_LENGTH) {
    errors.shopName = `The shop must be ${MAX_NAME_LENGTH} characters or fewer.`;
  }

  if (!isRegion(values.region.trim())) {
    errors.region = "Choose the state where you saw it.";
  }

  const description = values.description.trim();
  if (description.length < 5) {
    errors.description = "Please describe what you saw.";
  } else if (description.length > MAX_DESCRIPTION_LENGTH) {
    errors.description = `The description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer.`;
  }

  const code = values.code.trim().toUpperCase();
  if (code && !/^[A-Z0-9]{1,64}$/.test(code)) {
    errors.code = "A code only uses letters and digits.";
  }

  // The category is optional, but when it is filled in it has to be one of
  // the known categories.
  const category = values.category.trim();
  if (category && !isProductCategory(category)) {
    errors.category = "Choose one of the categories.";
  }

  return errors;
}

export function hasReportErrors(errors: ReportFormErrors): boolean {
  return Object.keys(errors).length > 0;
}
