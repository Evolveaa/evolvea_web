import assert from "node:assert/strict";
import { test } from "node:test";
import { AVATAR_KEYS, avatarKey, birthYearOptions, childAvatarVariant } from "../lib/parent/avatar";
import { CODE_LEN, cleanCode, codeComplete } from "../lib/parent/code";

test("avatar keys fit the 8 character column and round-trip", () => {
  assert.equal(AVATAR_KEYS.length, 6);
  for (const k of AVATAR_KEYS) assert.ok(k.length <= 8);
  for (let v = 0; v < 6; v++) assert.equal(childAvatarVariant(avatarKey(v), "x"), v);
  assert.equal(avatarKey(6), "a1");
});

test("an old emoji avatar falls back to the stable variant of the id", () => {
  const a = childAvatarVariant("🦊", "child-1");
  assert.equal(a, childAvatarVariant("🦊", "child-1"));
  assert.equal(childAvatarVariant("a9", "child-1"), a);
  assert.equal(childAvatarVariant(null, "child-1"), a);
});

test("birth years: ages 3-15, newest first, stored year kept", () => {
  const y = birthYearOptions(2026);
  assert.equal(y[0], 2023);
  assert.equal(y[y.length - 1], 2011);
  assert.deepEqual(birthYearOptions(2026, 2008).slice(-1), [2008]);
});

test("code: cleaning", () => {
  assert.equal(cleanCode(" ab-cd 23x5 "), "ABCD23X5");
  // a paste with extra characters never grows past the 8 boxes
  assert.equal(cleanCode("abcd-2345-xyz"), "ABCD2345");
  assert.equal(cleanCode("--"), "");
  assert.equal(codeComplete("ABCD234"), false);
  assert.equal(codeComplete(cleanCode("abcd 2345")), true);
  assert.equal(CODE_LEN, 8);
});
