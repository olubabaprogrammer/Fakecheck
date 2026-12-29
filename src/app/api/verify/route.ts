import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import {
  DEVICE_COOKIE,
  DEVICE_COOKIE_MAX_AGE,
  getClientIp,
  newDeviceId,
} from "@/lib/device";
import { limitVerify } from "@/lib/limits";
import { parseVerifyBody, processVerification } from "@/lib/verify";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send a JSON body." }, { status: 400 });
  }

  const parsed = parseVerifyBody(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const cookieStore = await cookies();
  const existingDeviceId = cookieStore.get(DEVICE_COOKIE)?.value;
  const isNewDevice = !existingDeviceId;

  // A device id may only be overridden outside production. The demo page
  // uses this to simulate several phones at once.
  const deviceId =
    process.env.NODE_ENV !== "production" && parsed.data.deviceId
      ? parsed.data.deviceId
      : (existingDeviceId ?? newDeviceId());

  const limit = limitVerify(await getClientIp(), deviceId);
  if (!limit.allowed) {
    const response = NextResponse.json(
      { error: "Too many verification attempts. Please wait a minute." },
      { status: 429 },
    );
    response.headers.set("Retry-After", String(limit.retryAfterSeconds));
    return response;
  }

  const outcome = await processVerification({
    code: parsed.data.code,
    deviceId,
    region: parsed.data.region,
    lat: parsed.data.lat,
    lng: parsed.data.lng,
  });

  const response = NextResponse.json(outcome);

  if (isNewDevice) {
    response.cookies.set({
      name: DEVICE_COOKIE,
      value: deviceId,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: DEVICE_COOKIE_MAX_AGE,
    });
  }

  return response;
}
