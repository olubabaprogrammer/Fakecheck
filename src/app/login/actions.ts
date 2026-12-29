"use server";

import { compare } from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getClientIp } from "@/lib/device";
import { clearLoginLimit, limitLogin } from "@/lib/limits";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE,
  createSessionToken,
  sessionCookieOptions,
} from "@/lib/session";

export type LoginState = {
  error: string | null;
};

export async function login(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Enter your email and password." };
  }

  // Counted before the password is checked, so parallel guesses count too.
  const ip = await getClientIp();
  const limit = limitLogin(ip, email);
  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSeconds / 60));
    return {
      error: `Too many sign in attempts. Please try again in ${minutes} minute(s).`,
    };
  }

  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !(await compare(password, user.passwordHash))) {
    return { error: "Wrong email or password." };
  }

  clearLoginLimit(ip, email);

  const token = await createSessionToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });

  const store = await cookies();
  store.set(SESSION_COOKIE, token, sessionCookieOptions());

  redirect(
    user.role === "REGULATOR"
      ? "/regulator"
      : user.role === "BRAND"
        ? "/brand"
        : "/",
  );
}

export async function logout() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/login");
}
