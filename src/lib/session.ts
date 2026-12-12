import { SignJWT, jwtVerify } from "jose";

import { UserRole } from "@/generated/prisma/enums";

export const SESSION_COOKIE = "fc_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

export type SessionRole = (typeof UserRole)[keyof typeof UserRole];

const SESSION_ROLES: readonly unknown[] = Object.values(UserRole);

export type SessionPayload = {
  userId: string;
  email: string;
  role: SessionRole;
};

const DEV_SECRET = "fakecheck-development-only-secret-do-not-use-in-production";

function getSecret(): Uint8Array {
  const value = process.env.SESSION_SECRET;

  if (!value) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SESSION_SECRET is not set. Add it to the environment.");
    }
    // Handy in development: no setup needed. Production must set its own
    // secret (see `.env.example`).
    return new TextEncoder().encode(DEV_SECRET);
  }

  return new TextEncoder().encode(value);
}

export async function createSessionToken(
  payload: SessionPayload,
): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    email: payload.email,
    role: payload.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(getSecret());
}

export async function verifySessionToken(
  token: string | undefined,
): Promise<SessionPayload | null> {
  if (!token) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, getSecret());

    const userId = payload.userId;
    const email = payload.email;
    const role = payload.role;

    if (
      typeof userId !== "string" ||
      typeof email !== "string" ||
      !SESSION_ROLES.includes(role)
    ) {
      return null;
    }

    return { userId, email, role: role as SessionRole };
  } catch {
    return null;
  }
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  };
}
