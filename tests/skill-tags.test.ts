import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SKILL_TAG_MAX, shortSkill, skillTags } from "../lib/conversation/skillTags";

const ROOT = join(__dirname, "..");
const CONVERSATION_SLUGS = (JSON.parse(readFileSync(join(ROOT, "content/exercises/conversation/catalog.json"), "utf8")) as { slug: string }[]).map((r) => r.slug);

test("skill tags: split on the conjunction, take the parenthesised term, else the leading words", () => {
  assert.equal(shortSkill("Logické uvažovanie a triedenie"), "Logické uvažovanie");
  assert.equal(shortSkill("Zdôvodňovanie a premýšľanie o vlastnom myslení"), "Zdôvodňovanie");
  assert.equal(shortSkill("Uvedomovanie si vlastného učenia (metakognícia)"), "Metakognícia");
  assert.equal(shortSkill("chápanie pohľadu druhého"), "Chápanie pohľadu");
  assert.equal(shortSkill("Pattern recognition and sorting", "en"), "Pattern recognition");
});

test("skill tags: every skill of all 20 conversations, sk and en, fits 22 characters", () => {
  for (const lang of ["sk", "en"] as const) {
    for (const slug of CONVERSATION_SLUGS) {
      const ex = JSON.parse(readFileSync(join(ROOT, `content/exercises/conversation/${lang}/${slug}.json`), "utf8")) as { skills: string[] };
      const tags = skillTags(ex.skills, lang);
      assert.ok(tags.length >= 2, `${lang}/${slug} has at least 2 tags`);
      for (const t of tags) assert.ok(t.length > 0 && t.length <= SKILL_TAG_MAX, `${lang}/${slug}: "${t}"`);
      assert.equal(new Set(tags.map((t) => t.toLowerCase())).size, tags.length);
    }
  }
});

test("sources: methods map to cited works only, main sources first", async () => {
  const { sourcesFor, SOURCE_YEAR } = await import("../lib/conversation/sources");
  assert.deepEqual(sourcesFor(["Dialogické čítanie (CROWD/PEER)", "Zóna najbližšieho vývinu a postupná opora"]), ["whitehurst", "wood", "vygotsky"]);
  assert.deepEqual(sourcesFor(["Zaujatie pohľadu druhého"]), []);
  assert.deepEqual(sourcesFor(["Metacognitive reflection questions", "Story grammar", "Dialogic reading"]), ["eef", "stein", "whitehurst", "flavell"]);
  assert.equal(SOURCE_YEAR.whitehurst, 1988);
});
