import { test } from "node:test";
import assert from "node:assert/strict";
import catalog from "../content/exercises/conversation/catalog.json";
import {
  ageSpan,
  areaCards,
  eveningScreens,
  areaStats,
  firstSentences,
  lastSentence,
  liveAge,
  liveExchange,
  momentScene,
  showCount,
  shareUrl,
  skipSentences,
  WAITLIST_COUNT_THRESHOLD,
} from "../lib/home/data";
import { WHY, homeSources, localAuthors, toHomeSource, whyCards, type RawSource } from "../lib/home/sources";
import { loadHomeData } from "../lib/home/load";
import sources from "../content/exercises/conversation/sources.json";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { ConversationExercise } from "../lib/conversation/types";
import sk01 from "../content/exercises/conversation/sk/cv-01.json";
import sk07 from "../content/exercises/conversation/sk/cv-07.json";
import sk15 from "../content/exercises/conversation/sk/cv-15.json";
import en15 from "../content/exercises/conversation/en/cv-15.json";
import { MESSAGE_NAMESPACES } from "../lib/ui/messages";

const cat = (catalog as { slug: string; age_min: number; age_max: number; content: { area: string } }[]).map((r) => ({
  ageMin: r.age_min,
  ageMax: r.age_max,
  area: r.content.area as "stories",
}));

test("age span is computed from the catalog", () => {
  assert.deepEqual(ageSpan(cat), { lo: 6, hi: 12 });
  assert.deepEqual(ageSpan([]), { lo: 0, hi: 0 });
});

test("area stats: every conversation in one of 5 areas, each with its own age range", () => {
  const s = areaStats(cat);
  assert.equal(s.length, 5);
  assert.equal(s.reduce((n, a) => n + a.total, 0), cat.length);
  const by = Object.fromEntries(s.map((a) => [a.area, a]));
  assert.deepEqual([by.stories.total, by.stories.lo, by.stories.hi], [9, 6, 12]);
  assert.deepEqual([by.logic.total, by.logic.lo, by.logic.hi], [8, 6, 12]);
  assert.deepEqual([by.feelings.total, by.feelings.lo, by.feelings.hi], [7, 6, 12]);
  assert.deepEqual([by.thinking.total, by.thinking.lo, by.thinking.hi], [10, 6, 12], "thinking starts at 6");
});

test("area cards list every conversation once, under its area, with the short title", () => {
  const rows = (catalog as { slug: string; title: string; age_min: number; age_max: number; content: { area: string } }[]).map((r) => ({
    slug: r.slug,
    title: r.title,
    ageMin: r.age_min,
    ageMax: r.age_max,
    area: r.content.area as "stories",
  }));
  const cards = areaCards(rows);
  assert.deepEqual(cards.map((c) => c.area), ["stories", "logic", "feelings", "sounds", "thinking"]);
  assert.equal(cards.reduce((n, c) => n + c.talks.length, 0), rows.length);
  for (const c of cards) assert.equal(c.talks.length, c.total, c.area);
  const sounds = cards.find((c) => c.area === "sounds")!;
  assert.deepEqual(sounds.talks.map((x) => x.title), ["Slovná hra", "Hláskoví detektívi", "Stavitelia slov", "Slová s dvoma tvárami", "Myška Hryzka a nahryznuté slová", "Reportér Rudo a popletené správy"]);
  assert.equal(sounds.talks[0].full, "Slovná hra: rýmy a slabiky");
});

test("sentence helpers", () => {
  assert.equal(firstSentences("Jedna. Dve! Tri? Štyri.", 3), "Jedna. Dve! Tri?");
  assert.equal(skipSentences("Pozri sa. Vidím slovo VODA.", 1), "Vidím slovo VODA.");
  assert.equal(lastSentence("Pozri sa na sadu 1. Čo z toho sem nepatrí?"), "Čo z toho sem nepatrí?");
  assert.equal(lastSentence("Jedna otázka?"), "Jedna otázka?");
});

/** the content uses non-breaking spaces after one-letter words */
const plain = (s: string | undefined) => s?.replace(/\u00a0/g, " ");

test("live exchange and the moment scene come straight from the exercise text", () => {
  const ex15 = sk15 as unknown as ConversationExercise;
  const m = momentScene(ex15, 0);
  assert.ok(m);
  assert.equal(plain(m.question), "Čo z toho sem nepatrí?");
  assert.equal(plain(m.answer), "Červené auto, lebo ostatné tri sú ovocie, ktoré sa dá jesť.");
  assert.match(m.picture.src, /ex15-1\.svg$/);
  assert.ok(m.picture.alt.length > 10);

  // same structure in English
  const en = momentScene(en15 as unknown as ConversationExercise, 0);
  assert.equal(en?.question, "Which one doesn't belong?");

  const ex01 = sk01 as unknown as ConversationExercise;
  const live = liveExchange(ex01, { q: 1, tier: "strong", nth: 1 });
  assert.equal(plain(live?.a), "Lebo tam lietal motýľ a mačiatko ho chcelo chytiť.");
  assert.equal(live?.tier, "strong");
  // the "Povedzte" line is cut to two sentences, never rewritten
  assert.equal(live?.say.split(/(?<=[.!?…])\s+/).length, 2);
  assert.ok(plain(live?.say)?.startsWith("Spájaš motýľa so šplhaním."));
  assert.equal(liveAge([{ ageMin: 6, ageMax: 8 }, { ageMin: 7, ageMax: 9 }, { ageMin: 7, ageMax: 9 }]), 7);
  assert.equal(liveAge([{ ageMin: 6, ageMax: 7 }, { ageMin: 9, ageMax: 10 }]), null);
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

const raw = sources as RawSource[];

test("sources.json: 46 works, each citable with an https link", () => {
  assert.equal(raw.length, 46);
  for (const r of raw) {
    assert.ok(r.title && r.venue && r.year > 1900 && r.authors, r.key);
    assert.ok(toHomeSource(r, "sk").citation.includes(String(r.year)), r.key);
    assert.match(toHomeSource(r, "sk").url ?? "", /^https:\/\//, r.key);
  }
  assert.equal(new Set(raw.map((r) => r.key)).size, 46);
});

test("why it works: five ideas that cite known sources, none twice, with the corrected works", () => {
  const keys = WHY.flatMap((w) => w.sources);
  assert.equal(new Set(keys).size, keys.length);
  for (const k of keys) assert.ok(raw.some((r) => r.key === k), k);
  const cards = whyCards(homeSources(raw, "sk"), "sk");
  assert.deepEqual(cards.map((c) => c.topic), ["dialogic", "story", "scaffold", "meta", "sounds"]);
  const meta = cards.find((c) => c.topic === "meta")!.cites.map((c) => `${c.label} ${c.year}`);
  assert.deepEqual(meta, [
    "Flavell 1979",
    "Markman 1979",
    "Ghatala a kol. 1985",
    "Duckworth a kol. 2013",
    "Roebers 2017",
    "de Boer a kol. 2018",
    "Brod a kol. 2020",
    "Eberhart a kol. 2025",
    "EEF 2025",
  ]);
  const sounds = cards.find((c) => c.topic === "sounds")!.cites.map((c) => `${c.label} ${c.year}`);
  assert.deepEqual(sounds, ["Eľkonin 1973", "Adams a kol. 1998", "Caravolas a kol. 2019", "Mikulajová a kol. 2023"]);
  for (const c of cards.flatMap((x) => x.cites)) assert.match(c.url ?? "", /^https:\/\//, c.key);
  const en = whyCards(homeSources(raw, "en"), "en").flatMap((x) => x.cites.map((c) => c.label));
  assert.ok(en.includes("Mikulajová et al.") && en.includes("Vygotsky"), en.join(", "));
});

test("an unverified source is shown without a link, and a missing one is left out", () => {
  // every source is verified today; simulate one that is not
  const sample = { ...raw[0], verified: false };
  assert.equal(toHomeSource(sample, "sk").url, null);
  const all = homeSources(raw.map((r) => (r.key === "wwc2007" ? { ...r, verified: false } : r)), "sk");
  const dialogic = whyCards(all, "sk")[0].cites.map((c) => c.key);
  assert.deepEqual(dialogic, ["whitehurst1988", "zevenbergen2003", "lecce2014", "urban2023"]);
});

test("the evening screens come from one real question of a story", () => {
  const ev = eveningScreens(sk07 as unknown as ConversationExercise, 3, 0);
  assert.ok(ev);
  assert.deepEqual(ev.progress, { n: 4, total: 8 });
  assert.match(ev.story, /^Matej bol natešený\./);
  assert.match(ev.purpose, /^[a-zá-ž]/);
  assert.ok(ev.answer.length > 0 && ev.say.length > 0);
  assert.equal(ev.next, sk07.questions[4].text);
  assert.equal(eveningScreens(sk07 as unknown as ConversationExercise, sk07.questions.length - 1, 0)?.next ?? null, null);
  assert.equal(eveningScreens(sk07 as unknown as ConversationExercise, 99, 0), null);
});

test("author labels follow the language", () => {
  assert.equal(localAuthors("Whitehurst a kol.", "sk"), "Whitehurst a kol.");
  assert.equal(localAuthors("Whitehurst a kol.", "en"), "Whitehurst et al.");
  assert.equal(localAuthors("Wood, Bruner a Ross", "en"), "Wood, Bruner & Ross");
  const by = (lang: string) => new Map(homeSources(raw, lang).map((s) => [s.key, s.authors]));
  assert.deepEqual(
    ["sk", "en", "de"].map((l) => by(l).get("vygotsky1978")),
    ["Vygotskij", "Vygotsky", "Wygotski"],
  );
  assert.deepEqual(
    ["sk", "en", "de"].map((l) => by(l).get("elkonin1973")),
    ["Eľkonin", "Elkonin", "Elkonin"],
  );
});

test("the homepage lists only verified sources, and no citation has a double period", () => {
  for (const l of ["sk", "en", "de"]) {
    const all = homeSources(raw, l);
    assert.equal(all.length, raw.filter((r) => r.verified).length);
    assert.ok(all.some((s) => s.key === "mikulajova2023"), "the Slovak Elkonin manual is listed");
    for (const s of all) assert.ok(!/\.\./.test(s.citation), s.citation);
  }
  assert.match(toHomeSource(raw.find((r) => r.key === "elkonin1973")!, "en").citation, /U\.S\.S\.R\. In J\. Downing/);
});

test("the German page has no Slovak author labels (UI locale, not content language)", async () => {
  const d = await loadHomeData("de");
  for (const s of [...d.sources.all, ...d.sources.why.flatMap((w) => w.cites.map((c) => ({ authors: c.label, citation: c.label })))]) {
    assert.ok(!/ a kol\.| a /.test(s.authors), s.authors);
    assert.ok(!/ a kol\.| a /.test(s.citation.split(" (")[0]), s.citation);
  }
  assert.equal(d.sources.all.length, 46);
});

test("the homepage copy makes no promise of other e-mails or opinion questions", () => {
  const ban = /občas|názor|occasional|opinion|now and then|gelegentlich|Meinung/i;
  const walk = (v: unknown, path: string, out: string[]) => {
    if (typeof v === "string") {
      if (ban.test(v)) out.push(path);
    } else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`, out);
  };
  for (const l of ["sk", "en", "de"]) {
    const msgs = JSON.parse(readFileSync(join(__dirname, "..", "messages", "evHome", `${l}.json`), "utf8"));
    const hits: string[] = [];
    walk(msgs, l, hits);
    assert.deepEqual(hits, []);
  }
});

test("the three evHome files have the same keys, and no removed block is left", () => {
  const keys = (v: unknown, path = ""): string[] =>
    v && typeof v === "object" ? Object.entries(v).flatMap(([k, x]) => keys(x, `${path}.${k}`)) : [path];
  const dir = join(__dirname, "..", "messages", "evHome");
  assert.deepEqual(readdirSync(dir).sort(), ["de.json", "en.json", "sk.json"]);
  const sk = JSON.parse(readFileSync(join(dir, "sk.json"), "utf8"));
  for (const gone of ["evening", "try", "wk", "gets", "faq", "orb"]) assert.ok(!(gone in sk), gone);
  assert.ok(!("s2" in sk.wl) && !("int" in sk.wl));
  const base = keys(sk).sort();
  for (const l of ["en", "de"]) assert.deepEqual(keys(JSON.parse(readFileSync(join(dir, `${l}.json`), "utf8"))).sort(), base);
});
