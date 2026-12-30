import assert from "node:assert/strict";
import { before, describe, test } from "node:test";

import { isWithdrawn } from "@/lib/brandWithdrawal";
import type { VerifyOutcome } from "@/lib/verify";

// Nothing here uses the database, but loading the module needs a value.
process.env.DATABASE_URL ??= "postgres://127.0.0.1:1/none";

let verify: typeof import("@/lib/verify");
before(async () => {
  verify = await import("@/lib/verify");
});

const genuine: VerifyOutcome = {
  result: "GENUINE",
  message: "This code is genuine.",
  code: {
    value: "ABCD123456",
    status: "CLAIMED",
    productName: "Water",
    brandName: "Brand",
    expectedRegion: "Lagos",
    category: "OTHER",
    expiryDate: null,
    regulatoryNumber: null,
    manufacturerName: null,
    expired: false,
  },
  flags: [],
};

describe("warning about a withdrawn brand", () => {
  test("a brand in good standing keeps its result", () => {
    assert.deepEqual(verify.withBrandWarning(genuine, false), genuine);
  });

  test("a withdrawn brand is suspicious, with the message and the flag", () => {
    const flag = { type: "REGION_MISMATCH", severity: "LOW", details: "x" };
    const result = verify.withBrandWarning({ ...genuine, flags: [flag] }, true);
    assert.equal(result.result, "SUSPICIOUS");
    assert.equal(
      result.message,
      "This brand's registration was withdrawn by the regulator. Treat this pack with caution and consider reporting it.",
    );
    assert.equal(result.flags[0].type, "BRAND_REJECTED");
    assert.equal(result.flags[0].severity, "HIGH");
    assert.deepEqual(result.flags[1], flag);
    assert.deepEqual(Object.keys(result).sort(), ["code", "flags", "message", "result"]);
    assert.deepEqual(result.code, genuine.code);
  });

  test("an unknown code stays not found", () => {
    const missing: VerifyOutcome = {
      result: "NOT_FOUND", message: "Unknown code.", code: null, flags: [],
    };
    assert.deepEqual(verify.withBrandWarning(missing, true), missing);
  });

  test("the warning lasts from the rejection to the next approval", () => {
    assert.equal(isWithdrawn("REJECTED", null), true);
    assert.equal(isWithdrawn("PENDING", "REJECTED"), true);
    assert.equal(isWithdrawn("NEEDS_INFO", "REJECTED"), true);
    assert.equal(isWithdrawn("APPROVED", "REJECTED"), false);
    assert.equal(isWithdrawn("PENDING", "APPROVED"), false);
    assert.equal(isWithdrawn("PENDING", null), false);
    assert.equal(isWithdrawn("NOT_SUBMITTED", null), false);
  });
});
