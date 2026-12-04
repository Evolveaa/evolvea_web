import { test } from "node:test";
import assert from "node:assert/strict";
import { draftActions, getConversationDraft } from "../draft";
import { MAX_SESSION_MS, MIN_SESSION_MS, estimateSessionMs, sessionDurationMs } from "../duration";
import { insertSessionOnce } from "../save";
import { isUuid } from "../uuid";

const NOW = Date.parse("2026-12-04T10:00:00Z");
const DAY = 24 * 3600 * 1000;

test("a 2-day-old draft without active time does not save 240 min", () => {
  const ms = sessionDurationMs({
    startedAt: new Date(NOW - 2 * DAY).toISOString(),
    now: NOW,
    questionCount: 8,
  });
  assert.equal(ms, estimateSessionMs(8));
  assert.ok(ms < MAX_SESSION_MS && ms >= MIN_SESSION_MS);
});

test("active time is clamped to 1..90 minutes", () => {
  const args = { startedAt: new Date(NOW - 2 * DAY).toISOString(), now: NOW, questionCount: 8 };
  assert.equal(sessionDurationMs({ ...args, activeMs: 12 * 60_000 }), 12 * 60_000);
  assert.equal(sessionDurationMs({ ...args, activeMs: 5_000 }), MIN_SESSION_MS);
  assert.equal(sessionDurationMs({ ...args, activeMs: 5 * DAY }), MAX_SESSION_MS);
  assert.equal(sessionDurationMs({ ...args, activeMs: Number.NaN }), estimateSessionMs(8));
});

test("a recent start without active time uses the wall clock", () => {
  assert.equal(
    sessionDurationMs({ startedAt: new Date(NOW - 7 * 60_000).toISOString(), now: NOW, questionCount: 8 }),
    7 * 60_000,
  );
  assert.equal(sessionDurationMs({ startedAt: "garbage", now: NOW, questionCount: 8 }), estimateSessionMs(8));
});

test("saving twice with the same sessionId stores one row", async () => {
  const rows = new Map<string, unknown>();
  const insert = (id: string) => async () => {
    if (rows.has(id)) return { error: { code: "23505" } };
    rows.set(id, {});
    return { error: null };
  };
  const id = crypto.randomUUID();
  assert.equal(await insertSessionOnce(insert(id)), true);
  assert.equal(await insertSessionOnce(insert(id)), true);
  assert.equal(rows.size, 1);
  assert.equal(await insertSessionOnce(async () => ({ error: { code: "42501" } })), false);
});

test("draft: start makes a sessionId; stepping adds at most the capped gap", () => {
  const a = draftActions("t-child");
  const d = a.start("cv-01", 3, new Date(NOW - 2 * DAY).toISOString());
  assert.ok(isUuid(d.sessionId));
  assert.equal(d.activeMs, 0);
  assert.notEqual(a.start("cv-01", 3).sessionId, d.sessionId); // a restart is a new attempt
  a.setStep(1);
  a.resume();
  const after = getConversationDraft("t-child")!;
  assert.ok((after.activeMs ?? Infinity) <= 10 * 60_000);
  a.discard();
});
