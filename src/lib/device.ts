import { cookies } from "next/headers";
import { headers } from "next/headers";
import { randomUUID } from "node:crypto";

export const DEVICE_COOKIE = "fc_device";
export const DEVICE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function newDeviceId(): string {
  return randomUUID();
}

/**
 * A key that stands for "this browser" when a limit has to be counted per
 * device.
 *
 * The `fc_device` cookie is the usual answer, but it only exists for people
 * who already verified a code. For the others the address of the request is
 * used, so one browser cannot create endless accounts.
 */
export async function getClientKey(): Promise<string> {
  const store = await cookies();
  const deviceId = store.get(DEVICE_COOKIE)?.value;

  if (deviceId) {
    return `device:${deviceId}`;
  }

  const headerList = await headers();
  const forwarded = headerList.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip =
    forwarded || headerList.get("x-real-ip")?.trim() || "unknown";

  return `ip:${ip}`;
}
