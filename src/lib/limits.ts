import { checkRateLimit, resetRateLimit } from "@/lib/rateLimit";

const MINUTE = 60_000;

/**
 * All the attempt limits in one place.
 *
 * The limits per address are generous, because mobile networks put many
 * phones behind one address.
 */
export const limitConfig = {
  verifyPerDevice: { maxRequests: 10, windowMs: MINUTE },
  verifyPerIp: { maxRequests: 60, windowMs: MINUTE },
  loginPerAccount: { maxRequests: 5, windowMs: 15 * MINUTE },
  loginPerIp: { maxRequests: 30, windowMs: 15 * MINUTE },
  signupPerDevice: { maxRequests: 5, windowMs: 10 * MINUTE },
  signupPerIp: { maxRequests: 20, windowMs: 10 * MINUTE },
  uploadPerBrand: { maxRequests: 20, windowMs: 10 * MINUTE },
};

export type LimitResult = ReturnType<typeof checkRateLimit>;

/** The address is counted first: a script can make up a device every time. */
export function limitVerify(
  ip: string,
  deviceId: string,
  now: number = Date.now(),
): LimitResult {
  const byIp = checkRateLimit(`verify:ip:${ip}`, now, limitConfig.verifyPerIp);
  if (!byIp.allowed) return byIp;

  return checkRateLimit(
    `verify:device:${deviceId}`,
    now,
    limitConfig.verifyPerDevice,
  );
}

function loginAccountKey(ip: string, email: string): string {
  return `login:account:${ip}:${email}`;
}

/**
 * The account limit is per address and email together, so a stranger cannot
 * lock somebody else out by guessing on their email.
 */
export function limitLogin(
  ip: string,
  email: string,
  now: number = Date.now(),
): LimitResult {
  const byIp = checkRateLimit(`login:ip:${ip}`, now, limitConfig.loginPerIp);
  if (!byIp.allowed) return byIp;

  return checkRateLimit(
    loginAccountKey(ip, email),
    now,
    limitConfig.loginPerAccount,
  );
}

/** Call after a correct password, so earlier typos do not count any more. */
export function clearLoginLimit(ip: string, email: string) {
  resetRateLimit(loginAccountKey(ip, email));
}

export function limitSignup(
  ip: string,
  deviceId: string | null,
  now: number = Date.now(),
): LimitResult {
  const byIp = checkRateLimit(`signup:ip:${ip}`, now, limitConfig.signupPerIp);
  if (!byIp.allowed || !deviceId) return byIp;

  return checkRateLimit(
    `signup:device:${deviceId}`,
    now,
    limitConfig.signupPerDevice,
  );
}

export function limitUpload(
  brandId: string,
  now: number = Date.now(),
): LimitResult {
  return checkRateLimit(`upload:${brandId}`, now, limitConfig.uploadPerBrand);
}
