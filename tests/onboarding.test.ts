import { test } from "node:test";
import assert from "node:assert/strict";
import { ONBOARDING_AGES, birthYearForAge, normalizeChildName } from "../lib/onboarding/child";

test("normalizeChildName trims, collapses spaces, caps at 60 and falls back", () => {
  assert.equal(normalizeChildName("  Miško  ", "Dieťa"), "Miško");
  assert.equal(normalizeChildName("Anna   Mária", "Dieťa"), "Anna Mária");
  assert.equal(normalizeChildName("", "Dieťa"), "Dieťa");
  assert.equal(normalizeChildName("   ", "Child"), "Child");
  assert.equal(normalizeChildName("x".repeat(80), "Dieťa").length, 60);
  assert.equal(normalizeChildName("", ""), "Child");
});

test("birthYearForAge maps 6–12 to a birth year and rejects the rest", () => {
  const now = new Date("2026-12-05T10:00:00Z");
  assert.equal(birthYearForAge(7, now), 2019);
  assert.equal(birthYearForAge(12, now), 2014);
  assert.equal(birthYearForAge(6, now), 2020);
  for (const bad of [null, undefined, 5, 13, 7.5, Number.NaN]) assert.equal(birthYearForAge(bad as number, now), null);
  assert.deepEqual([...ONBOARDING_AGES], [6, 7, 8, 9, 10, 11, 12]);
  // every offered age yields a year the DB function accepts (2005–2030)
  for (const a of ONBOARDING_AGES) {
    const y = birthYearForAge(a, now)!;
    assert.ok(y >= 2005 && y <= 2030);
  }
});
