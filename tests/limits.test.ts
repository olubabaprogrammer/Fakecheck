import assert from "node:assert/strict";
import { test } from "node:test";

import {
  clearLoginLimit,
  limitConfig,
  limitLogin,
  limitSignup,
  limitVerify,
} from "@/lib/limits";

const NOW = 1_800_000_000_000;

/** How many of `tries` attempts got through. */
function allowed(tries: number, attempt: (index: number) => { allowed: boolean }) {
  return Array.from({ length: tries }, (_, i) => attempt(i)).filter(
    (result) => result.allowed,
  ).length;
}

test("verify: a new device on every request still hits the address limit", () => {
  const passed = allowed(200, (i) => limitVerify("v1", `device-${i}`, NOW));
  assert.equal(passed, limitConfig.verifyPerIp.maxRequests);
});

test("verify: one device is limited, another on the same address is not", () => {
  assert.equal(
    allowed(20, () => limitVerify("v2", "phone-a", NOW)),
    limitConfig.verifyPerDevice.maxRequests,
  );
  assert.equal(limitVerify("v2", "phone-b", NOW).allowed, true);
});

test("verify: attempts are allowed again after the window", () => {
  allowed(200, (i) => limitVerify("v3", `d-${i}`, NOW));
  const blocked = limitVerify("v3", "later", NOW);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds > 0);
  assert.equal(limitVerify("v3", "later", NOW + 60_000).allowed, true);
});

test("login: guesses on one account are limited", () => {
  assert.equal(
    allowed(50, () => limitLogin("l1", "a@test.test", NOW)),
    limitConfig.loginPerAccount.maxRequests,
  );
});

test("login: guesses spread over many accounts are limited", () => {
  assert.equal(
    allowed(100, (i) => limitLogin("l2", `user${i}@test.test`, NOW)),
    limitConfig.loginPerIp.maxRequests,
  );
});

test("login: a stranger cannot lock somebody else out", () => {
  allowed(50, () => limitLogin("l3-stranger", "owner@test.test", NOW));
  assert.equal(limitLogin("l3-owner", "owner@test.test", NOW).allowed, true);
});

test("login: a correct password clears earlier typos", () => {
  allowed(4, () => limitLogin("l4", "b@test.test", NOW));
  clearLoginLimit("l4", "b@test.test");
  assert.equal(allowed(5, () => limitLogin("l4", "b@test.test", NOW)), 5);
});

test("signup: changing or leaving out the cookie does not help", () => {
  const passed = allowed(100, (i) =>
    limitSignup("s1", i % 2 ? `device-${i}` : null, NOW),
  );
  assert.equal(passed, limitConfig.signupPerIp.maxRequests);
});
