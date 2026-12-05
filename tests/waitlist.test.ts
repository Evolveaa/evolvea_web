import { test } from "node:test";
import assert from "node:assert/strict";
import {
  allow,
  buildJoinInput,
  CONSENT_VERSION,
  isDry,
  joinCore,
  mapRpcError,
  sanitizeAge,
  sanitizeInterests,
  sanitizeRef,
  sanitizeSource,
  suggestEmail,
  THROTTLE_LIMIT,
  isValidEmail,
  type JoinDeps,
  type RpcFn,
} from "../lib/waitlist/core";
import { INITIAL_WAITLIST, settleJoin, startJoin } from "../lib/waitlist/state";

type Call = { fn: string; args: Record<string, unknown> };

/** A mocked Supabase client: records every rpc() and answers what the test says. */
function mock(answer: Awaited<ReturnType<RpcFn>> | (() => never)) {
  const calls: Call[] = [];
  const rpc: RpcFn = async (fn, args) => {
    calls.push({ fn, args });
    if (typeof answer === "function") answer();
    return answer as Awaited<ReturnType<RpcFn>>;
  };
  return { calls, rpc };
}

const deps = (rpc: RpcFn, over: Partial<JoinDeps> = {}): JoinDeps => ({
  rpc,
  locale: "sk",
  ip: "1.2.3.4",
  store: new Map(),
  now: 1_000_000,
  ...over,
});

test("a valid sign-up calls join_waitlist once with sanitised arguments", async () => {
  const m = mock({ data: { status: "joined", code: "k7m2qx9p" }, error: null });
  const res = await joinCore(
    {
      email: "  Jana@Gmail.COM ",
      age: 8,
      interests: ["logic", "feelings", "logic", "hackme", "slp"],
      ref: " AbCd2345 ",
      source: { utm_source: "newsletter", referrer: "https://example.com/post?x=1#y", placement: "hero", evil: "x", consent: "forged" },
    },
    deps(m.rpc, { locale: "de" }),
  );
  assert.deepEqual(res, { status: "joined", code: "k7m2qx9p" });
  assert.equal(m.calls.length, 1);
  assert.equal(m.calls[0].fn, "join_waitlist");
  assert.deepEqual(m.calls[0].args, {
    p_email: "jana@gmail.com",
    p_child_age: 8,
    p_interests: ["logic", "feelings", "slp"],
    p_locale: "de",
    p_ref: "abcd2345",
    p_source: { utm_source: "newsletter", referrer: "https://example.com/post", placement: "hero", consent: CONSENT_VERSION },
  });
});

test("'Preskočiť' sends the e-mail only", async () => {
  const m = mock({ data: { status: "joined", code: "abcd2345" }, error: null });
  await joinCore({ email: "a@b.sk", age: null, interests: [] }, deps(m.rpc));
  assert.equal(m.calls[0].args.p_child_age, null);
  assert.deepEqual(m.calls[0].args.p_interests, []);
  assert.equal(m.calls[0].args.p_ref, null);
  assert.deepEqual(m.calls[0].args.p_source, { consent: CONSENT_VERSION });
});

test("EVOLVEA_WAITLIST_DRY is ignored in production", () => {
  assert.equal(isDry({ EVOLVEA_WAITLIST_DRY: "1" }), true);
  assert.equal(isDry({ EVOLVEA_WAITLIST_DRY: "1", VERCEL_ENV: "preview" }), true);
  assert.equal(isDry({ EVOLVEA_WAITLIST_DRY: "1", VERCEL_ENV: "production" }), false);
  assert.equal(isDry({}), false);
});

test("an existing address looks like a new sign-up (no enumeration)", async () => {
  const m = mock({ data: { status: "already", code: "old12345" }, error: null });
  assert.deepEqual(await joinCore({ email: "a@b.sk" }, deps(m.rpc)), { status: "joined", code: "old12345" });
});

test("invalid e-mails never reach the database", async () => {
  const m = mock({ data: null, error: null });
  for (const email of ["", "   ", "nope", "a@b", "a b@c.sk", "x@y.", "@y.sk", 42, null, undefined, "a@b.sk".padStart(260, "x")]) {
    assert.deepEqual(await joinCore({ email }, deps(m.rpc)), { error: "invalid" }, String(email));
  }
  assert.deepEqual(await joinCore(null, deps(m.rpc)), { error: "invalid" });
  assert.equal(m.calls.length, 0);
});

test("honeypot: a bot gets a fake success and nothing is stored", async () => {
  const m = mock({ data: null, error: null });
  const res = await joinCore({ email: "bot@spam.com", hp: "http://spam" }, deps(m.rpc));
  assert.ok("status" in res && res.status === "joined" && res.code.length === 8);
  assert.equal(m.calls.length, 0);
});

test("database errors map to invalid / rate / unknown", async () => {
  assert.equal(mapRpcError({ code: "22023", message: "invalid_email" }), "invalid");
  assert.equal(mapRpcError({ code: "54000", message: "rate_limited" }), "rate");
  assert.equal(mapRpcError({ message: "rate_limited" }), "rate");
  assert.equal(mapRpcError({ code: "XX000", message: "boom" }), "unknown");
  assert.equal(mapRpcError(null), "unknown");

  for (const [error, want] of [
    [{ code: "22023", message: "invalid_email" }, "invalid"],
    [{ code: "54000", message: "rate_limited" }, "rate"],
    [{ code: "500", message: "boom" }, "unknown"],
  ] as const) {
    const m = mock({ data: null, error });
    assert.deepEqual(await joinCore({ email: "a@b.sk" }, deps(m.rpc)), { error: want });
  }
});

test("an unexpected answer or a thrown error is 'unknown'", async () => {
  assert.deepEqual(await joinCore({ email: "a@b.sk" }, deps(mock({ data: { status: "huh" }, error: null }).rpc)), { error: "unknown" });
  assert.deepEqual(await joinCore({ email: "a@b.sk" }, deps(mock({ data: null, error: null }).rpc)), { error: "unknown" });
  const throwing: RpcFn = () => {
    throw new Error("network");
  };
  assert.deepEqual(await joinCore({ email: "a@b.sk" }, deps(throwing)), { error: "unknown" });
});

test("dry mode answers without calling the database", async () => {
  const m = mock({ data: null, error: null });
  assert.deepEqual(await joinCore({ email: "a@b.sk" }, deps(m.rpc, { dry: true })), { status: "joined", code: "demo1234" });
  assert.equal(m.calls.length, 0);
  // …but still validates
  assert.deepEqual(await joinCore({ email: "nope" }, deps(m.rpc, { dry: true })), { error: "invalid" });
});

test("per-IP throttle: the call after THROTTLE_LIMIT within a minute is 'rate', other IPs and later windows are fine", async () => {
  const m = mock({ data: { status: "joined", code: "abcd2345" }, error: null });
  const store = new Map<string, number[]>();
  for (let i = 0; i < THROTTLE_LIMIT; i++) assert.ok("status" in (await joinCore({ email: `u${i}@b.sk` }, deps(m.rpc, { store, now: 1000 + i }))));
  assert.deepEqual(await joinCore({ email: "u7@b.sk" }, deps(m.rpc, { store, now: 2000 })), { error: "rate" });
  assert.ok("status" in (await joinCore({ email: "u8@b.sk" }, deps(m.rpc, { store, now: 2000, ip: "9.9.9.9" }))));
  assert.ok("status" in (await joinCore({ email: "u9@b.sk" }, deps(m.rpc, { store, now: 1000 + 61_000 }))));
  assert.equal(m.calls.length, THROTTLE_LIMIT + 2);
});

test("allow() is a sliding window", () => {
  const s = new Map<string, number[]>();
  assert.ok(allow(s, "k", 0, 2, 100));
  assert.ok(allow(s, "k", 50, 2, 100));
  assert.ok(!allow(s, "k", 60, 2, 100));
  assert.ok(allow(s, "k", 120, 2, 100)); // the first call has left the window
});

test("sanitisers", () => {
  assert.equal(sanitizeAge(8), 8);
  assert.equal(sanitizeAge("9"), 9);
  assert.equal(sanitizeAge(2), null);
  assert.equal(sanitizeAge(16), null);
  assert.equal(sanitizeAge(7.5), null);
  assert.equal(sanitizeAge("x"), null);
  assert.deepEqual(sanitizeInterests("logic"), []);
  assert.deepEqual(sanitizeInterests(["stories", "stories", "x", 3]), ["stories"]);
  assert.equal(sanitizeRef("ABCD2345"), "abcd2345");
  assert.equal(sanitizeRef("a'; drop"), null);
  assert.equal(sanitizeRef("ab"), null);
  assert.deepEqual(sanitizeSource({ referrer: "javascript:alert(1)", utm_medium: "x".repeat(300), placement: "evil" }), { utm_medium: "x".repeat(100) });
  assert.deepEqual(sanitizeSource("nope"), {});
});

test("e-mail typo hints", () => {
  assert.equal(suggestEmail("jana@gmial.com"), "jana@gmail.com");
  assert.equal(suggestEmail("jana@gmail.co"), "jana@gmail.com");
  assert.equal(suggestEmail("jana@azet.com"), "jana@azet.sk");
  assert.equal(suggestEmail("jana@gmail.com"), null);
  assert.equal(suggestEmail("jana@firma.sk"), null);
  assert.equal(isValidEmail("a@b.sk"), true);
  assert.equal(isValidEmail("a@b"), false);
});

test("the form sends only the e-mail: no age, no interests, and the database gets null / []", async () => {
  const input = buildJoinInput({ email: "a@b.sk", hp: "", ref: "k7m2qx9p", source: { utm_source: "x" }, placement: "closing" });
  assert.ok(!("age" in input) && !("interests" in input));
  assert.deepEqual(input.source, { utm_source: "x", placement: "closing" });
  const m = mock({ data: { status: "joined", code: "abc23456" }, error: null });
  const res = await joinCore(input, deps(m.rpc));
  assert.deepEqual(res, { status: "joined", code: "abc23456" });
  assert.equal(m.calls[0].args.p_child_age, null);
  assert.deepEqual(m.calls[0].args.p_interests, []);
  assert.equal(m.calls[0].args.p_ref, "k7m2qx9p");
});

test("the consent version was bumped when the consent text lost the occasional question", () => {
  assert.notEqual(CONSENT_VERSION, "2026-12-05");
  assert.match(CONSENT_VERSION, /^\d{4}-\d\d-\d\d(\.\d+)?$/);
});

test("a database refusal (22023) stays on the card that was used, with its address and a fresh error", async () => {
  const m = mock({ data: null, error: { code: "22023", message: "invalid_email" } });
  const sent = startJoin(INITIAL_WAITLIST, "ok@looking.sk", "closing");
  assert.equal(sent.busy, true);
  const res = await joinCore({ email: sent.email }, deps(m.rpc));
  const after = settleJoin(sent, res);
  assert.deepEqual(
    { phase: after.phase, active: after.active, email: after.email, busy: after.busy, saveError: after.saveError },
    { phase: "form", active: "closing", email: "ok@looking.sk", busy: false, saveError: "invalid" },
  );
  // the same refusal again is a new event (the card announces it and focuses the field again)
  const again = settleJoin(startJoin(after, "ok@looking.sk", "closing"), res);
  assert.equal(again.errorSeq, after.errorSeq + 1);
  assert.equal(again.saveError, "invalid");
  // a later success clears it and both cards switch to the ticket
  const ok = settleJoin(startJoin(again, "ok@looking.sk", "hero"), { status: "joined", code: "k7m2qx9p" });
  assert.deepEqual([ok.phase, ok.saveError, ok.code, ok.joinedKey], ["ok", null, "k7m2qx9p", 1]);
});
