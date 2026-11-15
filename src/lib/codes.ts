import { randomInt } from "node:crypto";

import type { Prisma } from "@/generated/prisma/client";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const CODE_LENGTH = 10;
const MAX_ATTEMPTS = 10;

export function generateCode(): string {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += ALPHABET[randomInt(ALPHABET.length)];
  }
  return code;
}

/**
 * Generates `count` unique codes of 10 uppercase letters and digits.
 */
export function generateCodes(count: number): string[] {
  const codes = new Set<string>();
  while (codes.size < count) {
    codes.add(generateCode());
  }
  return Array.from(codes);
}

/**
 * Inserts exactly `count` codes for a batch.
 *
 * Codes are written with `createMany` and `skipDuplicates`, so codes that
 * already exist in the database are ignored. If that leaves a shortfall, new
 * codes are generated and inserted again until the batch holds the requested
 * number of codes.
 */
export async function insertCodes(
  tx: Prisma.TransactionClient,
  batchId: string,
  count: number,
): Promise<void> {
  let inserted = 0;
  let attempts = 0;

  while (inserted < count) {
    if (attempts >= MAX_ATTEMPTS) {
      throw new Error("Could not generate enough unique codes for the batch.");
    }
    attempts += 1;

    const codes = generateCodes(count - inserted);
    const result = await tx.code.createMany({
      data: codes.map((value) => ({ batchId, value })),
      skipDuplicates: true,
    });

    inserted += result.count;
  }
}
