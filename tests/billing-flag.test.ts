import { test } from "node:test";
import assert from "node:assert/strict";
import { billingEnabledFrom, canPractiseWith, hasAccess, type SubscriptionRow } from "../lib/billing";

const now = new Date("2026-12-04T12:00:00Z");
const sub = (status: string, trialEnds: string) =>
  ({ status, trial_ends_at: trialEnds }) as unknown as SubscriptionRow;

test("billing paused: every family may practise, whatever the subscription", () => {
  assert.equal(canPractiseWith(false, null, now), true, "no subscription row");
  assert.equal(canPractiseWith(false, undefined, now), true);
  assert.equal(canPractiseWith(false, sub("trial", "2026-12-01T00:00:00Z"), now), true, "expired trial");
  assert.equal(canPractiseWith(false, sub("canceled", "2026-12-10T00:00:00Z"), now), true, "canceled");
  assert.equal(canPractiseWith(false, sub("active", "2026-01-01T00:00:00Z"), now), true);
});

test("billing on: the old trial/active rules apply again", () => {
  assert.equal(canPractiseWith(true, null, now), false);
  assert.equal(canPractiseWith(true, sub("trial", "2026-12-01T00:00:00Z"), now), false);
  assert.equal(canPractiseWith(true, sub("canceled", "2026-12-10T00:00:00Z"), now), false);
  assert.equal(canPractiseWith(true, sub("trial", "2026-12-10T00:00:00Z"), now), true);
  assert.equal(canPractiseWith(true, sub("active", "2026-01-01T00:00:00Z"), now), true);
});

test("billing on: canPractiseWith(true) equals hasAccess for every state; off is always true", () => {
  const fixtures: (SubscriptionRow | null)[] = [
    null,
    sub("trial", "2026-12-10T00:00:00Z"),
    sub("trial", "2026-12-01T00:00:00Z"),
    sub("active", "2026-01-01T00:00:00Z"),
    sub("canceled", "2026-12-10T00:00:00Z"),
  ];
  for (const s of fixtures) {
    assert.equal(canPractiseWith(true, s, now), hasAccess(s, now));
    assert.equal(canPractiseWith(false, s, now), true);
  }
});

test("flag parsing is strict: only the exact value 'on' enables billing", () => {
  assert.equal(billingEnabledFrom(undefined), false);
  for (const v of ["", "true", "ON", "On", "1", "yes", " on", "off"]) assert.equal(billingEnabledFrom(v), false, v);
  assert.equal(billingEnabledFrom("on"), true);
});
