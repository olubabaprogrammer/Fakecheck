import { NextResponse, type NextRequest } from "next/server";

import {
  SESSION_COOKIE,
  verifySessionToken,
  type SessionRole,
} from "@/lib/session";

const BRAND_PATHS = ["/brand", "/api/batches", "/demo"];
const REGULATOR_PATHS = ["/regulator"];

/**
 * Pages that stay public. A visitor who is not signed in may open them; a
 * visitor who is signed in is sent to the page they belong to.
 */
const PUBLIC_PATHS = ["/login", "/signup"];

function matches(pathname: string, prefixes: string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function homePath(role: SessionRole): string {
  if (role === "REGULATOR") return "/regulator";
  if (role === "BRAND") return "/brand";
  return "/";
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
  const isPublic = matches(pathname, PUBLIC_PATHS);

  if (!needsBrand && !needsRegulator && !isPublic) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token);

  // /login and /signup are public: they only send a signed in visitor to
  // the page they belong to, they never block the page itself.
  if (isPublic) {
    if (!session) {
      return NextResponse.next();
    }

    const url = request.nextUrl.clone();
    url.pathname = homePath(session.role);
    url.search = "";
    return NextResponse.redirect(url);
  }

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
    "/login",
    "/signup",
  ],
};
