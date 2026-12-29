import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const PRIVATE_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "private, no-store",
  "Content-Security-Policy": "default-src 'none'; sandbox",
};

/**
 * A certificate, for the brand that owns it and for regulators. Everybody
 * else gets the same 404 as for a document that does not exist.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const user = await getCurrentUser();

  const mayRead =
    user?.role === "REGULATOR" || (user?.role === "BRAND" && user.brandId);

  // The owner is part of the query, so the file of another brand is never read.
  const document = mayRead
    ? await prisma.verificationDocument.findFirst({
        where: {
          id,
          ...(user.role === "REGULATOR" ? {} : { brandId: user.brandId! }),
        },
        select: { filename: true, mimeType: true, data: true },
      })
    : null;

  if (!document) {
    return new Response("Not found", { status: 404, headers: PRIVATE_HEADERS });
  }

  return new Response(document.data, {
    headers: {
      ...PRIVATE_HEADERS,
      "Content-Type": document.mimeType,
      "Content-Disposition": `inline; filename="${document.filename}"`,
    },
  });
}
