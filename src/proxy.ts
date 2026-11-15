import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

const BRAND_PATHS = ["/brand", "/api/batches", "/demo"];
const REGULATOR_PATHS = ["/regulator"];

function matches(pathname: string, prefixes: string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Fast, optimistic protection: read the signed session cookie and send
 * visitors without the right role to /login. Every page, server action and
 * route handler checks the session again close to the data; this is only the
 * first gate (see `src/lib/auth.ts`).
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const needsBrand = matches(pathname, BRAND_PATHS);
  const needsRegulator = matches(pathname, REGULATOR_PATHS);

  if (!needsBrand && !needsRegulator) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token);

  const allowed =
    session !== null &&
    (needsBrand ? session.role === "BRAND" : session.role === "REGULATOR");

  if (!allowed) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/brand/:path*",
    "/brand",
    "/api/batches/:path*",
    "/demo",
    "/regulator/:path*",
    "/regulator",
  ],
};
