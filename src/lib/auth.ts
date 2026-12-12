import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE,
  verifySessionToken,
  type SessionPayload,
  type SessionRole,
} from "@/lib/session";

export type AuthUser = {
  id: string;
  email: string;
  role: SessionRole;
  brandId: string | null;
  brandName?: string | null;
};

/**
 * The login state as it is stored in the cookie. This is an optimistic check:
 * callers that are about to read or write data should use the helpers below,
 * which also look the user up in the database.
 */
export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const session = await getSession();
  if (!session) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      role: true,
      brandId: true,
      brand: {
        select: { name: true },
      },
    },
  });

  if (!user) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    role: user.role,
    brandId: user.brandId,
    brandName: user.brand?.name ?? null,
  };
}

/**
 * A brand user, or a redirect to the login page. Use this in brand pages,
 * server actions and route handlers before touching brand data.
 */
export async function requireBrandUser(): Promise<AuthUser & { brandId: string }> {
  const user = await getCurrentUser();

  if (!user || user.role !== "BRAND" || !user.brandId) {
    redirect("/login");
  }

  return { ...user, brandId: user.brandId };
}

export async function requireRegulatorUser(): Promise<AuthUser> {
  const user = await getCurrentUser();

  if (!user || user.role !== "REGULATOR") {
    redirect("/login");
  }

  return user;
}
