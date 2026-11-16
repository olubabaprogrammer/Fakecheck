"use server";

import { hash } from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getClientKey } from "@/lib/device";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rateLimit";
import {
  SESSION_COOKIE,
  createSessionToken,
  sessionCookieOptions,
} from "@/lib/session";
import {
  hasSignupErrors,
  normalizeEmail,
  validateSignupInput,
  type SignupActionState,
} from "@/lib/signup";

const SIGNUP_MAX_ATTEMPTS = 5;
const SIGNUP_WINDOW_MS = 10 * 60 * 1000;

const EMAIL_TAKEN = "That email address is already in use.";

export async function signUp(
  _previous: SignupActionState,
  formData: FormData,
): Promise<SignupActionState> {
  const clientKey = await getClientKey();
  const limit = checkRateLimit(`signup:${clientKey}`, Date.now(), {
    maxRequests: SIGNUP_MAX_ATTEMPTS,
    windowMs: SIGNUP_WINDOW_MS,
  });

  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSeconds / 60));
    return {
      errors: {},
      message: `Too many signup attempts. Please try again in ${minutes} minute(s).`,
    };
  }

  const values = {
    brandName: String(formData.get("brandName") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  };

  const errors = validateSignupInput(values);
  if (hasSignupErrors(errors)) {
    return { errors, message: null };
  }

  const email = normalizeEmail(values.email);
  const brandName = values.brandName.trim();

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) {
    return { errors: { email: EMAIL_TAKEN }, message: null };
  }

  // The same work factor as the seed script uses.
  const passwordHash = await hash(values.password, 10);

  let user;
  try {
    user = await prisma.$transaction(async (tx) => {
      const brand = await tx.brand.create({ data: { name: brandName } });

      // The role is decided here on the server, never read from the form.
      return tx.user.create({
        data: { email, passwordHash, role: "BRAND", brandId: brand.id },
      });
    });
  } catch (error) {
    // Two people can pick the same email at the same time; the database has
    // the last word.
    if (isUniqueViolation(error)) {
      return { errors: { email: EMAIL_TAKEN }, message: null };
    }
    throw error;
  }

  const token = await createSessionToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });

  const store = await cookies();
  store.set(SESSION_COOKIE, token, sessionCookieOptions());

  redirect("/brand");
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2002"
  );
}
