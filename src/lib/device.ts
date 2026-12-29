import { cookies } from "next/headers";
import { headers } from "next/headers";
import { randomUUID } from "node:crypto";

export const DEVICE_COOKIE = "fc_device";
export const DEVICE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function newDeviceId(): string {
  return randomUUID();
}

/**
 * The address a request came from, for counting attempts.
 *
 * The `fc_device` cookie cannot be used for that on its own: a script can
 * leave it out, or send a new one, on every request.
 *
 * The header is only as good as the proxy in front of the app. The host has
 * to overwrite `x-forwarded-for`; if it passes on what the visitor sent, the
 * address can be faked.
 */
export async function getClientIp(): Promise<string> {
  const headerList = await headers();
  const forwarded = headerList.get("x-forwarded-for")?.split(",")[0]?.trim();

  return forwarded || headerList.get("x-real-ip")?.trim() || "unknown";
}

export async function getDeviceCookie(): Promise<string | null> {
  const store = await cookies();
  return store.get(DEVICE_COOKIE)?.value ?? null;
}
