import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { BrandStatusValue } from "@/lib/verification";

export type CurrentBrand = {
  id: string;
  name: string;
  status: BrandStatusValue;
};

/**
 * The brand of the logged in user.
 *
 * The user comes from the session cookie created at login (see
 * `src/lib/session.ts`). A user with the BRAND role is always linked to one
 * brand, and every brand query must filter by that brand id.
 */
export async function getCurrentBrand(): Promise<CurrentBrand | null> {
  const user = await getCurrentUser();

  if (!user || user.role !== "BRAND" || !user.brandId) {
    return null;
  }

  const brand = await prisma.brand.findUnique({
    where: { id: user.brandId },
    select: { id: true, name: true, status: true },
  });

  return brand;
}
