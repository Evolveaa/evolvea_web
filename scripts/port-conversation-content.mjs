#!/usr/bin/env node
/**
 * Ports the 20 parent–child conversation exercises from the evolvea_app
 * repository into this web app (docs/REDESIGN.md §2.1–2.3).
 *
 * Writes (and overwrites — the script is idempotent and re-runnable for future
 * content syncs):
 *   content/exercises/conversation/{sk,en}/cv-NN.json   full bilingual bundles
 *   content/exercises/conversation/about.{sk,en}.json   "O metóde" content with
 *                                                       the web privacy text
 *   content/exercises/conversation/catalog.json         the 20 DB record shells
 *                                                       (seed input)
 *   public/illustrations/cv/*.svg                       picture stimuli
 *
 * about.de.json is translated by hand and is NOT written here; the script only
 * checks that it still has the same shape as about.sk.json.
 *
 * Usage: node scripts/port-conversation-content.mjs --from /path/to/evolvea_app [--check]
 *   --check  validate the source and compare it with the committed output; write nothing
 *
 * Then run: node scripts/validate-exercises.mjs && node scripts/build-seed-sql.mjs
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "content", "exercises", "conversation");
const OUT_ILL = join(ROOT, "public", "illustrations", "cv");

const args = process.argv.slice(2);
const fromIdx = args.indexOf("--from");
if (fromIdx < 0 || !args[fromIdx + 1]) {
  console.error("usage: node scripts/port-conversation-content.mjs --from /path/to/evolvea_app [--check]");
  process.exit(2);
}
const SRC = resolve(args[fromIdx + 1]);
const checkOnly = args.includes("--check");

const LANGS = ["sk", "en"];
/** Source fields kept in a bundle (the SPA's KEEP list without `id`, which becomes `n`; `slovakNote` is dropped). */
const KEEP = ["area", "title", "format", "ageMin", "ageMax", "time", "frameworks", "skills",
  "materials", "setup", "stimulusLabel", "stimulus", "questions", "wrapup", "research"];
/** Exercises whose stimulus is instructions / word lists for the parent only. */
const PARENT_ONLY = [4, 5, 11];
const TIERS = ["strong", "partial", "needs"];
const QTYPES = ["completion", "recall", "open", "wh", "distancing"];
const AREAS = ["stories", "logic", "sounds", "feelings", "thinking"];

/** area → exercise_domain enum (no migration, docs/REDESIGN.md §2.2) */
const AREA_DOMAIN = {
  stories: "narrative",
  logic: "vocabulary",
  sounds: "phonemic_awareness",
  feelings: "guided",
  thinking: "guided",
};

/**
 * Web privacy text (docs/REDESIGN.md §2.10, based on AKO-TO-FUNGUJE "Súkromie").
 * The app's own text says data never leaves the device, which is not true on the web.
 */
const WEB_PRIVACY = {
  sk:
    "O dieťati ukladáme len krstné meno, rok narodenia a avatar. Údaje sú uložené na serveroch v Európskej únii " +
    "a vidíte ich len vy a logopéd, s ktorým ste prepojení. Všetky údaje dieťaťa môžete kedykoľvek natrvalo vymazať v Profile. " +
    "Hlas dieťaťa nenahrávame, kým na to v Profile výslovne nedáte súhlas.",
  en:
    "We store only your child's first name, year of birth and avatar. The data is kept on servers in the European Union " +
    "and only you and the speech therapist you are linked with can see it. You can permanently delete all of your child's data " +
    "in Profile at any time. We never record your child's voice unless you explicitly allow it in Profile.",
};

/** Before-you-start guidance per stimulus kind (sk, from ui.sk.json) → parent_guide in the DB row. */
const BEFORE_START_KEY = { read: "detail.beforeStartBody", parent: "detail.beforeStartBody", pictures: "detail.beforeStartPictures" };
const REFLECTION_N = 5;

const errors = [];
const pad = (n) => String(n).padStart(2, "0");
const slugOf = (n) => `cv-${pad(n)}`;
const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));
const src = (...p) => join(SRC, ...p);

/* ---------------------------------------------------------------- cleaning */

function clean(s) {
  return typeof s === "string" ? s.replace(/\*\*/g, "").replace(/\r/g, "").trim() : s;
}
function deepClean(v) {
  if (Array.isArray(v)) return v.map(deepClean);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deepClean(x)]));
  return clean(v);
}

// Slovak typography (same rule as evolvea_app/scripts/build-content.mjs): a one-letter
// preposition/conjunction (a, i, k, o, s, u, v, z) must not end a line, and a number stays
// with the word after it ("10 minút"). Both get a no-break space; applied twice so runs like
// "a v lese" are fully bound. Line breaks are kept.
const NBSP = " ";
function nbspSk(s) {
  if (typeof s !== "string") return s;
  for (let i = 0; i < 2; i++) s = s.replace(/(^|[\s(„])([aikosuvzAIKOSUVZ])[^\S\n]+/g, `$1$2${NBSP}`);
  return s.replace(/(\d)[^\S\n](?=\p{L})/gu, `$1${NBSP}`);
}
function typographySk(ex) {
  for (const k of ["setup", "stimulusLabel", "stimulus", "materials", "wrapup"]) ex[k] = nbspSk(ex[k]);
  ex.questions = ex.questions.map((q) => ({
    ...q,
    text: nbspSk(q.text),
    purpose: nbspSk(q.purpose),
    answers: q.answers.map((a) => ({ ...a, quote: nbspSk(a.quote), why: nbspSk(a.why), next: nbspSk(a.next) })),
  }));
  return ex;
}
function typographySkAbout(a) {
  return {
    ...a,
    intro: nbspSk(a.intro),
    howItWorks: a.howItWorks.map((x) => ({ ...x, body: nbspSk(x.body) })),
    pillars: a.pillars.map((x) => ({ ...x, body: nbspSk(x.body) })),
    principles: a.principles.map(nbspSk),
    privacy: nbspSk(a.privacy),
    disclaimer: nbspSk(a.disclaimer),
  };
}

/* ---------------------------------------------------------------- source checks */

function shapeOf(ex) {
  return JSON.stringify({
    area: ex.area, ageMin: ex.ageMin, ageMax: ex.ageMax,
    f: ex.frameworks?.length, s: ex.skills?.length,
    q: ex.questions.map((q) => [q.type, q.answers.map((a) => a.tier).join(",")]),
  });
}

function validateExercise(ex, label) {
  for (const k of KEEP) {
    if (k === "materials") continue;
    if (ex[k] === undefined || ex[k] === "") errors.push(`${label}: missing ${k}`);
  }
  if (!AREAS.includes(ex.area)) errors.push(`${label}: bad area ${ex.area}`);
  ex.questions.forEach((q, i) => {
    if (!QTYPES.includes(q.type)) errors.push(`${label} Q${i + 1}: bad type ${q.type}`);
    if (!q.text) errors.push(`${label} Q${i + 1}: empty text`);
    if (!q.purpose) errors.push(`${label} Q${i + 1}: empty purpose`);
    if (q.answers.length !== 6) errors.push(`${label} Q${i + 1}: ${q.answers.length} answers`);
    q.answers.forEach((a, j) => {
      if (!TIERS.includes(a.tier)) errors.push(`${label} Q${i + 1}A${j + 1}: bad tier`);
      for (const f of ["quote", "why", "next"]) if (!a[f]) errors.push(`${label} Q${i + 1}A${j + 1}: empty ${f}`);
    });
  });
}

/* ---------------------------------------------------------------- pictures */

/** Resolves the picture manifest of exercise n for one language; collects the files to copy. */
function pictures(n, lang, toCopy) {
  const p = src("public", "illustrations", `ex${pad(n)}.json`);
  if (!existsSync(p)) return undefined;
  const m = readJson(p);
  return m.panels.map((panel, i) => {
    const file = panel.file ?? panel.files?.[lang] ?? panel.files?.en;
    const abs = file ? src("public", "illustrations", file) : null;
    if (!abs || !existsSync(abs)) errors.push(`ex${pad(n)}.json panel ${i + 1}: file missing for ${lang}`);
    else toCopy.add(file);
    const alt = clean(panel.alt?.[lang] ?? panel.alt?.en ?? "");
    if (!alt) errors.push(`ex${pad(n)}.json panel ${i + 1}: empty alt for ${lang}`);
    return { src: `/illustrations/cv/${file}`, alt: lang === "sk" ? nbspSk(alt) : alt };
  });
}

/* ---------------------------------------------------------------- catalog (DB row shells) */

/** "10–15 min" → ceil of the midpoint (13). */
function durationOf(time) {
  const m = /(\d+)\s*[–-]\s*(\d+)/.exec(time);
  if (!m) {
    const one = /(\d+)/.exec(time);
    return one ? Number(one[1]) : 10;
  }
  return Math.ceil((Number(m[1]) + Number(m[2])) / 2);
}

const difficultyOf = (ageMin) => (ageMin <= 6 ? 1 : ageMin <= 8 ? 2 : 3);

/** "Porozumenie príbehu" → "porozumenie príbehu" (list items inside a sentence) */
const lowerFirst = (s) => s.charAt(0).toLocaleLowerCase("sk") + s.slice(1);

/** "a, b a c"; items that contain "a" themselves are separated by semicolons so the list stays unambiguous */
function joinSk(items) {
  if (items.length <= 1) return items.join("");
  if (items.some((s) => /\sa\s/.test(s))) return items.join("; ");
  return `${items.slice(0, -1).join(", ")} a ${items[items.length - 1]}`;
}

const NO_MATERIALS = /^\s*(žiadne|none|nothing|no materials needed)\.?\s*$/i;
const withStop = (s) => (/[.!?…]$/.test(s) ? s : `${s}.`);

function catalogRecord(sk, ui) {
  const n = sk.n;
  const skills = sk.skills.slice(0, 3).map((s) => lowerFirst(s.replace(/ /g, " ")));
  const summary = `${sk.format}. Rozvíja: ${joinSk(skills)}.`;
  const materials = sk.materials.replace(/ /g, " ").trim();
  const before =
    n === REFLECTION_N ? ui["detail.beforeStartReflection"] : ui[BEFORE_START_KEY[sk.stimulusKind]];
  const parentGuide = `Pomôcky: ${NO_MATERIALS.test(materials) || !materials ? "žiadne." : withStop(lowerFirst(materials))} ${before}`;
  return {
    slug: sk.slug,
    domain: AREA_DOMAIN[sk.area],
    modality: "guided",
    title: sk.title,
    summary,
    parent_guide: parentGuide,
    difficulty: difficultyOf(sk.ageMin),
    age_min: sk.ageMin,
    age_max: sk.ageMax,
    duration_minutes: durationOf(sk.time),
    content: {
      type: "conversation",
      slug: sk.slug,
      area: sk.area,
      stimulusKind: sk.stimulusKind,
      questionCount: sk.questions.length,
      pictureCount: sk.pictures?.length ?? 0,
    },
  };
}

/* ---------------------------------------------------------------- build */

const source = readJson(src("content", "exercises.en.json"));
const uiSk = readJson(src("content", "ui.sk.json"));
if (!Array.isArray(source.exercises) || source.exercises.length !== 20)
  errors.push(`exercises.en.json: expected 20 exercises, got ${source.exercises?.length}`);

const toCopy = new Set();
const bundles = { sk: [], en: [] };

source.exercises.forEach((enRaw, i) => {
  const n = i + 1;
  if (enRaw.id !== n) errors.push(`exercises.en.json[${i}]: id ${enRaw.id}, expected ${n}`);
  for (const lang of LANGS) {
    let raw = enRaw;
    if (lang !== "en") {
      const p = src("content", lang, `ex${pad(n)}.json`);
      if (!existsSync(p)) {
        errors.push(`content/${lang}/ex${pad(n)}.json missing`);
        continue;
      }
      raw = readJson(p);
      if (shapeOf(raw) !== shapeOf(enRaw)) errors.push(`content/${lang}/ex${pad(n)}.json: structure differs from en`);
    }
    const kept = Object.fromEntries(KEEP.map((k) => [k, deepClean(raw[k] ?? (k === "materials" ? "" : raw[k]))]));
    validateExercise(kept, `${lang}/ex${pad(n)}`);
    if (lang === "sk") typographySk(kept);
    const pics = pictures(n, lang, toCopy);
    const ex = {
      slug: slugOf(n),
      n,
      lang,
      ...kept,
      stimulusKind: pics ? "pictures" : PARENT_ONLY.includes(n) ? "parent" : "read",
    };
    if (pics) ex.pictures = pics;
    bundles[lang].push(ex);
  }
});

const about = {};
for (const lang of LANGS) {
  const a = deepClean(readJson(src("content", `about.${lang}.json`)));
  for (const k of ["intro", "howItWorks", "pillars", "principles", "references", "privacy", "disclaimer"])
    if (a[k] === undefined) errors.push(`about.${lang}.json: missing ${k}`);
  a.privacy = WEB_PRIVACY[lang];
  about[lang] = lang === "sk" ? typographySkAbout(a) : a;
}

const catalog = bundles.sk.map((sk) => catalogRecord(sk, uiSk));
for (const k of ["detail.beforeStartBody", "detail.beforeStartPictures", "detail.beforeStartReflection"])
  if (!uiSk[k]) errors.push(`ui.sk.json: missing ${k}`);

/* about.de.json is hand-translated: it must keep the shape of about.sk.json */
const aboutShape = (a) =>
  JSON.stringify({
    keys: Object.keys(a).sort(),
    how: a.howItWorks?.length,
    pillars: a.pillars?.map((p) => p.refs.join(",")),
    principles: a.principles?.length,
    references: a.references?.length,
  });
const dePath = join(OUT, "about.de.json");
if (existsSync(dePath) && aboutShape(readJson(dePath)) !== aboutShape(about.sk))
  errors.push("about.de.json: shape differs from about.sk.json (update the translation)");

if (errors.length) {
  for (const e of errors) console.error("error:", e);
  console.error(`port: ${errors.length} error(s), nothing written`);
  process.exit(1);
}

/* ---------------------------------------------------------------- write / compare */

const json = (v) => `${JSON.stringify(v, null, 2)}\n`;
const files = new Map();
for (const lang of LANGS) {
  for (const ex of bundles[lang]) files.set(join(OUT, lang, `${ex.slug}.json`), json(ex));
  files.set(join(OUT, `about.${lang}.json`), json(about[lang]));
}
files.set(join(OUT, "catalog.json"), json(catalog));

if (checkOnly) {
  const stale = [...files].filter(([p, body]) => !existsSync(p) || readFileSync(p, "utf8") !== body);
  const svgStale = [...toCopy].filter(
    (f) =>
      !existsSync(join(OUT_ILL, f)) ||
      !readFileSync(join(OUT_ILL, f)).equals(readFileSync(src("public", "illustrations", f))),
  );
  for (const [p] of stale) console.error("stale:", p.slice(ROOT.length + 1));
  for (const f of svgStale) console.error("stale:", `public/illustrations/cv/${f}`);
  if (stale.length || svgStale.length) process.exit(1);
  console.log(`port check ok: ${files.size} files and ${toCopy.size} illustrations are up to date`);
  process.exit(0);
}

for (const lang of LANGS) {
  rmSync(join(OUT, lang), { recursive: true, force: true });
  mkdirSync(join(OUT, lang), { recursive: true });
}
for (const [p, body] of files) writeFileSync(p, body);

rmSync(OUT_ILL, { recursive: true, force: true });
mkdirSync(OUT_ILL, { recursive: true });
for (const f of [...toCopy].sort()) copyFileSync(src("public", "illustrations", f), join(OUT_ILL, f));

const qs = bundles.sk.reduce((s, e) => s + e.questions.length, 0);
console.log(
  `ported ${bundles.sk.length} exercises (${qs} questions) × ${LANGS.length} languages, ` +
    `${readdirSync(OUT_ILL).length} illustrations, catalog.json, about.{${LANGS.join(",")}}.json`,
);
