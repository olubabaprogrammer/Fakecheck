import assert from "node:assert/strict";
import { test } from "node:test";

import { evaluateScan, type DetectionScan } from "@/lib/detection";

const START = Date.UTC(2026, 0, 1);
const HOUR = 60 * 60 * 1000;

function scan(deviceId: string, region: string | null = null, at = 0): DetectionScan {
  return { deviceId, region, scannedAt: new Date(START + at) };
}

function evaluate(
  status: "UNUSED" | "CLAIMED" | "BURNED",
  current: DetectionScan,
  previousScans: DetectionScan[] = [],
) {
  return evaluateScan({
    code: { id: "c", value: "ABC", status },
    batch: { id: "b", expectedRegion: "Lagos", category: "DRINK" },
    scan: current,
    previousScans,
    notFoundScans: [],
    enteredCode: "ABC",
  });
}

const types = (outcome: { flags: { type: string }[] }) =>
  outcome.flags.map((flag) => flag.type);

test("first scan is genuine", () => {
  const outcome = evaluate("UNUSED", scan("a", "Lagos"));
  assert.equal(outcome.result, "GENUINE");
  assert.deepEqual(outcome.flags, []);
});

test("the same device stays genuine", () => {
  assert.equal(evaluate("CLAIMED", scan("a", null, 1), [scan("a")]).result, "GENUINE");
});

test("a second device is suspicious but does not burn the code", () => {
  const outcome = evaluate("CLAIMED", scan("b", null, 1), [scan("a")]);
  assert.equal(outcome.result, "SUSPICIOUS");
  assert.equal(outcome.burnCode, false);
  assert.deepEqual(types(outcome), ["MULTI_DEVICE"]);
});

test("a third device burns the code", () => {
  const outcome = evaluate("CLAIMED", scan("c", null, 2), [scan("a"), scan("b", null, 1)]);
  assert.equal(outcome.burnCode, true);
  assert.deepEqual(types(outcome), ["MULTI_DEVICE", "BURNED"]);
});

test("a burned code is suspicious, even for its first device", () => {
  assert.equal(evaluate("BURNED", scan("a", null, 1), [scan("a")]).result, "SUSPICIOUS");
});

test("two regions within an hour are suspicious, later they are not", () => {
  const near = evaluate("CLAIMED", scan("a", "Kano", HOUR), [scan("a", "Lagos")]);
  assert.equal(near.result, "SUSPICIOUS");
  assert.ok(types(near).includes("MULTI_REGION"));

  const far = evaluate("CLAIMED", scan("a", "Kano", HOUR + 1), [scan("a", "Lagos")]);
  assert.equal(far.result, "GENUINE");
});

test("the wrong region only adds a low flag", () => {
  const outcome = evaluate("UNUSED", scan("a", "Kano"));
  assert.equal(outcome.result, "GENUINE");
  assert.deepEqual(types(outcome), ["REGION_MISMATCH"]);
});

test("the fifth try of an unknown code is a spike", () => {
  const unknown = (previous: number) =>
    evaluateScan({
      code: null,
      batch: null,
      scan: scan("a", null, 10),
      previousScans: [],
      notFoundScans: Array.from({ length: previous }, (_, i) => ({
        enteredCode: "NOPE",
        region: null,
        scannedAt: new Date(START + i),
      })),
      enteredCode: "NOPE",
    });
  assert.equal(unknown(3).result, "NOT_FOUND");
  assert.deepEqual(types(unknown(3)), []);
  assert.deepEqual(types(unknown(4)), ["NOT_FOUND_SPIKE"]);
});
