import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { IntlMessageFormat } from "intl-messageformat";
import {
  DEFAULT_TEXT_SCALE,
  TEXT_SCALES,
  TEXT_SCALE_COOKIE,
  parseTextScale,
  textScaleCookie,
  textScaleIndex,
  textScaleName,
} from "../lib/ui/textScale";
import { MESSAGE_NAMESPACES, mergeMessages } from "../lib/ui/messages";
import { activeTabIndex, isUnder } from "../lib/ui/nav";
import { initialOf } from "../components/ds/Avatar";

/* ------------------------------------------------------------------ text scale */

test("textScale: parse accepts only the three steps", () => {
  assert.equal(parseTextScale("1"), 1);
  assert.equal(parseTextScale("1.12"), 1.12);
  assert.equal(parseTextScale("1.24"), 1.24);
  assert.equal(parseTextScale("0.9"), DEFAULT_TEXT_SCALE); // an old four-step cookie falls back to the standard size
  assert.equal(parseTextScale(undefined), DEFAULT_TEXT_SCALE);
  assert.equal(parseTextScale(""), DEFAULT_TEXT_SCALE);
  assert.equal(parseTextScale("2"), DEFAULT_TEXT_SCALE);
  assert.equal(parseTextScale("abc"), DEFAULT_TEXT_SCALE);
  assert.equal(parseTextScale("1;--x:red"), DEFAULT_TEXT_SCALE);
});

test("textScale: nearest step index and names", () => {
  assert.equal(textScaleIndex(1), 0);
  assert.equal(textScaleIndex(1.2), 2);
  assert.equal(textScaleIndex(5), TEXT_SCALES.length - 1);
  assert.equal(textScaleName(1), "normal");
  assert.equal(textScaleName(1.24), "xlarge");
});

test("textScale: cookie string", () => {
  const c = textScaleCookie(1.12);
  assert.ok(c.startsWith(`${TEXT_SCALE_COOKIE}=1.12;`));
  assert.match(c, /path=\//);
  assert.match(c, /samesite=lax/);
});

/* ------------------------------------------------------------------ message merge */

test("mergeMessages: adds namespaces, skips missing ones", () => {
  const out = mergeMessages({ common: { a: "A" } }, { ev: { b: "B" }, evPlayer: undefined });
  assert.deepEqual(out, { common: { a: "A" }, ev: { b: "B" } });
});

test("mergeMessages: a namespace may not replace a base key", () => {
  assert.throws(() => mergeMessages({ player: {} }, { player: { x: "y" } }), /collides/);
});

test("message namespaces never collide with the base files", () => {
  for (const locale of ["sk", "en", "de"]) {
    const base = JSON.parse(readFileSync(join(__dirname, "..", "messages", `${locale}.json`), "utf8"));
    for (const ns of MESSAGE_NAMESPACES) assert.ok(!(ns in base), `${ns} is a top-level key of ${locale}.json`);
  }
});

/* ------------------------------------------------------------------ ev messages */

type Tree = { [k: string]: string | Tree };
function flat(obj: Tree, prefix = "", out = new Map<string, string>()) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "string") out.set(key, v);
    else flat(v, key, out);
  }
  return out;
}

const MSG = join(__dirname, "..", "messages");
const namespaceDirs = readdirSync(MSG).filter((d) => statSync(join(MSG, d)).isDirectory());

test("every namespace message is valid ICU and formats in its locale", () => {
  const base: Record<string, string | number> = { n: 3, total: 8, min: 6, max: 8, date: "28. 11.", title: "T", next: "N", size: "Väčší",
    questions: "6 otázok", strong: 3, partial: 2, needs: 1, refs: "1, 2", version: "2.0.0", list: "x", value: "7 rokov", materials: "M", count: 2 };
  // Every argument a message names gets a value: known names a realistic one, any other name a number
  // (numbers satisfy plain, plural and select arguments alike), so a new placeholder never needs a test edit.
  const sampleFor = (msg: string) => {
    const out: Record<string, string | number> = { ...base };
    for (const m of msg.matchAll(/\{\s*([A-Za-z_]\w*)\s*[,}]/g)) if (!(m[1] in out)) out[m[1]] = 4;
    return out;
  };
  for (const ns of namespaceDirs) {
    for (const locale of ["sk", "en", "de"]) {
      let tree: Tree;
      try {
        tree = JSON.parse(readFileSync(join(MSG, ns, `${locale}.json`), "utf8"));
      } catch {
        continue; // check-messages.mjs reports missing files
      }
      for (const [key, msg] of flat(tree)) {
        let out = "";
        assert.doesNotThrow(() => {
          out = String(new IntlMessageFormat(msg, locale).format(sampleFor(msg)));
        }, `${ns}/${locale}: ${key}`);
        assert.ok(!/\{\s*\w+\s*\}/.test(out), `${ns}/${locale}: ${key} left a placeholder: ${out}`);
      }
    }
  }
});

test("ev: Slovak plurals use one / few / other", () => {
  const sk = flat(JSON.parse(readFileSync(join(MSG, "ev", "sk.json"), "utf8")));
  const q = sk.get("count.questions")!;
  const fmt = (n: number) => new IntlMessageFormat(q, "sk").format({ n });
  assert.equal(fmt(1), "1 otázka");
  assert.equal(fmt(3), "3 otázky");
  assert.equal(fmt(6), "6 otázok");
  assert.equal(new IntlMessageFormat(sk.get("nav.unread")!, "sk").format({ n: 2 }), "2 nové správy");
});

test("ev: no device-only privacy or PWA strings were ported", () => {
  for (const locale of ["sk", "en", "de"]) {
    const keys = [...flat(JSON.parse(readFileSync(join(MSG, "ev", `${locale}.json`), "utf8"))).keys()];
    for (const k of keys) {
      assert.ok(!/^(privacy|onboarding|install)\./.test(k), `${locale}: ${k}`);
      assert.ok(!/^(settings\.reset|progress\.delete|toast\.(offlineReady|update))/.test(k), `${locale}: ${k}`);
    }
  }
});

/* ------------------------------------------------------------------ nav + avatar */

test("nav: longest prefix wins, siblings do not match", () => {
  const tabs = [
    { href: "/app", activeFor: ["/app/plan"] },
    { href: "/app/progress" },
    { href: "/app/profile" },
  ];
  assert.equal(activeTabIndex(tabs, "/app"), 0);
  assert.equal(activeTabIndex(tabs, "/app/plan"), 0);
  assert.equal(activeTabIndex(tabs, "/app/conversation/cv-06"), 0);
  assert.equal(activeTabIndex(tabs, "/app/progress"), 1);
  assert.equal(activeTabIndex(tabs, "/app/profile/about"), 2);
  // the therapist thread lives under Profil (there is no Správy tab)
  assert.equal(activeTabIndex(tabs, "/app/profile/messages"), 2);
  assert.equal(activeTabIndex(tabs, "/therapist"), -1);
  assert.equal(isUnder("/application", "/app"), false);
});

test("avatar: initial skips titles and handles diacritics", () => {
  assert.equal(initialOf("Mgr. Katarína Novotná"), "K");
  assert.equal(initialOf("PhDr. Ľubica"), "Ľ");
  assert.equal(initialOf("štefan"), "Š");
  assert.equal(initialOf("  "), "?");
});
