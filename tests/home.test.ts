import { test } from "node:test";
import assert from "node:assert/strict";
import catalog from "../content/exercises/conversation/catalog.json";
import {
  ageSpan,
  areaStats,
  countForAge,
  eveningScreens,
  filterAges,
  firstSentences,
  liveAge,
  liveExchange,
  showCount,
  shareUrl,
  skipSentences,
  tryCard,
  WAITLIST_COUNT_THRESHOLD,
} from "../lib/home/data";
import type { ConversationExercise } from "../lib/conversation/types";
import sk01 from "../content/exercises/conversation/sk/cv-01.json";
import sk15 from "../content/exercises/conversation/sk/cv-15.json";
import en15 from "../content/exercises/conversation/en/cv-15.json";
import { MESSAGE_NAMESPACES } from "../lib/ui/messages";

const cat = (catalog as { slug: string; age_min: number; age_max: number; content: { area: string } }[]).map((r) => ({
  ageMin: r.age_min,
  ageMax: r.age_max,
  area: r.content.area as "stories",
}));

test("age span and per-age counts are computed from the catalog", () => {
  assert.deepEqual(ageSpan(cat), { lo: 6, hi: 12 });
  assert.deepEqual(filterAges(cat), [6, 7, 8, 9, 10, 11, 12]);
  // the numbers of the design review (SPEC §6)
  const counts = Object.fromEntries(filterAges(cat).map((a) => [a, countForAge(cat, a)]));
  assert.deepEqual(counts, { 6: 5, 7: 10, 8: 14, 9: 14, 10: 10, 11: 5, 12: 3 });
  assert.equal(countForAge(cat, 5), 0);
  assert.deepEqual(ageSpan([]), { lo: 0, hi: 0 });
});

test("area stats: 20 conversations in 5 areas, each with its own age range", () => {
  const s = areaStats(cat);
  assert.equal(s.length, 5);
  assert.equal(s.reduce((n, a) => n + a.total, 0), cat.length);
  const by = Object.fromEntries(s.map((a) => [a.area, a]));
  assert.deepEqual([by.stories.total, by.stories.lo, by.stories.hi], [5, 6, 12]);
  assert.deepEqual([by.logic.total, by.logic.lo, by.logic.hi], [6, 6, 10]);
  assert.deepEqual([by.feelings.total, by.feelings.lo, by.feelings.hi], [4, 7, 11]);
});

test("sentence helpers", () => {
  assert.equal(firstSentences("Jedna. Dve! Tri? Štyri.", 3), "Jedna. Dve! Tri?");
  assert.equal(skipSentences("Pozri sa. Vidím slovo VODA.", 1), "Vidím slovo VODA.");
});

/** the content uses non-breaking spaces after one-letter words */
const plain = (s: string | undefined) => s?.replace(/\u00a0/g, " ");

test("live exchange and the interactive card come straight from the exercise text", () => {
  const ex15 = sk15 as unknown as ConversationExercise;
  const card = tryCard(ex15, 0, { strong: 0, partial: 0, needs: 1 });
  assert.ok(card);
  assert.equal(plain(card.title), "Čo sem nepatrí?");
  assert.equal(plain(card.tiers.strong.a), "Červené auto, lebo ostatné tri sú ovocie, ktoré sa dá jesť.");
  assert.equal(plain(card.tiers.needs.a), "Neviem. Všetko vyzerá rovnako.");
  assert.equal(card.progress.total, 8);
  assert.match(card.picture?.src ?? "", /ex15-1\.svg$/);

  // same structure in English
  const en = tryCard(en15 as unknown as ConversationExercise, 0, { strong: 0, partial: 0, needs: 1 });
  assert.equal(plain(en?.tiers.needs.a), "I don't know. They all look the same.");

  const ex01 = sk01 as unknown as ConversationExercise;
  const live = liveExchange(ex01, { q: 1, tier: "strong", nth: 1 });
  assert.equal(plain(live?.a), "Lebo tam lietal motýľ a mačiatko ho chcelo chytiť.");
  assert.equal(live?.tier, "strong");
  assert.equal(liveAge([{ ageMin: 6, ageMax: 8 }, { ageMin: 7, ageMax: 9 }, { ageMin: 7, ageMax: 9 }]), 7);
  assert.equal(liveAge([{ ageMin: 6, ageMax: 7 }, { ageMin: 9, ageMax: 10 }]), null);

  const ev = eveningScreens(ex01, 1, 0);
  assert.equal(ev?.progress.n, 2);
  assert.ok(plain(ev?.stimulus)?.startsWith("Mila sa hrala"));
  assert.ok(ev?.sayNext.endsWith("…"));
  assert.ok(ev?.purpose.startsWith("určenie"));
});

test("the waiting-list counter shows only from the threshold on", () => {
  assert.equal(WAITLIST_COUNT_THRESHOLD, 100);
  assert.equal(showCount(null), false);
  assert.equal(showCount(undefined), false);
  assert.equal(showCount(99), false);
  assert.equal(showCount(100), true);
  assert.equal(showCount(1240), true);
  assert.equal(showCount(Number.NaN), false);
});

test("share link uses the code", () => {
  assert.equal(shareUrl("k7m2qx9p"), "https://www.evolvea.sk/?od=k7m2qx9p");
});

test("evHome is a registered message namespace", () => {
  assert.ok((MESSAGE_NAMESPACES as readonly string[]).includes("evHome"));
});
