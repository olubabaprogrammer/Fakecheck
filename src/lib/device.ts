import { randomUUID } from "node:crypto";

export const DEVICE_COOKIE = "fc_device";
export const DEVICE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function newDeviceId(): string {
  return randomUUID();
}
