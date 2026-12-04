import { test } from "node:test";
import assert from "node:assert/strict";
import type { Json } from "../lib/database.types";
import type { FamilyOverview } from "../lib/data/therapist";
import { buildConversationDetail } from "../lib/conversation/session";
import type { ConversationExercise, Tier } from "../lib/conversation/types";
import { conversationInfo, conversationOf, fitsAge, summarizeConversations, weeklyLoad } from "../lib/therapist/conversation";
import { FILTER_AGES, byConversationNumber, contentFacts } from "../lib/therapist/library";
import { isBehindPlan, needsAttention, splitFamilies, triageReasons } from "../lib/therapist/triage";
import { hasSessionDetail } from "../lib/therapist/session-detail";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const bundle = (n: number): ConversationExercise =>
  JSON.parse(readFileSync(join(__dirname, "..", "content", "exercises", "conversation", "sk", `cv-${String(n).padStart(2, "0")}.json`), "utf8"));

function family(over: Partial<FamilyOverview> = {}): FamilyOverview {
  return {
    child: { id: "c1", first_name: "Miško", created_at: "2026-01-01T00:00:00Z" } as FamilyOverview["child"],
    parentName: "Jana",
    subscription: null,
    lastSessionAt: null,
    lastExerciseTitle: null,
    sessionsWeek: 0,
    sessions30: 0,
    unread: 0,
    weeklyTarget: 0,
    engagement: "active",
    daysSinceLast: 1,
    ...over,
  };
}

/* ---------------------------------------------------------------- triage */

test("triage: a calm family needs no attention", () => {
  const f = family({ weeklyTarget: 4, sessionsWeek: 3 });
  assert.equal(needsAttention(f), false);
  assert.deepEqual(triageReasons(f), []);
});

test("triage: reasons are ordered silence, behind plan, slowed, unread", () => {
  const f = family({ engagement: "silent", daysSinceLast: 9, unread: 2, weeklyTarget: 6, sessionsWeek: 0 });
  assert.deepEqual(
    triageReasons(f).map((r) => r.kind),
    ["silent", "unread"],
    "behind-plan is implied by silence and is not listed twice",
  );
  const slow = family({ engagement: "slowed", weeklyTarget: 8, sessionsWeek: 2, unread: 1 });
  assert.deepEqual(
    triageReasons(slow).map((r) => r.kind),
    ["behind", "slowed", "unread"],
  );
});

test("triage: a brand-new family is never 'behind plan'", () => {
  const f = family({ engagement: "fresh", weeklyTarget: 6, sessionsWeek: 0, daysSinceLast: null });
  assert.equal(isBehindPlan(f), false);
  assert.equal(needsAttention(f), false);
});

test("triage: attention list sorts by days of silence, then unread; never-practised silent first", () => {
  const a = family({ child: { id: "a" } as FamilyOverview["child"], engagement: "silent", daysSinceLast: 9 });
  const b = family({ child: { id: "b" } as FamilyOverview["child"], engagement: "silent", daysSinceLast: null });
  const c = family({ child: { id: "c" } as FamilyOverview["child"], engagement: "slowed", daysSinceLast: 5, unread: 3 });
  const d = family({ child: { id: "d" } as FamilyOverview["child"], engagement: "active" });
  const { attention, calm } = splitFamilies([a, b, c, d]);
  assert.deepEqual(attention.map((f) => f.child.id), ["b", "a", "c"]);
  assert.deepEqual(calm.map((f) => f.child.id), ["d"]);
});

/* ---------------------------------------------------------------- conversation sessions */

const tiers = (ex: ConversationExercise, pattern: Tier[]): (Tier | null)[] => ex.questions.map((_, i) => pattern[i % pattern.length]);

function session(id: string, exerciseId: string, startedAt: string, ex: ConversationExercise, pattern: Tier[]) {
  const detail = buildConversationDetail(ex, tiers(ex, pattern), { 0: 1 });
  return { id, exercise_id: exerciseId, started_at: startedAt, detail: { conversation: detail } as unknown as Json };
}

test("conversationOf reads the snapshot and ignores legacy sessions", () => {
  const ex = bundle(1);
  const s = session("s1", "e1", "2026-12-02T10:00:00Z", ex, ["strong", "partial", "needs"]);
  const d = conversationOf(s);
  assert.ok(d);
  assert.equal(d.slug, "cv-01");
  assert.equal(conversationOf({ detail: { items: [] } as Json }), null);
  assert.equal(conversationOf({ detail: null }), null);
});

test("hasSessionDetail is true for conversation snapshots", () => {
  const ex = bundle(2);
  const s = session("s1", "e1", "2026-12-02T10:00:00Z", ex, ["strong"]);
  assert.equal(hasSessionDetail(s.detail), true);
  assert.equal(hasSessionDetail({ conversation: { v: 2 } } as Json), false);
  assert.equal(hasSessionDetail(null), false);
});

test("summarizeConversations folds totals, per-session bars and needs-support questions", () => {
  const e1 = bundle(1);
  const e6 = bundle(6);
  const sessions = [
    session("a", "ex1", "2026-12-01T10:00:00Z", e1, ["strong", "needs"]),
    session("b", "ex6", "2026-12-03T10:00:00Z", e6, ["partial"]),
    { id: "legacy", exercise_id: "x", started_at: "2026-12-02T10:00:00Z", detail: { items: [] } as Json },
  ];
  const r = summarizeConversations(sessions);
  assert.equal(r.sessions, 2);
  assert.equal(r.exercises, 2);
  assert.equal(r.questions, e1.questions.length + e6.questions.length);
  assert.equal(r.answered, r.counts.strong + r.counts.partial + r.counts.needs);
  assert.equal(r.counts.skipped, 0);
  assert.deepEqual(r.perSession.map((p) => p.id), ["b", "a"], "newest first");
  assert.equal(r.counts.needs, Math.floor(e1.questions.length / 2));
  assert.ok(r.needsSupport.every((q) => q.exerciseId === "ex1" && q.question.length > 0));
});

test("summarizeConversations caps the needs-support list", () => {
  const ex = bundle(1);
  const many = Array.from({ length: 5 }, (_, i) => session(`s${i}`, "ex1", `2026-12-0${i + 1}T10:00:00Z`, ex, ["needs"]));
  assert.equal(summarizeConversations(many).needsSupport.length, 8);
  assert.equal(summarizeConversations(many, 3).needsSupport.length, 3);
  assert.deepEqual(summarizeConversations([]).perSession, []);
});

/* ---------------------------------------------------------------- library facts */

test("contentFacts recognises conversation rows and counts other types", () => {
  const conv = { type: "conversation", slug: "cv-06", area: "stories", stimulusKind: "pictures", questionCount: 6, pictureCount: 5 } as Json;
  assert.deepEqual(contentFacts(conv, true), { kind: "conversation", area: "stories", slug: "cv-06", count: 6 });
  // a therapist-owned copy is never classified as a conversation
  assert.equal(contentFacts(conv, false).kind, "exercise");
  assert.equal(conversationInfo(conv)?.slug, "cv-06");
  const choice = { type: "choice", items: [{ prompt: "p", options: [{ label: "a", correct: true }, { label: "b" }] }] } as Json;
  assert.deepEqual(contentFacts(choice, true), { kind: "exercise", area: null, slug: null, count: 1 });
  assert.deepEqual(contentFacts({ type: "nope" } as Json, true), { kind: "exercise", area: null, slug: null, count: 0 });
  assert.deepEqual(contentFacts(null as unknown as Json, true), { kind: "exercise", area: null, slug: null, count: 0 });
});

test("conversation exercises sort by their number", () => {
  const rows = [{ slug: "cv-10", title: "b" }, { slug: "cv-02", title: "z" }, { slug: null, title: "a" }, { slug: "cv-01", title: "y" }];
  assert.deepEqual([...rows].sort(byConversationNumber).map((r) => r.slug), ["cv-01", "cv-02", "cv-10", null]);
});

test("age filter helpers", () => {
  assert.equal(fitsAge(7, 6, 8), true);
  assert.equal(fitsAge(9, 6, 8), false);
  const ages: readonly number[] = FILTER_AGES;
  assert.ok(ages.includes(7) && !ages.includes(13));
});

test("weeklyLoad sums sessions and minutes of a draft plan", () => {
  const minutes = new Map([
    ["a", 6],
    ["b", 13],
  ]);
  assert.deepEqual(
    weeklyLoad(
      [
        { exerciseId: "a", timesPerWeek: 3 },
        { exerciseId: "b", timesPerWeek: 2 },
        { exerciseId: "gone", timesPerWeek: 1 },
      ],
      minutes,
    ),
    { count: 6, minutes: 44 },
  );
});
