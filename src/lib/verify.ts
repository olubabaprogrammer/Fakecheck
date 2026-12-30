import { Prisma, ScanResult } from "@/generated/prisma/client";

import { isBrandWithdrawn } from "@/lib/brandWithdrawal";
import { evaluateScan, getDetectionConfig } from "@/lib/detection";
import { prisma } from "@/lib/prisma";
import { isRegion } from "@/lib/regions";

export const MAX_CODE_LENGTH = 64;
export const FLAG_DUPLICATE_WINDOW_MS = 24 * 60 * 60 * 1000;

export type VerifyInput = {
  code: string;
  deviceId: string;
  region?: string | null;
  lat?: number | null;
  lng?: number | null;
};

export type VerifyCodeInfo = {
  value: string;
  status: string;
  productName: string;
  brandName: string;
  expectedRegion: string;
  category: string;
  expiryDate: string | null;
  regulatoryNumber: string | null;
  manufacturerName: string | null;
  /** True when the batch is past its expiry date. */
  expired: boolean;
};

export type VerifyFlag = {
  type: string;
  severity: string;
  details: string;
};

export type VerifyOutcome = {
  result: ScanResult;
  message: string;
  code: VerifyCodeInfo | null;
  flags: VerifyFlag[];
};

export type ParsedVerifyBody = {
  code: string;
  region: string | null;
  lat: number | null;
  lng: number | null;
  deviceId: string | null;
};

export const BRAND_REJECTED_MESSAGE =
  "This brand's registration was withdrawn by the regulator. Treat this pack with caution and consider reporting it.";

/**
 * Puts the warning about a withdrawn brand over the answer for the buyer. It
 * is worked out on every check and never stored, so approving the brand again
 * brings the normal answers back.
 */
export function withBrandWarning(
  outcome: VerifyOutcome,
  withdrawn: boolean,
): VerifyOutcome {
  if (!withdrawn || !outcome.code) return outcome;
  return {
    ...outcome,
    result: ScanResult.SUSPICIOUS,
    message: BRAND_REJECTED_MESSAGE,
    flags: [
      {
        type: "BRAND_REJECTED",
        severity: "HIGH",
        details: "The regulator withdrew the registration of this brand.",
      },
      ...outcome.flags,
    ],
  };
}

/**
 * Codes are printed on packaging in any shape, so they are compared after
 * trimming and upper-casing.
 */
export function normalizeCode(value: string): string {
  return value.trim().toUpperCase();
}

/**
 * Validates the body of `POST /api/verify`.
 */
export function parseVerifyBody(
  body: unknown,
): { ok: true; data: ParsedVerifyBody } | { ok: false; error: string } {
  if (typeof body !== "object" || body === null) {
    return { ok: false, error: "Send a JSON body with a code." };
  }

  const raw = body as Record<string, unknown>;

  if (typeof raw.code !== "string") {
    return { ok: false, error: "The code is required." };
  }

  const code = normalizeCode(raw.code);
  if (!code) {
    return { ok: false, error: "The code is required." };
  }
  if (code.length > MAX_CODE_LENGTH) {
    return { ok: false, error: "That code is too long." };
  }
  if (!/^[A-Z0-9]+$/.test(code)) {
    return { ok: false, error: "A code only uses letters and digits." };
  }

  let region: string | null = null;
  if (raw.region !== undefined && raw.region !== null && raw.region !== "") {
    if (typeof raw.region !== "string" || !isRegion(raw.region)) {
      return { ok: false, error: "Unknown region." };
    }
    region = raw.region;
  }

  const lat = readCoordinate(raw.lat, 90);
  if (!lat.ok) {
    return { ok: false, error: "The latitude is not valid." };
  }
  const lng = readCoordinate(raw.lng, 180);
  if (!lng.ok) {
    return { ok: false, error: "The longitude is not valid." };
  }

  const deviceId =
    typeof raw.deviceId === "string" && raw.deviceId.trim()
      ? raw.deviceId.trim().slice(0, 128)
      : null;

  return {
    ok: true,
    data: {
      code,
      region,
      lat: lat.value,
      lng: lng.value,
      deviceId,
    },
  };
}

function readCoordinate(
  value: unknown,
  limit: number,
): { ok: true; value: number | null } | { ok: false } {
  if (value === undefined || value === null || value === "") {
    return { ok: true, value: null };
  }
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed) || Math.abs(parsed) > limit) {
    return { ok: false };
  }
  return { ok: true, value: parsed };
}

/**
 * A product is expired when its expiry date is in the past. The result of
 * the scan does not change because of it: the code is still the code of the
 * batch, the pack is just past its date.
 */
export function isExpired(
  expiryDate: Date | null,
  now: Date = new Date(),
): boolean {
  if (!expiryDate) return false;
  return expiryDate.getTime() < now.getTime();
}

/**
 * Records one verification attempt, asks the clone detection for the result
 * and stores the scan, the new code status and the new flags in one
 * transaction.
 *
 * The row of the code is locked before anything is read. Scans of the same
 * code are judged one after the other, so two people who scan a cloned code
 * at the same moment cannot both be told it is genuine.
 */
export async function processVerification(
  input: VerifyInput,
): Promise<VerifyOutcome> {
  const enteredCode = normalizeCode(input.code);

  // Scans that wait for the lock need more than the default five seconds
  // when many arrive at once.
  return prisma.$transaction((tx) => judgeAndStore(tx, input, enteredCode), {
    maxWait: 10_000,
    timeout: 15_000,
  });
}

async function judgeAndStore(
  tx: Prisma.TransactionClient,
  input: VerifyInput,
  enteredCode: string,
): Promise<VerifyOutcome> {
  await tx.$queryRaw`SELECT "id" FROM "Code" WHERE "value" = ${enteredCode} FOR UPDATE`;

  // Taken after the lock, so the times follow the order of judging.
  const scannedAt = new Date();

  const code = await tx.code.findUnique({
    where: { value: enteredCode },
    include: { batch: { include: { brand: true } } },
  });

  const previousScans = code
    ? await tx.scanEvent.findMany({
        where: { codeId: code.id },
        orderBy: { scannedAt: "asc" },
        select: { deviceId: true, region: true, scannedAt: true },
      })
    : [];

  // Only the rule for unknown codes looks at these.
  const notFoundScans = code
    ? []
    : await tx.scanEvent.findMany({
        where: {
          result: ScanResult.NOT_FOUND,
          scannedAt: {
            gte: new Date(
              scannedAt.getTime() - getDetectionConfig(null).notFoundSpikeWindowMs,
            ),
          },
        },
        select: { enteredCode: true, region: true, scannedAt: true },
      });

  const outcome = evaluateScan({
    code: code
      ? { id: code.id, value: code.value, status: code.status }
      : null,
    batch: code
      ? {
          id: code.batch.id,
          expectedRegion: code.batch.expectedRegion,
          category: code.batch.category,
        }
      : null,
    scan: {
      deviceId: input.deviceId,
      region: input.region ?? null,
      scannedAt,
    },
    previousScans,
    notFoundScans,
    enteredCode,
  });

  await tx.scanEvent.create({
    data: {
      codeId: code?.id ?? null,
      enteredCode,
      deviceId: input.deviceId,
      region: input.region ?? null,
      lat: input.lat ?? null,
      lng: input.lng ?? null,
      result: outcome.result,
      message: outcome.message,
      scannedAt,
    },
  });

  if (code) {
    if (outcome.burnCode) {
      await tx.code.update({
        where: { id: code.id },
        data: { status: "BURNED" },
      });
    } else if (code.status === "UNUSED") {
      await tx.code.update({
        where: { id: code.id },
        data: { status: "CLAIMED", firstScannedAt: scannedAt },
      });
    }
  }

  for (const flag of outcome.flags) {
    const duplicate = await tx.flag.findFirst({
      where: {
        type: flag.type,
        codeId: code?.id ?? null,
        createdAt: {
          gte: new Date(scannedAt.getTime() - FLAG_DUPLICATE_WINDOW_MS),
        },
      },
      select: { id: true },
    });

    if (duplicate) {
      continue;
    }

    await tx.flag.create({
      data: {
        type: flag.type,
        severity: flag.severity,
        details: flag.details,
        batchId: code?.batchId ?? null,
        codeId: code?.id ?? null,
      },
    });
  }

  const info: VerifyCodeInfo | null = code
    ? {
        value: code.value,
        status: outcome.burnCode ? "BURNED" : code.status === "UNUSED" ? "CLAIMED" : code.status,
        productName: code.batch.productName,
        brandName: code.batch.brand.name,
        expectedRegion: code.batch.expectedRegion,
        category: code.batch.category,
        expiryDate: code.batch.expiryDate
          ? code.batch.expiryDate.toISOString()
          : null,
        regulatoryNumber: code.batch.regulatoryNumber,
        manufacturerName: code.batch.manufacturerName,
        expired: isExpired(code.batch.expiryDate, scannedAt),
      }
    : null;

  const answer: VerifyOutcome = {
    result: outcome.result,
    message: outcome.message,
    code: info,
    flags: outcome.flags.map((flag) => ({
      type: flag.type,
      severity: flag.severity,
      details: flag.details,
    })),
  };

  return withBrandWarning(
    answer,
    code ? await isBrandWithdrawn(tx, code.batch.brand) : false,
  );
}
