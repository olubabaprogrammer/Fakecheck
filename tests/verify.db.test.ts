import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, describe, test } from "node:test";

/**
 * Needs a throwaway PostgreSQL with the migrations applied, given as
 * TEST_DATABASE_URL. Only a database on this computer is accepted, so these
 * tests can never write to the real one.
 */
const url = process.env.TEST_DATABASE_URL;

if (url && !["localhost", "127.0.0.1"].includes(new URL(url).hostname)) {
  throw new Error("TEST_DATABASE_URL must point at localhost.");
}

describe("processVerification", { skip: url ? false : "TEST_DATABASE_URL is not set" }, () => {
  let prisma: typeof import("@/lib/prisma").prisma;
  let processVerification: typeof import("@/lib/verify").processVerification;
  let brandId = "";
  let batchId = "";

  before(async () => {
    process.env.DATABASE_URL = url;
    ({ prisma } = await import("@/lib/prisma"));
    ({ processVerification } = await import("@/lib/verify"));

    const brand = await prisma.brand.create({
      data: {
        name: "Race test",
        batches: {
          create: {
            productName: "Race water",
            quantity: 1,
            producedAt: new Date(),
            expectedRegion: "Lagos",
          },
        },
      },
      include: { batches: true },
    });
    brandId = brand.id;
    batchId = brand.batches[0].id;
  });

  after(async () => {
    if (brandId) await prisma.brand.delete({ where: { id: brandId } });
    await prisma?.$disconnect();
  });

  async function newCode() {
    const value = randomUUID().replace(/-/g, "").toUpperCase();
    await prisma.code.create({ data: { batchId, value } });
    return value;
  }

  test("only one of two simultaneous first scans is genuine", async () => {
    for (let round = 0; round < 20; round++) {
      const code = await newCode();
      const outcomes = await Promise.all(
        ["a", "b"].map((deviceId) => processVerification({ code, deviceId })),
      );
      assert.deepEqual(
        outcomes.map((outcome) => outcome.result).sort(),
        ["GENUINE", "SUSPICIOUS"],
        `round ${round}`,
      );
    }
  });

  test("three simultaneous devices burn the code, with one flag per type", async () => {
    for (let round = 0; round < 10; round++) {
      const code = await newCode();
      await Promise.all(
        ["a", "b", "c"].map((deviceId) => processVerification({ code, deviceId })),
      );
      const row = await prisma.code.findUniqueOrThrow({
        where: { value: code },
        include: { flags: true, scanEvents: true },
      });
      assert.equal(row.status, "BURNED", `round ${round}`);
      assert.equal(row.scanEvents.length, 3);
      assert.deepEqual(row.flags.map((flag) => flag.type).sort(), [
        "BURNED",
        "MULTI_DEVICE",
      ]);
    }
  });

  test("an unknown code is stored as not found", async () => {
    const code = randomUUID().replace(/-/g, "").toUpperCase();
    const outcome = await processVerification({ code, deviceId: "a" });
    assert.equal(outcome.result, "NOT_FOUND");
    assert.equal(outcome.code, null);
    assert.equal(await prisma.scanEvent.count({ where: { enteredCode: code } }), 1);
    await prisma.scanEvent.deleteMany({ where: { enteredCode: code } });
  });
});
