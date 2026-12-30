import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, describe, test } from "node:test";

import {
  changedFieldNames,
  DOCUMENT_KINDS,
  type VerificationValues,
} from "@/lib/verification";

const url = process.env.TEST_DATABASE_URL;
if (url && !["localhost", "127.0.0.1"].includes(new URL(url).hostname)) {
  throw new Error("TEST_DATABASE_URL must point at localhost.");
}

const values: VerificationValues = {
  companyName: "Test Company Ltd",
  cacNumber: "RC 123456",
  tinNumber: "12345678-0001",
  nafdacNumber: "A1-2345",
  phone: "+234 800 000 0000",
  address: "1 Test Street, Ikeja, Lagos",
  website: "",
};

describe("changedFieldNames", () => {
  test("names the changed fields, never their values", () => {
    const names = changedFieldNames(values, { ...values, phone: "0999", tinNumber: "77" });
    assert.deepEqual(names, ["tax ID", "phone"]);
  });

  test("spaces around a value and empty instead of null are no change", () => {
    const before = { ...values, website: null };
    assert.deepEqual(changedFieldNames(before, { ...values, phone: ` ${values.phone} ` }), []);
  });

  test("everything filled in is new when there was nothing", () => {
    assert.equal(changedFieldNames({}, values).length, 6);
  });
});

describe("approved brand update", { skip: url ? false : "TEST_DATABASE_URL is not set" }, () => {
  let prisma: typeof import("@/lib/prisma").prisma;
  let update: typeof import("@/lib/approvedUpdate");
  let userId = "";
  const brandIds: string[] = [];

  const file = (text: string) => ({
    filename: "a.pdf",
    mimeType: "application/pdf",
    sizeBytes: text.length,
    data: new Uint8Array(Buffer.from(text)),
  });

  async function createBrand(status: "APPROVED" | "PENDING" | "REJECTED" | "NOT_SUBMITTED") {
    const brand = await prisma.brand.create({
      data: {
        name: "Update test",
        status,
        verification: { create: values },
        documents: { create: DOCUMENT_KINDS.map((kind) => ({ kind, ...file("%PDF old") })) },
      },
    });
    brandIds.push(brand.id);
    return brand.id;
  }
  const read = (id: string) =>
    prisma.brand.findUniqueOrThrow({
      where: { id },
      include: { reviewLogs: { orderBy: { createdAt: "asc" } }, verification: true },
    });

  before(async () => {
    process.env.DATABASE_URL = url;
    ({ prisma } = await import("@/lib/prisma"));
    update = await import("@/lib/approvedUpdate");
    const user = await prisma.user.create({
      data: { email: `${randomUUID()}@example.com`, passwordHash: "x", role: "BRAND" },
    });
    userId = user.id;
  });

  after(async () => {
    await prisma.brandReviewLog.deleteMany({ where: { brandId: { in: brandIds } } });
    await prisma.brand.deleteMany({ where: { id: { in: brandIds } } });
    await prisma.user.delete({ where: { id: userId } });
    await prisma.$disconnect();
  });

  test("a change keeps the approval, sets the flag and logs names only", async () => {
    const brandId = await createBrand("APPROVED");
    const actor = { brandId, userId };
    const phone = "+234 811 111 1111";
    assert.equal(await update.saveApprovedDetails(actor, { ...values, phone }), "saved");
    const stored = await update.storeDocument(actor, "CAC_CERTIFICATE", file("%PDF new"));
    assert.equal(stored?.unchanged, false);

    const brand = await read(brandId);
    assert.equal(brand.status, "APPROVED");
    assert.ok(brand.changedSinceApprovalAt);
    assert.equal(brand.reviewVersion, 2);
    assert.equal(brand.verification?.phone, phone);
    assert.deepEqual(
      brand.reviewLogs.map((log) => [log.decision, log.note, log.reviewerId]),
      [
        ["UPDATED", "Updated: phone", userId],
        ["UPDATED", "Updated: CAC certificate", userId],
      ],
    );
  });

  test("the same details and the same file do nothing", async () => {
    const brandId = await createBrand("APPROVED");
    const actor = { brandId, userId };
    assert.equal(await update.saveApprovedDetails(actor, values), "unchanged");
    const stored = await update.storeDocument(actor, "CAC_CERTIFICATE", file("%PDF old"));
    assert.equal(stored?.unchanged, true);
    assert.ok(stored && !("data" in stored.document));

    const brand = await read(brandId);
    assert.equal(brand.changedSinceApprovalAt, null);
    assert.equal(brand.reviewVersion, 0);
    assert.equal(brand.reviewLogs.length, 0);
  });

  test("both documents have to be there", async () => {
    const brandId = await createBrand("APPROVED");
    await prisma.verificationDocument.deleteMany({ where: { brandId, kind: "CAC_CERTIFICATE" } });
    const changed = { ...values, phone: "0800" };
    assert.equal(
      await update.saveApprovedDetails({ brandId, userId }, changed),
      "missing-documents",
    );
    assert.equal((await read(brandId)).reviewVersion, 0);
  });

  test("other statuses are never flagged or logged", async () => {
    for (const status of ["NOT_SUBMITTED", "PENDING", "REJECTED"] as const) {
      const brandId = await createBrand(status);
      const actor = { brandId, userId };
      assert.equal(
        await update.saveApprovedDetails(actor, { ...values, phone: "0800" }),
        "not-approved",
      );
      const stored = await update.storeDocument(actor, "CAC_CERTIFICATE", file("%PDF new"));
      assert.equal(stored === null, status === "PENDING");

      const brand = await read(brandId);
      assert.equal(brand.status, status);
      assert.equal(brand.changedSinceApprovalAt, null);
      assert.equal(brand.reviewVersion, status === "PENDING" ? 0 : 1);
      assert.equal(brand.verification?.phone, values.phone);
      assert.equal(brand.reviewLogs.length, 0);
    }
  });
});
