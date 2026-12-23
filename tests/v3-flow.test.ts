import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { weekSentence } from "../lib/conversation/meta";
import { splitGuide } from "../components/conversation/text";
import type { ConversationExercise } from "../lib/conversation/types";

const ROOT = join(__dirname, "..");
const CONTENT = join(ROOT, "content/exercises/conversation");

const bundles = (lang: "sk" | "en"): ConversationExercise[] =>
  readdirSync(join(CONTENT, lang))
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(readFileSync(join(CONTENT, lang, f), "utf8")));

test("every exercise leaves one short sentence for the week, in both languages, and none repeats", () => {
  for (const lang of ["sk", "en"] as const) {
    const all = bundles(lang);
    assert.equal(all.length, 40, lang);
    for (const ex of all) assert.ok(ex.takeaway && ex.takeaway.length <= 90, `${lang} ${ex.slug}`);
    assert.equal(new Set(all.map((ex) => ex.takeaway)).size, all.length, `${lang}: takeaways differ`);
  }
});

test("the parent's replies never inflate the praise", () => {
  const INFLATED = {
    sk: /\b(výborne|úžasn[éeýy]|skvel[eéáý]|super|perfektn[ée]|geniáln[ey]|fantastick[yé]|šikovn[ýá])(?![\p{L}])/iu,
    en: /\b(amazing|brilliant|awesome|fantastic|perfect(?=[!,.])|wonderful|clever (?:girl|boy|you)|good job|well done)\b/i,
  };
  for (const lang of ["sk", "en"] as const)
    for (const ex of bundles(lang))
      ex.questions.forEach((q, i) =>
        q.answers.forEach((a, j) => assert.doesNotMatch(a.next, INFLATED[lang], `${lang} ${ex.slug} Q${i + 1}A${j + 1}: ${a.next}`)),
      );
});

test("every exercise has its full-colour scene", () => {
  for (const ex of bundles("sk")) assert.ok(existsSync(join(ROOT, `public/illustrations/v2/scene/${ex.slug}.svg`)), ex.slug);
});

test("weekSentence: the last finished conversation, for seven days, only when it has a sentence", () => {
  const list = [
    { slug: "cv-01", takeaway: "A" },
    { slug: "cv-02", takeaway: "B" },
    { slug: "cv-03" },
  ] as unknown as Parameters<typeof weekSentence>[0];
  const now = Date.parse("2026-12-20T18:00:00Z");
  const prog = (x: Record<string, string>) => new Map(Object.entries(x).map(([slug, at]) => [slug, { lastAt: at }])) as unknown as Parameters<typeof weekSentence>[1];
  assert.equal(weekSentence(list, prog({}), now), null);
  assert.equal(weekSentence(list, prog({ "cv-01": "2026-12-15T18:00:00Z", "cv-02": "2026-12-19T18:00:00Z" }), now)?.slug, "cv-02");
  assert.equal(weekSentence(list, prog({ "cv-01": "2026-12-10T18:00:00Z" }), now), null);
});

test("iOS keyboard keeps its accessory bar, so Hotovo can close it", () => {
  const src = readFileSync(join(ROOT, "lib/native/bridge.ts"), "utf8");
  assert.match(src, /setAccessoryBarVisible", \{ isVisible: true \}/);
  assert.doesNotMatch(src, /setAccessoryBarVisible", \{ isVisible: false \}/);
});

test("a story inside a parent's guide gets its own read-aloud part, and the notes in brackets go", () => {
  for (const lang of ["sk", "en"] as const)
    for (const ex of bundles(lang).filter((x) => x.stimulusKind === "parent")) {
      const parts = splitGuide(ex.stimulus);
      const hasStory = ["cv-33", "cv-38"].includes(ex.slug);
      assert.equal(parts.filter((x) => x.aloud).length, hasStory ? 1 : 0, `${lang} ${ex.slug}`);
      if (!hasStory) assert.deepEqual(parts, [{ aloud: false, text: ex.stimulus }]);
      else {
        assert.equal(parts.length, 2, `${lang} ${ex.slug}`);
        for (const x of parts) assert.doesNotMatch(x.text, /\((prečítajte nahlas|pre vás|read aloud|for you)\)/);
      }
    }
});
