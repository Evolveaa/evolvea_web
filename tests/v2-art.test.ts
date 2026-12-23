import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { COVER_MARKS, METHOD_ART, SPOT_ART, STATE_ART } from "../lib/v2/art-files";
import { ICON_FILES, ICONS, avatarInner } from "../lib/v2/art";
import { AREA_KEYS } from "../lib/v2/areas";

const ROOT = join(__dirname, "..");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

test("v2 art: files, generated module and exports are in sync and follow the ASSETS rules", () => {
  // gen-v2-art.mjs --check fails on a stale file, a missing/duplicate .f, a .f without fill + stroke="none", ids, > 6 KB
  execFileSync("node", ["--no-warnings", "scripts/gen-v2-art.mjs", "--check"], { cwd: ROOT, stdio: "pipe" });
});

test("v2 art: every drawing is reachable from a component", () => {
  assert.deepEqual(Object.keys(COVER_MARKS), Array.from({ length: 40 }, (_, i) => `cv-${String(i + 1).padStart(2, "0")}`));
  for (const cv of Object.keys(COVER_MARKS)) assert.ok(existsSync(join(ROOT, `public/illustrations/v2/scene/${cv}.svg`)), `scene ${cv}`);
  for (const a of AREA_KEYS) assert.ok(SPOT_ART[a], `spot ${a}`);
  assert.equal(Object.keys(STATE_ART).length, 6);
  assert.equal(Object.keys(METHOD_ART).length, 7);
});

test("v2 art: icon files are exports of ICONS (stroke 1.6, one source)", () => {
  for (const [file, icon] of Object.entries(ICON_FILES)) {
    const svg = read(`public/illustrations/v2/icon/${file}.svg`);
    assert.ok(svg.includes('stroke-width="1.6"'), file);
    assert.ok(svg.includes(ICONS[icon]), file);
  }
  assert.ok(ICONS.shapes.includes("stroke-dasharray"), "logic = sorting shapes with the dashed circle");
});

test("v2 art: avatars keep the spark top-right and carry no tuft", () => {
  for (let v = 0; v < 6; v++) {
    const m = /<circle cx="(\d+)" cy="(\d+)" r="6" fill="#F4C25A"\/>/.exec(avatarInner(v));
    assert.ok(m && Number(m[1]) > 60 && Number(m[2]) < 40, `variant ${v}`);
    assert.ok(!read(`public/illustrations/v2/avatar/a${v + 1}.svg`).includes("scale(.2)"), `a${v + 1} has no tuft`);
  }
});

/* ---- colour tokens ---- */
const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test("v2 tokens: area marks keep 3:1 on --card in both themes (week-strip dots sit on --card)", () => {
  const css = read("styles/ds/tokens.css");
  const block = (start: string) => {
    const a = css.indexOf(start);
    return css.slice(a, css.indexOf("\n}", a));
  };
  for (const [name, start] of [["light", ".ev.ev-v2 {"], ["dark", '[data-theme="dark"] .ev.ev-v2 {']] as const) {
    const b = block(start);
    const card = /--card:\s*(#[0-9a-f]{6})/i.exec(b)![1];
    for (const area of AREA_KEYS) {
      const mark = new RegExp(`--${area}-mark:\\s*(#[0-9a-f]{6})`, "i").exec(b)?.[1];
      if (!mark) continue; // light block defines them in the same rule
      assert.ok(contrast(mark, card) >= 3, `${name} ${area}-mark on card ${contrast(mark, card).toFixed(2)}`);
    }
  }
  assert.match(read("styles/ds/v2.css"), /\.v2-day__col \{[^}]*background: var\(--card\)/);
});

test("v2 tokens: no v2 name shadows a legacy global (--cream, --ink-line) and v2 colours are opt-in", () => {
  const css = read("styles/ds/tokens.css");
  assert.ok(!/--cream:/.test(css));
  assert.ok(!/--ink-line:/.test(css));
  const v2Start = css.indexOf(".ev.ev-v2 {");
  assert.ok(v2Start > 0);
  assert.ok(!/--paper:/.test(css.slice(0, v2Start)), "v2 palette lives only under .ev.ev-v2");
  const v2css = read("styles/ds/v2.css");
  assert.ok(!/^\.ev \.(ds-btn|sheet)/m.test(v2css), "DS restyle is scoped to .ev.ev-v2");
});
