import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, describe, test } from "node:test";

import { DOCUMENT_KINDS, type VerificationValues } from "@/lib/verification";

const url = process.env.TEST_DATABASE_URL;
if (url && !["localhost", "127.0.0.1"].includes(new URL(url).hostname)) {
  throw new Error("TEST_DATABASE_URL must point at localhost.");
}

// Set before the client is loaded: without a test database it points nowhere.
process.env.DATABASE_URL = url ?? "postgres://127.0.0.1:1/none";

const REVIEW_DECISIONS = ["APPROVED", "NEEDS_INFO", "REJECTED"] as const;
let checkReview: typeof import("@/lib/brandReview").checkReview;
let reviewBrand: typeof import("@/lib/brandReview").reviewBrand;

before(async () => {
  ({ checkReview, reviewBrand } = await import("@/lib/brandReview"));
});

const values: VerificationValues = {
  companyName: "Test Company Ltd",
  cacNumber: "RC 123456",
  tinNumber: "12345678-0001",
  nafdacNumber: "A1-2345",
  phone: "+234 800 000 0000",
  address: "1 Test Street, Ikeja, Lagos",
  website: "",
};

const good = {
  role: "REGULATOR",
  status: "PENDING",
  decision: "APPROVED",
  note: "Looks fine",
  values,
  documentKinds: [...DOCUMENT_KINDS] as string[],
};

describe("checkReview", () => {
  for (const status of ["NOT_SUBMITTED", "PENDING", "NEEDS_INFO", "APPROVED", "REJECTED"]) {
    for (const decision of REVIEW_DECISIONS) {
      test(`${decision} on ${status} is ${status === "PENDING" ? "allowed" : "refused"}`, () => {
        assert.equal(checkReview({ ...good, status, decision }).ok, status === "PENDING");
      });
    }
  }

  test("only a regulator can decide", () => {
    for (const role of ["BRAND", "ADMIN", null]) {
      assert.equal(checkReview({ ...good, role }).ok, false);
    }
  });

  test("an unknown decision is refused", () => {
    for (const decision of ["PENDING", "NOT_SUBMITTED", "", null]) {
      assert.equal(checkReview({ ...good, decision }).ok, false);
    }
  });

  test("the note is optional to approve and required otherwise", () => {
    assert.equal(checkReview({ ...good, note: "" }).ok, true);
    for (const decision of ["REJECTED", "NEEDS_INFO"]) {
      assert.equal(checkReview({ ...good, decision, note: "" }).ok, false);
      assert.equal(checkReview({ ...good, decision, note: "abcd" }).ok, false);
      assert.equal(checkReview({ ...good, decision, note: "abcde" }).ok, true);
    }
  });

  test("a note can have 1000 characters, not more", () => {
    for (const decision of REVIEW_DECISIONS) {
      assert.equal(checkReview({ ...good, decision, note: "a".repeat(1000) }).ok, true);
      assert.equal(checkReview({ ...good, decision, note: "a".repeat(1001) }).ok, false);
    }
  });

  test("approving needs every required field", () => {
    for (const field of Object.keys(values) as (keyof VerificationValues)[]) {
      const result = checkReview({ ...good, values: { ...values, [field]: "" } });
      assert.equal(result.ok, field === "website", field);
    }
  });

  test("approving needs both documents, asking for more does not", () => {
    for (const kind of DOCUMENT_KINDS) {
      assert.equal(checkReview({ ...good, documentKinds: [kind] }).ok, false);
      assert.equal(
        checkReview({ ...good, decision: "NEEDS_INFO", documentKinds: [kind] }).ok,
        true,
      );
    }
  });
});

test("reviewBrand refuses a wrong role before it uses the database", async () => {
  const input = { brandId: "x", decision: "APPROVED", note: "" };
  assert.equal((await reviewBrand(input, async () => null)).ok, false);
  assert.equal(
    (await reviewBrand(input, async () => ({ id: "x", role: "BRAND" }))).ok,
    false,
  );
});

describe("reviewBrand", { skip: url ? false : "TEST_DATABASE_URL is not set" }, () => {
  let prisma: typeof import("@/lib/prisma").prisma;
  let userId = "";
  const brandIds: string[] = [];
  const regulator = async () => ({ id: userId, role: "REGULATOR" as const });

  async function createBrand(kinds: readonly (typeof DOCUMENT_KINDS)[number][]) {
    const brand = await prisma.brand.create({
      data: {
        name: "Review test",
        status: "PENDING",
        verification: { create: { ...values, submittedAt: new Date() } },
        documents: {
          create: kinds.map((kind) => ({
            kind,
            filename: "a.pdf",
            mimeType: "application/pdf",
            sizeBytes: 4,
            data: new Uint8Array([0x25, 0x50, 0x44, 0x46]),
          })),
        },
      },
    });
    brandIds.push(brand.id);
    return brand.id;
  }

  before(async () => {
    ({ prisma } = await import("@/lib/prisma"));
    const user = await prisma.user.create({
      data: { email: `${randomUUID()}@example.com`, passwordHash: "x", role: "REGULATOR" },
    });
    userId = user.id;
  });

  after(async () => {
    await prisma.brandReviewLog.deleteMany({ where: { brandId: { in: brandIds } } });
    await prisma.brand.deleteMany({ where: { id: { in: brandIds } } });
    await prisma.user.delete({ where: { id: userId } });
    await prisma.$disconnect();
  });

  test("of simultaneous decisions exactly one counts", async () => {
    for (let round = 0; round < 5; round++) {
      const brandId = await createBrand(DOCUMENT_KINDS);
      const results = await Promise.all(
        ["APPROVED", "REJECTED", "NEEDS_INFO", "APPROVED"].map((decision) =>
          reviewBrand({ brandId, decision, note: "A clear note" }, regulator),
        ),
      );
      const logs = await prisma.brandReviewLog.findMany({ where: { brandId } });
      const brand = await prisma.brand.findUniqueOrThrow({ where: { id: brandId } });
      assert.equal(results.filter((result) => result.ok).length, 1);
      assert.equal(logs.length, 1);
      assert.equal(brand.status, logs[0].decision);
    }
  });

  test("a refused approval changes nothing", async () => {
    const brandId = await createBrand(["CAC_CERTIFICATE"]);
    const result = await reviewBrand({ brandId, decision: "APPROVED", note: "" }, regulator);
    const brand = await prisma.brand.findUniqueOrThrow({
      where: { id: brandId },
      include: { verification: true, reviewLogs: true },
    });
    assert.equal(result.ok, false);
    assert.equal(brand.status, "PENDING");
    assert.equal(brand.verification?.reviewedAt, null);
    assert.equal(brand.reviewLogs.length, 0);
  });

  test("a decision keeps the trimmed note and the reviewer", async () => {
    const brandId = await createBrand(DOCUMENT_KINDS);
    await reviewBrand({ brandId, decision: "REJECTED", note: "  Wrong number \r\n" }, regulator);
    const record = await prisma.brandVerification.findUniqueOrThrow({ where: { brandId } });
    assert.equal(record.reviewNote, "Wrong number");
    assert.equal(record.reviewedById, userId);
    assert.ok(record.reviewedAt);
  });

  test("an unknown brand is refused", async () => {
    const input = { brandId: "nope", decision: "APPROVED", note: "" };
    assert.equal((await reviewBrand(input, regulator)).ok, false);
  });
});
