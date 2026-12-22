import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseExerciseContent, tryParseExerciseContent } from "../lib/exercises/types";
import type { Json } from "../lib/database.types";
import {
  buildConversationDetail,
  countTiers,
  examplesOf,
  hasConversationDetail,
  isConversationContent,
  parseConversationDetail,
  pickableAnswers,
} from "../lib/conversation/session";
import { contentLangFor, aboutLocaleFor } from "../lib/conversation/lang";
import {
  loadConversation,
  loadConversationAbout,
  loadConversationCatalog,
} from "../lib/conversation/content";
import {
  childAge,
  defaultAgeFilter,
  fitsAge,
  parseAgeFilter,
  recommendedNext,
  suggestToday,
} from "../lib/conversation/age";
import { formatKind, materialsOf, minutesOf, toSummary } from "../lib/conversation/meta";
import { AREA_DOMAIN, type ConversationExercise, type Tier } from "../lib/conversation/types";
import { domainStats, trickyByExercise, trickyItems } from "../lib/data/parent";
import { canPractiseWith, hasAccess, type SubscriptionRow } from "../lib/billing";

const CONTENT = join(__dirname, "..", "content", "exercises", "conversation");
const bundle = (lang: "sk" | "en", n: number): ConversationExercise =>
  JSON.parse(readFileSync(join(CONTENT, lang, `cv-${String(n).padStart(2, "0")}.json`), "utf8"));
const catalog: { slug: string; domain: string; content: Json }[] = JSON.parse(
  readFileSync(join(CONTENT, "catalog.json"), "utf8"),
);
const ALL = Array.from({ length: 30 }, (_, i) => i + 1);
/** written in both languages; the later ones are Slovak only */
const BOTH = ALL.slice(0, 20);

/* ---------------------------------------------------------------- descriptor */

test("catalog: all descriptors parse and map area → domain", () => {
  assert.equal(catalog.length, ALL.length);
  for (const rec of catalog) {
    const c = parseExerciseContent(rec.content);
    assert.equal(c.type, "conversation");
    if (c.type !== "conversation") throw new Error("narrow");
    assert.equal(c.slug, rec.slug);
    assert.equal(rec.domain, AREA_DOMAIN[c.area]);
    assert.ok(isConversationContent(rec.content));
  }
});

test("isConversationContent rejects legacy and malformed content", () => {
  assert.equal(isConversationContent({ type: "choice", items: [] }), false);
  assert.equal(isConversationContent(null), false);
  assert.equal(
    isConversationContent({ type: "conversation", slug: "cv-01", area: "space", stimulusKind: "read", questionCount: 8, pictureCount: 0 }),
    false,
  );
  assert.equal(
    tryParseExerciseContent({ type: "conversation", slug: "cv-01", area: "stories", stimulusKind: "read", questionCount: 0, pictureCount: 0 } as Json),
    null,
  );
});

/* ---------------------------------------------------------------- session snapshot */

test("countTiers counts nulls as skipped", () => {
  assert.deepEqual(countTiers(["strong", "partial", null, "needs", "strong", null]), {
    strong: 2,
    partial: 1,
    needs: 1,
    skipped: 2,
  });
  assert.deepEqual(countTiers([]), { strong: 0, partial: 0, needs: 0, skipped: 0 });
});

test("examplesOf returns the two examples of a tier in order", () => {
  const q = bundle("sk", 6).questions[0];
  for (const t of ["strong", "partial", "needs"] as Tier[]) {
    const ex = examplesOf(q, t);
    assert.equal(ex.length, 2);
    assert.ok(ex.every((a) => a.tier === t));
  }
});

test("buildConversationDetail → parseConversationDetail round trip", () => {
  const ex = bundle("sk", 6);
  const answers: (Tier | null)[] = ["strong", "strong", "partial", "needs", null, "partial"];
  const detail = buildConversationDetail(ex, answers, { 1: 1, 3: 0, 4: 1 /* skipped → ignored */ });
  assert.equal(detail.v, 1);
  assert.equal(detail.slug, "cv-06");
  assert.equal(detail.lang, "sk");
  assert.equal(detail.area, "stories");
  assert.deepEqual(detail.counts, { strong: 2, partial: 2, needs: 1, skipped: 1 });
  assert.equal(detail.answers.length, 6);
  assert.equal(detail.answers[0].q, ex.questions[0].text);
  assert.equal(detail.answers[0].ex, undefined, "no example unless actively picked");
  assert.equal(detail.answers[0].quote, undefined);
  assert.equal(detail.answers[1].ex, 1);
  assert.equal(detail.answers[1].quote, examplesOf(ex.questions[1], "strong")[1].quote);
  assert.equal(detail.answers[3].quote, examplesOf(ex.questions[3], "needs")[0].quote);
  assert.deepEqual(detail.answers[4], { i: 4, type: ex.questions[4].type, q: ex.questions[4].text, tier: null });

  // as stored in sessions.detail (through JSON)
  const stored = JSON.parse(JSON.stringify({ conversation: detail }));
  assert.deepEqual(parseConversationDetail(stored), detail);
  assert.deepEqual(parseConversationDetail(stored.conversation), detail, "inner object accepted too");
  assert.ok(hasConversationDetail(stored));
});

test("buildConversationDetail rejects a wrong answer count or a bad tier", () => {
  const ex = bundle("en", 1);
  assert.throws(() => buildConversationDetail(ex, ["strong"]));
  assert.throws(() =>
    buildConversationDetail(ex, ex.questions.map(() => "great" as unknown as Tier)),
  );
});

test("parseConversationDetail: legacy and malformed details → null; counts are recomputed", () => {
  assert.equal(parseConversationDetail(null), null);
  assert.equal(parseConversationDetail({ items: [{ firstTry: true }] }), null);
  assert.equal(parseConversationDetail({ conversation: { v: 2 } }), null);
  const ex = bundle("en", 15);
  const good = buildConversationDetail(ex, ex.questions.map(() => "partial" as Tier));
  const bad = JSON.parse(JSON.stringify(good));
  bad.answers[2].tier = "excellent";
  assert.equal(parseConversationDetail({ conversation: bad }), null);
  const tampered = JSON.parse(JSON.stringify(good));
  tampered.counts = { strong: 99, partial: 0, needs: 0, skipped: 0 };
  assert.deepEqual(parseConversationDetail({ conversation: tampered })?.counts, good.counts);
});

test("snapshot of the largest exercise stays under 10 KB", () => {
  let max = 0;
  for (const n of ALL) {
    for (const lang of ["sk", "en"] as const) {
      if (lang === "en" && !BOTH.includes(n)) continue;
      const ex = bundle(lang, n);
      // worst case: every question answered with the example that has the longest quote
      const answers: Tier[] = [];
      const examples: Record<number, 0 | 1> = {};
      ex.questions.forEach((q, i) => {
        let best: { tier: Tier; idx: 0 | 1; len: number } = { tier: "strong", idx: 0, len: -1 };
        for (const t of ["strong", "partial", "needs"] as Tier[])
          examplesOf(q, t).forEach((a, idx) => {
            if (a.quote.length > best.len) best = { tier: t, idx: idx as 0 | 1, len: a.quote.length };
          });
        answers.push(best.tier);
        examples[i] = best.idx;
      });
      const size = Buffer.byteLength(JSON.stringify({ conversation: buildConversationDetail(ex, answers, examples) }));
      max = Math.max(max, size);
    }
  }
  assert.ok(max < 10_000, `largest snapshot is ${max} bytes`);
});

/* ---------------------------------------------------------------- content */

test("contentLangFor: sk → sk, en → en, de and unknown → sk", () => {
  assert.equal(contentLangFor("sk"), "sk");
  assert.equal(contentLangFor("en"), "en");
  assert.equal(contentLangFor("de"), "sk");
  assert.equal(contentLangFor(undefined), "sk");
  assert.equal(aboutLocaleFor("de"), "de");
  assert.equal(aboutLocaleFor("fr"), "sk");
});

test("bundles: sk and en share structure; pictures resolve per language", () => {
  for (const n of BOTH) {
    const sk = bundle("sk", n);
    const en = bundle("en", n);
    assert.equal(sk.questions.length, en.questions.length);
    assert.deepEqual(
      sk.questions.map((q) => q.type),
      en.questions.map((q) => q.type),
    );
    assert.equal(sk.stimulusKind, en.stimulusKind);
    assert.equal(sk.pictures?.length ?? 0, en.pictures?.length ?? 0);
    assert.equal(formatKind(sk), formatKind(en), `format kind of cv-${n}`);
    assert.ok(!JSON.stringify(sk).includes("**"));
  }
  assert.equal(bundle("sk", 13).pictures?.[0].src, "/illustrations/cv/ex13-1.sk.svg");
  assert.equal(bundle("en", 13).pictures?.[0].src, "/illustrations/cv/ex13-1.en.svg");
  assert.deepEqual(
    ALL.filter((n) => bundle("sk", n).stimulusKind === "parent"),
    [4, 5, 11, 22, 23, 28],
  );
});

test("meta helpers: minutes, materials, summary", () => {
  const ex = bundle("sk", 1);
  assert.equal(minutesOf(ex), "10–15");
  assert.equal(materialsOf(ex), null, "Žiadne → nothing to prepare");
  assert.ok(materialsOf(bundle("sk", 8)));
  const s = toSummary(bundle("en", 6));
  assert.equal(s.questionCount, 6);
  assert.equal(s.pictureCount, 5);
  assert.equal("questions" in s, false);
});

test("about: sk/en/de share structure and use the web privacy wording", () => {
  const about = (l: string) => JSON.parse(readFileSync(join(CONTENT, `about.${l}.json`), "utf8"));
  const shape = (a: { pillars: { refs: number[] }[]; references: string[]; howItWorks: unknown[] }) =>
    JSON.stringify([a.howItWorks.length, a.pillars.map((p) => p.refs), a.references.length]);
  const sk = about("sk");
  for (const l of ["en", "de"]) assert.equal(shape(about(l)), shape(sk), `about.${l}`);
  for (const l of ["sk", "en", "de"]) assert.doesNotMatch(about(l).privacy, /zariaden|device|Gerät/i);
});

test("loaders: bundle by slug, catalog, about; unknown slugs → null", async () => {
  const ex = await loadConversation("cv-06", "en");
  assert.equal(ex?.title, "The Lost Balloon");
  assert.equal(ex?.lang, "en");
  assert.equal(await loadConversation("cv-99", "sk"), null);
  // Slovak-only exercise: other languages get the Slovak text, and its `lang` says so
  assert.equal((await loadConversation("cv-21", "en"))?.lang, "sk");
  assert.equal(await loadConversation("../catalog", "sk"), null);
  assert.equal(await loadConversation("cv-01", "de" as "sk"), null);
  const cat = await loadConversationCatalog("sk");
  assert.deepEqual(
    cat.map((e) => e.n),
    ALL,
  );
  assert.equal(cat[5].title, "Stratený balón");
  assert.equal((await loadConversationAbout("de")).references.length, 23);
  assert.equal((await loadConversationAbout("xx")).intro, (await loadConversationAbout("sk")).intro);
});

/* ---------------------------------------------------------------- draft store */

test("draft store: start, answer, example picks, discard, persistence", async () => {
  const mem = new Map<string, string>();
  const g = globalThis as Record<string, unknown>;
  g.window = {
    localStorage: {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
      removeItem: (k: string) => void mem.delete(k),
    },
    addEventListener: () => {},
  };
  try {
    const { draftActions, getConversationDraft, hasDraftProgress, PREVIEW_SCOPE } = await import(
      "../lib/conversation/draft"
    );
    const a = draftActions("child-1");
    assert.equal(getConversationDraft("child-1"), null);
    a.answer(0, "strong"); // no draft yet → no-op
    assert.equal(getConversationDraft("child-1"), null);

    a.start("cv-06", 6, "2026-12-04T10:00:00.000Z");
    assert.equal(hasDraftProgress(getConversationDraft("child-1")), false);
    a.setStep(2);
    a.answer(0, "strong");
    a.setExample(0, 1);
    a.setExample(1, 0); // question 1 is unanswered → ignored
    a.answer(9, "needs"); // out of range → ignored
    let d = getConversationDraft("child-1");
    assert.equal(d?.step, 2);
    assert.deepEqual(d?.answers, ["strong", null, null, null, null, null]);
    assert.deepEqual(d?.examples, { 0: 1 });
    assert.ok(hasDraftProgress(d));
    a.pick(0, "needs", 1); // one write: tier + index within the tier
    d = getConversationDraft("child-1");
    assert.deepEqual(d?.answers.slice(0, 2), ["needs", null]);
    assert.deepEqual(d?.examples, { 0: 1 });
    a.pick(0, null); // clearing drops the tier and the pick
    d = getConversationDraft("child-1");
    assert.deepEqual(d?.answers.slice(0, 2), [null, null]);
    assert.deepEqual(d?.examples, {});
    a.answer(0, "strong");
    a.answer(0, "partial"); // a new tier clears the example pick
    d = getConversationDraft("child-1");
    assert.deepEqual(d?.examples, {});
    assert.ok(mem.has("evolvea.cv.v1.child-1"), "persisted per child");
    assert.equal(JSON.parse(mem.get("evolvea.cv.v1.child-1")!).answers[0], "partial");

    // preview drafts stay in memory
    draftActions(PREVIEW_SCOPE).start("cv-01", 8);
    assert.equal(mem.has("evolvea.cv.v1.preview"), false);
    assert.equal(getConversationDraft(PREVIEW_SCOPE)?.slug, "cv-01");

    a.discard();
    assert.equal(getConversationDraft("child-1"), null);
    assert.equal(mem.has("evolvea.cv.v1.child-1"), false);

    // corrupted or foreign storage is dropped instead of crashing the player
    mem.set("evolvea.cv.v1.child-2", JSON.stringify({ slug: "na-x", step: 1, answers: [], startedAt: "x" }));
    assert.equal(getConversationDraft("child-2"), null);
    mem.set("evolvea.cv.v1.child-3", "{not json");
    assert.equal(getConversationDraft("child-3"), null);
  } finally {
    delete g.window;
  }
});

test("pickableAnswers: six rows in content order, stored as (tier, index within tier)", () => {
  for (const lang of ["sk", "en"] as const)
    for (const n of lang === "sk" ? ALL : BOTH)
      for (const q of bundle(lang, n).questions) {
        const rows = pickableAnswers(q);
        assert.equal(rows.length, 6, `${lang} cv-${n}`);
        assert.deepEqual(rows.map((r) => r.answer), q.answers, "content order");
        for (const tier of ["strong", "partial", "needs"] as Tier[]) {
          const mine = rows.filter((r) => r.tier === tier);
          assert.deepEqual(mine.map((r) => r.example), [0, 1], `${lang} cv-${n} ${tier}`);
          // the pair maps back to the very same model answer the saved session records
          mine.forEach((r) => assert.equal(examplesOf(q, tier)[r.example], r.answer));
        }
      }
});

/* ---------------------------------------------------------------- age */

test("childAge uses the Bratislava calendar year", () => {
  assert.equal(childAge(2019, new Date("2026-06-01T12:00:00Z")), 7);
  // 23:30 UTC on 31 Dec is already 1 Jan in Bratislava
  assert.equal(childAge(2019, new Date("2026-12-31T23:30:00Z")), 8);
  assert.equal(childAge(null), null);
  assert.equal(childAge(2040, new Date("2026-06-01T12:00:00Z")), null);
});

test("defaultAgeFilter / parseAgeFilter / fitsAge", () => {
  assert.equal(defaultAgeFilter(7), 7);
  assert.equal(defaultAgeFilter(4), 6);
  assert.equal(defaultAgeFilter(13), "all");
  assert.equal(defaultAgeFilter(null), "all");
  assert.equal(parseAgeFilter("9", 7), 9);
  assert.equal(parseAgeFilter("all", 7), "all");
  assert.equal(parseAgeFilter("5", 7), 7);
  assert.equal(parseAgeFilter("abc", "all"), "all");
  assert.equal(parseAgeFilter(["10", "11"], 7), 10);
  assert.equal(fitsAge({ ageMin: 6, ageMax: 8 }, 8), true);
  assert.equal(fitsAge({ ageMin: 6, ageMax: 8 }, 9), false);
  assert.equal(fitsAge({ ageMin: 6, ageMax: 8 }, "all"), true);
});

test("recommendedNext: first undone fitting exercise, never the reflection", () => {
  const cat = ALL.map((n) => toSummary(bundle("sk", n)));
  assert.equal(recommendedNext(cat, 6, new Set())?.slug, "cv-01");
  assert.equal(recommendedNext(cat, 6, new Set(["cv-01", "cv-04"]))?.slug, "cv-06");
  // age 8: cv-05 (8–12) fits but is a follow-up reflection
  const done8 = new Set(cat.filter((e) => fitsAge(e, 8) && e.slug !== "cv-05").map((e) => e.slug));
  assert.equal(recommendedNext(cat, 8, done8), null);
  assert.equal(recommendedNext(cat, "all", new Map([["cv-01", 1]]))?.slug, "cv-02");
});

test("suggestToday: starts with thinking, then the area practised least; null when all is done", () => {
  const cat = ALL.map((n) => toSummary(bundle("sk", n)));
  assert.equal(suggestToday(cat, 6, new Set())?.area, "thinking");
  assert.equal(suggestToday(cat, 8, new Set())?.slug, "cv-21");
  assert.equal(suggestToday(cat, 8, new Set(["cv-21"]))?.area, "stories");
  assert.equal(suggestToday(cat, 8, new Set(["cv-21", "cv-01"]))?.area, "feelings");
  const all = new Set(cat.map((e) => e.slug).filter((s) => s !== "cv-05"));
  assert.equal(suggestToday(cat, "all", all), null, "the reflection is never suggested");
});

test("every age from 6 to 12 has exercises about thinking", () => {
  const cat = ALL.map((n) => toSummary(bundle("sk", n))).filter((e) => e.area === "thinking" && e.slug !== "cv-05");
  for (const age of [6, 7, 8, 9, 10, 11, 12] as const) assert.ok(cat.some((e) => fitsAge(e, age)), `age ${age}`);
});

/* ---------------------------------------------------------------- D4: tiers never become scores */

test("conversation sessions never affect domain percentages or tricky items", () => {
  type S = Parameters<typeof domainStats>[0][number];
  type E = NonNullable<ReturnType<Parameters<typeof domainStats>[1]["get"]>>;
  const ex = bundle("sk", 1);
  const detail = buildConversationDetail(ex, ex.questions.map((_, i) => (i % 2 ? "needs" : null)));
  const conv: S = {
    id: "s1",
    child_id: "c",
    exercise_id: "cv",
    plan_item_id: null,
    support_level: 3,
    started_at: "2026-11-02T10:00:00.000Z",
    completed_at: "2026-11-02T10:12:00.000Z",
    duration_seconds: 720,
    score_correct: null,
    score_total: null,
    hints_used: 0,
    detail: { conversation: detail } as unknown as Json,
    parent_note: null,
  };
  const exercises = new Map<string, E>([
    ["cv", { id: "cv", domain: "narrative" } as E],
  ]);
  const stats = domainStats([conv], exercises);
  assert.equal(stats.length, 1);
  assert.equal(stats[0].sessions, 1, "counts as activity");
  assert.equal(stats[0].avgPct, null, "never a percentage");
  const vocab = domainStats([conv], new Map([["cv", { id: "cv", domain: "vocabulary" } as E]]));
  assert.equal(vocab[0].avgPct, null);
  assert.deepEqual(vocab[0].trend, []);
  assert.deepEqual(trickyItems([conv], exercises), []);
  assert.deepEqual(trickyByExercise([conv], exercises), []);
});

/* ---------------------------------------------------------------- subscription gate of the save action (§2.6 step 5) */

test("save gate (billing on): only trial and active subscriptions may record a conversation", () => {
  const now = new Date("2026-12-04T12:00:00Z");
  const sub = (status: string, trialEnds: string) =>
    ({ status, trial_ends_at: trialEnds }) as unknown as SubscriptionRow;
  assert.equal(hasAccess(sub("trial", "2026-12-10T00:00:00Z"), now), true);
  assert.equal(hasAccess(sub("active", "2026-01-01T00:00:00Z"), now), true);
  assert.equal(hasAccess(sub("trial", "2026-12-01T00:00:00Z"), now), false, "expired trial → no access");
  assert.equal(hasAccess(sub("canceled", "2026-12-10T00:00:00Z"), now), false);
  // no subscription row → no access while billing is on. Ownership of the
  // child is enforced by RLS on insert (sessions_insert / is_parent_of), not here.
  assert.equal(hasAccess(null, now), false);
  // billing paused: the gate is open for every state
  assert.equal(canPractiseWith(false, null, now), true);
});
