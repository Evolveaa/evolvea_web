import assert from "node:assert/strict";
import { test } from "node:test";
import { externalTarget, isBareRoot } from "../bridge";

const base = "https://www.evolvea.sk/app";

test("app routes stay inside the app", () => {
  for (const p of ["/app", "/app/plan", "/login", "/forgot-password", "/reset-password", "/auth/callback", "/therapist"]) {
    assert.equal(externalTarget(p, base), null, p);
  }
});

test("marketing paths and other hosts open externally", () => {
  assert.equal(externalTarget("/register", base), "https://www.evolvea.sk/register");
  assert.equal(externalTarget("/#zoznam", base), "https://www.evolvea.sk/#zoznam");
  assert.equal(externalTarget("/", base), "https://www.evolvea.sk/");
  assert.equal(externalTarget("/sukromie", base), "https://www.evolvea.sk/sukromie");
  assert.equal(externalTarget("https://example.com/x", base), "https://example.com/x");
  assert.equal(externalTarget("mailto:info@evolvea.sk", base), "mailto:info@evolvea.sk");
});

test("non-navigational schemes are ignored", () => {
  assert.equal(externalTarget("javascript:void(0)", base), null);
  assert.equal(externalTarget("#top", base), null);
});

test("the bare site root is the app home, a homepage anchor is not", () => {
  assert.equal(isBareRoot("/", base), true);
  assert.equal(isBareRoot("https://www.evolvea.sk/", base), true);
  assert.equal(isBareRoot("/#zoznam", base), false);
  assert.equal(isBareRoot("/register", base), false);
  assert.equal(isBareRoot("https://example.com/", base), false);
});
