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
const STALE =
  "This brand changed while you were looking. Reload the page and review it again.";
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
  changedSinceApproval: false,
  decision: "APPROVED",
  note: "Looks fine",
  values,
  documentKinds: [...DOCUMENT_KINDS] as string[],
};

describe("checkReview", () => {
  for (const status of ["NOT_SUBMITTED", "PENDING", "NEEDS_INFO", "APPROVED", "REJECTED"]) {
    for (const decision of REVIEW_DECISIONS) {
      const allowed =
        status === "PENDING" || (status === "APPROVED" && decision === "REJECTED");
      test(`${decision} on ${status} is ${allowed ? "allowed" : "refused"}`, () => {
        assert.equal(checkReview({ ...good, status, decision }).ok, allowed);
      });
    }
  }

  test("keeping approved needs an approved brand with an update", () => {
    const keep = { ...good, decision: "KEEP_APPROVED", note: "" };
    for (const status of ["NOT_SUBMITTED", "PENDING", "NEEDS_INFO", "APPROVED", "REJECTED"]) {
      for (const changedSinceApproval of [true, false]) {
        assert.equal(
          checkReview({ ...keep, status, changedSinceApproval }).ok,
          status === "APPROVED" && changedSinceApproval,
          `${status} ${changedSinceApproval}`,
        );
      }
    }
    const allowed = { ...keep, status: "APPROVED", changedSinceApproval: true };
    assert.equal(checkReview({ ...allowed, role: "BRAND" }).ok, false);
    assert.equal(checkReview({ ...allowed, note: "a".repeat(1001) }).ok, false);
    assert.equal(checkReview({ ...allowed, decision: "REJECTED", note: "A reason" }).ok, true);
    assert.equal(checkReview({ ...allowed, decision: "UPDATED" }).ok, false);
  });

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

  test("rejecting an approved brand needs a regulator and a proper note", () => {
    const withdraw = { ...good, status: "APPROVED", decision: "REJECTED" };
    assert.equal(checkReview(withdraw).ok, true);
    assert.equal(checkReview({ ...withdraw, documentKinds: [] }).ok, true);
    assert.equal(checkReview({ ...withdraw, role: "BRAND" }).ok, false);
    for (const note of ["", "abcd", "a".repeat(1001)]) {
      assert.equal(checkReview({ ...withdraw, note }).ok, false);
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
  const input = { brandId: "x", decision: "APPROVED", note: "", expectedVersion: 0 };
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
          reviewBrand({ brandId, decision, note: "A clear note", expectedVersion: 0 }, regulator),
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
    const result = await reviewBrand(
      { brandId, decision: "APPROVED", note: "", expectedVersion: 0 },
      regulator,
    );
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
    await reviewBrand(
      { brandId, decision: "REJECTED", note: "  Wrong number \r\n", expectedVersion: 0 },
      regulator,
    );
    const record = await prisma.brandVerification.findUniqueOrThrow({ where: { brandId } });
    assert.equal(record.reviewNote, "Wrong number");
    assert.equal(record.reviewedById, userId);
    assert.ok(record.reviewedAt);
  });

  test("an approved brand can be rejected, once, and the log keeps what it was", async () => {
    const brandId = await createBrand(DOCUMENT_KINDS);
    const decide = (decision: string, expectedVersion: number, note = "A clear note") =>
      reviewBrand({ brandId, decision, note, expectedVersion }, regulator);

    assert.equal((await decide("APPROVED", 0)).ok, true);
    assert.equal((await decide("APPROVED", 1)).ok, false);
    assert.equal((await decide("NEEDS_INFO", 1)).ok, false);
    assert.equal((await decide("REJECTED", 1, "  abc  ")).ok, false);
    assert.equal((await decide("REJECTED", 1)).ok, true);
    assert.deepEqual(await decide("REJECTED", 1), { ok: false, error: STALE });
    assert.equal((await decide("REJECTED", 2)).ok, false);

    const brand = await prisma.brand.findUniqueOrThrow({
      where: { id: brandId },
      include: { reviewLogs: { orderBy: { createdAt: "asc" } } },
    });
    assert.equal(brand.status, "REJECTED");
    assert.equal(brand.reviewVersion, 2);
    assert.deepEqual(
      brand.reviewLogs.map((log) => [log.previousStatus, log.decision]),
      [["PENDING", "APPROVED"], ["APPROVED", "REJECTED"]],
    );
  });

  test("a stale version is refused and changes nothing", async () => {
    const brandId = await createBrand(DOCUMENT_KINDS);
    await prisma.brand.update({ where: { id: brandId }, data: { reviewVersion: 3 } });
    for (const expectedVersion of [2, 4, -1]) {
      const input = { brandId, decision: "APPROVED", note: "", expectedVersion };
      assert.deepEqual(await reviewBrand(input, regulator), { ok: false, error: STALE });
    }
    const brand = await prisma.brand.findUniqueOrThrow({
      where: { id: brandId },
      include: { reviewLogs: true },
    });
    assert.equal(brand.status, "PENDING");
    assert.equal(brand.reviewVersion, 3);
    assert.equal(brand.reviewLogs.length, 0);
  });

  test("keep approved clears the flag once and needs the current version", async () => {
    const brandId = await createBrand(DOCUMENT_KINDS);
    await prisma.brand.update({
      where: { id: brandId },
      data: { status: "APPROVED", changedSinceApprovalAt: new Date(), reviewVersion: 4 },
    });
    const keep = (expectedVersion: number) =>
      reviewBrand({ brandId, decision: "KEEP_APPROVED", note: "", expectedVersion }, regulator);

    assert.deepEqual(await keep(3), { ok: false, error: STALE });
    assert.equal((await keep(4)).ok, true);
    assert.deepEqual(await keep(4), { ok: false, error: STALE });
    assert.equal((await keep(5)).ok, false);

    const brand = await prisma.brand.findUniqueOrThrow({
      where: { id: brandId },
      include: { reviewLogs: true },
    });
    assert.equal(brand.status, "APPROVED");
    assert.equal(brand.changedSinceApprovalAt, null);
    assert.equal(brand.reviewVersion, 5);
    assert.deepEqual(brand.reviewLogs.map((log) => log.decision), ["KEEP_APPROVED"]);
  });

  test("rejecting an updated brand clears the flag", async () => {
    const brandId = await createBrand(DOCUMENT_KINDS);
    await prisma.brand.update({
      where: { id: brandId },
      data: { status: "APPROVED", changedSinceApprovalAt: new Date() },
    });
    const input = { brandId, decision: "REJECTED", note: "A clear note", expectedVersion: 0 };
    assert.equal((await reviewBrand(input, regulator)).ok, true);
    const brand = await prisma.brand.findUniqueOrThrow({ where: { id: brandId } });
    assert.equal(brand.status, "REJECTED");
    assert.equal(brand.changedSinceApprovalAt, null);
  });

  test("an unknown brand is refused", async () => {
    const input = { brandId: "nope", decision: "APPROVED", note: "", expectedVersion: 0 };
    assert.equal((await reviewBrand(input, regulator)).ok, false);
  });
});
