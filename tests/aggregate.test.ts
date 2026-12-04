import { test } from "node:test";
import assert from "node:assert/strict";
import {
  computeStreak,
  domainStats,
  trickyByExercise,
  groupSessionsByDay,
} from "../lib/data/parent";
import {
  conversationRef,
  doseEntries,
  goalStatus,
  greetingFor,
  historyPages,
  planGroups,
  repeatLabels,
  sessionMinutes,
  trialEndsToday,
  visibleGoals,
} from "../lib/parent/view";

/* minimal fixtures shaped like the real rows the aggregations consume */
type S = Parameters<typeof computeStreak>[0][number];
const day = (d: number, extra: Partial<S> = {}): S =>
  ({
    id: `s${d}`,
    child_id: "c",
    exercise_id: "e",
    plan_item_id: null,
    support_level: 3,
    started_at: new Date(2026, 6, d, 10, 0, 0).toISOString(),
    completed_at: null,
    duration_seconds: 60,
    score_correct: 5,
    score_total: 5,
    hints_used: 0,
    detail: null,
    parent_note: null,
    ...extra,
  }) as S;

test("computeStreak: consecutive days from 'today'", () => {
  const now = new Date(2026, 6, 7, 12, 0, 0);
  const sessions = [day(7), day(6), day(5), day(3)]; // gap at 4 breaks the streak
  assert.equal(computeStreak(sessions, now), 3);
});

test("computeStreak: no session today but yesterday still counts", () => {
  const now = new Date(2026, 6, 7, 12, 0, 0);
  assert.equal(computeStreak([day(6), day(5)], now), 2);
});

test("computeStreak: stale (>1 day ago) is zero", () => {
  const now = new Date(2026, 6, 7, 12, 0, 0);
  assert.equal(computeStreak([day(4), day(3)], now), 0);
});

test("domainStats: avg %, trend and delta", () => {
  const ex = new Map<string, { id: string; domain: string }>([
    ["e1", { id: "e1", domain: "phonemic_awareness" }],
  ]);
  const sessions = [
    day(1, { exercise_id: "e1", score_correct: 4, score_total: 10 }),
    day(2, { exercise_id: "e1", score_correct: 5, score_total: 10 }),
    day(3, { exercise_id: "e1", score_correct: 9, score_total: 10 }),
    day(4, { exercise_id: "e1", score_correct: 10, score_total: 10 }),
  ];
  const [stat] = domainStats(sessions, ex as never);
  assert.equal(stat.domain, "phonemic_awareness");
  assert.equal(stat.sessions, 4);
  assert.equal(stat.avgPct, Math.round((40 + 50 + 90 + 100) / 4)); // 70
  assert.deepEqual(stat.trend, [40, 50, 90, 100]); // oldest -> newest
  // recent half (90,100=95) minus earlier half (40,50=45) = +50
  assert.equal(stat.delta, 50);
});

test("domainStats: unscored sessions give null avg and no delta", () => {
  const ex = new Map([["e1", { id: "e1", domain: "guided" }]]);
  const sessions = [day(1, { exercise_id: "e1", score_total: 0, score_correct: null })];
  const [stat] = domainStats(sessions, ex as never);
  assert.equal(stat.avgPct, null);
  assert.equal(stat.delta, null);
  assert.deepEqual(stat.trend, []);
});

test("trickyByExercise: ranks exercises by miss count", () => {
  const mk = (id: string, items: unknown[]) =>
    day(1, { exercise_id: id, detail: { items } as never });
  const sessions = [
    mk("hard", [{ text: "syr", score: "practice" }, { text: "les", score: "great" }]),
    mk("hard", [{ text: "syr", score: "almost" }]),
    mk("easy", [{ text: "ok", score: "great" }]),
  ];
  const tricky = trickyByExercise(sessions);
  assert.ok(tricky.length >= 1);
  assert.equal(tricky[0].exerciseId, "hard");
  assert.ok(tricky[0].misses >= 2);
});

test("groupSessionsByDay: groups + flags today/yesterday", () => {
  const now = new Date(2026, 6, 7, 12, 0, 0);
  const groups = groupSessionsByDay([day(7), day(7), day(6)], now);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].sessions.length, 2);
  assert.equal(groups[0].isToday, true);
  assert.equal(groups[1].isYesterday, true);
});

/* ---------------- parent view helpers (lib/parent/view.ts) ---------------- */

const cvContent = (slug: string, area: string) => ({
  type: "conversation",
  slug,
  area,
  stimulusKind: "read",
  questionCount: 6,
  pictureCount: 0,
});

test("greetingFor: Europe/Bratislava hours, not the host's", () => {
  // 08:30 UTC in December = 09:30 in Bratislava (morning); 16:30 UTC = 17:30 (day); 17:30 UTC = 18:30 (evening)
  assert.equal(greetingFor(new Date("2026-12-04T08:30:00Z")), "morning");
  assert.equal(greetingFor(new Date("2026-12-04T16:30:00Z")), "day");
  assert.equal(greetingFor(new Date("2026-12-04T17:30:00Z")), "evening");
});

test("trialEndsToday: compares app-timezone days", () => {
  const now = new Date("2026-12-04T10:00:00Z");
  assert.equal(trialEndsToday({ trial_ends_at: "2026-12-04T22:30:00Z" }, now), true); // 23:30 local, same day
  assert.equal(trialEndsToday({ trial_ends_at: "2026-12-04T23:30:00Z" }, now), false); // 00:30 next day local
});

test("conversationRef: descriptor only for conversation rows", () => {
  assert.deepEqual(conversationRef({ content: cvContent("cv-06", "stories") } as never), { slug: "cv-06", area: "stories" });
  assert.equal(conversationRef({ content: { type: "choice", items: [] } } as never), null);
  assert.equal(conversationRef(null), null);
});

test("doseEntries: today's queue plus items done today, in plan order", () => {
  const e = (id: string, sort: number, doneToday = false) => ({ item: { id, sort_order: sort }, doneToday });
  const a = e("a", 2);
  const b = e("b", 0, true);
  const c = e("c", 1);
  const d = e("d", 3); // neither queued nor done today
  const out = doseEntries({ today: [c, a], all: [a, b, c, d] });
  assert.deepEqual(out.map((x) => x.item.id), ["b", "c", "a"]);
});

test("planGroups: legacy by domain (canonical order), conversations by area after them", () => {
  const entry = (domain: string, sort: number, content: unknown = {}, done = 0, target = 2) => ({
    item: { exercises: { domain, content }, sort_order: sort },
    doneThisWeek: done,
    target,
  });
  const groups = planGroups([
    entry("narrative", 3, cvContent("cv-01", "stories"), 1, 1),
    entry("vocabulary", 1, {}, 3, 2),
    entry("phonemic_awareness", 2),
    entry("phonemic_awareness", 0, {}, 1, 3),
  ] as never);
  assert.deepEqual(
    groups.map((g) => (g.key.kind === "domain" ? g.key.domain : `area:${g.key.area}`)),
    ["phonemic_awareness", "vocabulary", "area:stories"],
  );
  assert.equal(groups[0].entries[0].item.sort_order, 0);
  assert.equal(groups[0].done, 1);
  assert.equal(groups[0].target, 5);
  assert.equal(groups[1].done, 2); // capped at the target
});

test("goalStatus: words from the 14-day window, best of the last 7 days, never numbers", () => {
  const now = new Date("2026-12-04T12:00:00Z");
  const at = (daysAgo: number, correct: number | null, total: number | null, exercise_id = "e1") =>
    ({
      ...day(1),
      exercise_id,
      started_at: new Date(now.getTime() - daysAgo * 86_400_000).toISOString(),
      score_correct: correct,
      score_total: total,
    }) as S;
  const domainOf = (id: string) => (id === "e1" ? "phonemic_awareness" : "narrative") as never;
  const goal = { domain: "phonemic_awareness", target_pct: 80 } as never;

  assert.equal(goalStatus(goal, [], domainOf, now), "start");
  assert.equal(goalStatus(goal, [at(1, 5, 10)], domainOf, now), "onWay"); // 50 < 65
  assert.equal(goalStatus(goal, [at(1, 7, 10)], domainOf, now), "near"); // 70 >= 65
  assert.equal(goalStatus({ domain: "phonemic_awareness", target_pct: null } as never, [at(1, 9, 10)], domainOf, now), null);
  // other domains do not count
  assert.equal(goalStatus(goal, [at(1, 9, 10, "e2")], domainOf, now), "start");
  // unscored practice in the domain reads "on the way"
  assert.equal(goalStatus(goal, [at(1, null, null)], domainOf, now), "onWay");
  // a good result 16 days ago fell out of today's window but was inside it 3 days ago: the status does not move back
  assert.equal(goalStatus(goal, [at(16, 9, 10)], domainOf, now), "near");
  // 22 days ago is outside every window of the last week
  assert.equal(goalStatus(goal, [at(22, 9, 10)], domainOf, now), "start");
});

test("visibleGoals: active first, achieved only within 30 days", () => {
  const now = new Date("2026-12-04T12:00:00Z");
  const g = (id: string, status: string, achieved_at: string | null = null) => ({ id, status, achieved_at, created_at: "2026-10-01T00:00:00Z" });
  const out = visibleGoals(
    [g("old", "achieved", "2026-10-01T00:00:00Z"), g("new", "achieved", "2026-11-20T00:00:00Z"), g("a", "active"), g("x", "archived")],
    now,
  );
  assert.deepEqual(out.map((x) => x.id), ["a", "new"]);
});

test("historyPages, sessionMinutes, repeatLabels", () => {
  assert.equal(historyPages(undefined), 1);
  assert.equal(historyPages("3"), 3);
  assert.equal(historyPages(["2", "9"]), 2);
  assert.equal(historyPages("0"), 1);
  assert.equal(historyPages("abc"), 1);
  assert.equal(historyPages("999"), 20);
  assert.equal(sessionMinutes({ duration_seconds: 20 }), 1);
  assert.equal(sessionMinutes({ duration_seconds: 390 }), 7);
  assert.equal(sessionMinutes({ duration_seconds: null }), 1);
  assert.deepEqual(repeatLabels(["mak", " ", "sova", "a very long multiple choice question text"]), ["mak", "sova"]);
});

test("conversation sessions (score null, detail.conversation) never move percentages or tricky items (D4, R9)", () => {
  const ex = new Map([
    ["cv", { id: "cv", domain: "phonemic_awareness" }],
    ["e1", { id: "e1", domain: "phonemic_awareness" }],
  ]);
  const conversation = {
    conversation: {
      v: 1,
      slug: "cv-04",
      lang: "sk",
      area: "sounds",
      counts: { strong: 1, partial: 0, needs: 1, skipped: 0 },
      answers: [
        { i: 0, type: "open", q: "Q1", tier: "strong" },
        { i: 1, type: "wh", q: "Q2", tier: "needs" },
      ],
    },
  };
  const sessions = [
    day(1, { exercise_id: "cv", score_correct: null, score_total: null, detail: conversation as never }),
    day(2, { exercise_id: "e1", score_correct: 8, score_total: 10 }),
  ];
  const [stat] = domainStats(sessions, ex as never);
  assert.equal(stat.sessions, 2); // activity counts
  assert.equal(stat.avgPct, 80); // the conversation does not pull the mean down
  assert.deepEqual(trickyByExercise(sessions), []);
});
