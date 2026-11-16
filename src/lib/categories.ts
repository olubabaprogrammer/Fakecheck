/**
 * The product categories of the app.
 *
 * The values are the same strings as the `ProductCategory` enum in the
 * Prisma schema. They are written out here (instead of imported from the
 * generated client) so that this file can also be used in the browser,
 * where the Prisma client does not belong.
 */
export const PRODUCT_CATEGORIES = [
  "DRINK",
  "FOOD",
  "DRUG",
  "SUPPLEMENT",
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const DEFAULT_CATEGORY: ProductCategory = "DRINK";

/** How a category is called to a buyer. */
export const categoryLabels: Record<ProductCategory, string> = {
  DRINK: "Drink",
  FOOD: "Food",
  DRUG: "Drug",
  SUPPLEMENT: "Supplement",
};

/**
 * What a batch of this category has to fill in.
 *
 * - A drug or a supplement always has a regulatory number.
 * - Everything except a drink has an expiry date.
 */
export const categoryRules: Record<
  ProductCategory,
  { regulatoryNumberRequired: boolean; expiryDateRequired: boolean }
> = {
  DRINK: { regulatoryNumberRequired: false, expiryDateRequired: false },
  FOOD: { regulatoryNumberRequired: false, expiryDateRequired: true },
  DRUG: { regulatoryNumberRequired: true, expiryDateRequired: true },
  SUPPLEMENT: { regulatoryNumberRequired: true, expiryDateRequired: true },
};

export function isProductCategory(value: string): value is ProductCategory {
  return (PRODUCT_CATEGORIES as readonly string[]).includes(value);
}

export function categoryLabel(value: string | null | undefined): string {
  if (!value || !isProductCategory(value)) {
    return "";
  }
  return categoryLabels[value];
}

/**
 * Medicines get an extra note: a code proves the scan history of a unit, it
 * says nothing about the contents.
 */
export function needsMedicineNotice(
  value: string | null | undefined,
): boolean {
  return value === "DRUG" || value === "SUPPLEMENT";
}
