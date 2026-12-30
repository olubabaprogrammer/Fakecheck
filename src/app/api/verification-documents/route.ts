import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { limitUpload } from "@/lib/limits";
import {
  detectFileType,
  isDocumentKind,
  MAX_DOCUMENT_BYTES,
  sanitizeFilename,
} from "@/lib/verification";
import { changeWhileEditable, documentInfoSelect } from "@/lib/verificationStore";

/** Room for the other parts of the multipart body. */
const FORM_OVERHEAD_BYTES = 64 * 1024;

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

/** Stores one certificate (`kind`, `file`) of the signed in brand. */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "BRAND" || !user.brandId) {
    return fail("Sign in as a brand first.", 401);
  }
  const brandId = user.brandId;

  const limit = limitUpload(brandId);
  if (!limit.allowed) {
    const response = fail("Too many uploads. Please wait a few minutes.", 429);
    response.headers.set("Retry-After", String(limit.retryAfterSeconds));
    return response;
  }

  // Refused before the body is read into memory.
  const length = Number(request.headers.get("content-length"));
  if (!length) return fail("The size of the upload is missing.", 411);
  if (length > MAX_DOCUMENT_BYTES + FORM_OVERHEAD_BYTES) {
    return fail("The file is larger than 5 MB.", 413);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("The upload could not be read.", 400);
  }

  const kind = form.get("kind");
  const file = form.get("file");
  if (!isDocumentKind(kind) || !(file instanceof File) || file.size === 0) {
    return fail("Choose a file to upload.", 400);
  }
  if (file.size > MAX_DOCUMENT_BYTES) {
    return fail("The file is larger than 5 MB.", 413);
  }

  const data = new Uint8Array(await file.arrayBuffer());
  const type = detectFileType(data);
  if (!type) {
    return fail("This is not a real PDF, JPG or PNG file.", 415);
  }

  const stored = {
    filename: sanitizeFilename(file.name, type.extension),
    mimeType: type.mimeType,
    sizeBytes: data.byteLength,
    data,
    uploadedAt: new Date(),
  };

  const result = await changeWhileEditable(brandId, async (tx) => {
    await tx.brand.update({
      where: { id: brandId },
      data: { reviewVersion: { increment: 1 } },
      select: { id: true },
    });
    return tx.verificationDocument.upsert({
      where: { brandId_kind: { brandId, kind } },
      create: { brandId, kind, ...stored },
      update: stored,
      select: documentInfoSelect,
    });
  });

  if (!result.ok) {
    return fail("This verification can no longer be changed.", 409);
  }
  return NextResponse.json({ document: result.value });
}
