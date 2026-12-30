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

  test("a rejected brand gets the warning until it is approved again", async () => {
    const code = await newCode();
    const NOTE = "Private reason 4711";
    const scan = () => processVerification({ code, deviceId: "a" });
    const user = await prisma.user.create({
      data: { email: `${randomUUID()}@example.com`, passwordHash: "x", role: "REGULATOR" },
    });
    const decide = async (decision: "APPROVED" | "REJECTED") => {
      await prisma.brand.update({ where: { id: brandId }, data: { status: decision } });
      await prisma.brandReviewLog.create({
        data: { brandId, reviewerId: user.id, decision, note: NOTE },
      });
    };

    try {
      await decide("APPROVED");
      assert.equal((await scan()).result, "GENUINE");

      await decide("REJECTED");
      const warned = await scan();
      assert.equal(warned.result, "SUSPICIOUS");
      assert.match(warned.message, /withdrawn by the regulator/);
      assert.deepEqual(warned.flags.map((flag) => [flag.type, flag.severity]), [
        ["BRAND_REJECTED", "HIGH"],
      ]);
      const text = JSON.stringify(warned);
      assert.ok(!text.includes(NOTE) && !text.includes(user.id) && !text.includes(user.email));

      // Sending the verification in again does not lift the warning.
      await prisma.brand.update({ where: { id: brandId }, data: { status: "PENDING" } });
      assert.equal((await scan()).result, "SUSPICIOUS");

      await decide("APPROVED");
      const restored = await scan();
      assert.equal(restored.result, "GENUINE");
      assert.deepEqual(restored.flags, []);

      const row = await prisma.code.findUniqueOrThrow({
        where: { value: code },
        include: { flags: true, scanEvents: true },
      });
      assert.equal(row.flags.length, 0);
      assert.deepEqual(row.scanEvents.map((event) => event.result), Array(4).fill("GENUINE"));
    } finally {
      await prisma.brandReviewLog.deleteMany({ where: { brandId } });
      await prisma.user.delete({ where: { id: user.id } });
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
