#!/usr/bin/env node
/**
 * Fails when a class defined by the design system (styles/ds/**) is also
 * defined by the legacy stylesheets (app/globals.css, styles/app.css,
 * styles/report.css). The DS is scoped under `.ev` with `:where()`, so a shared
 * class name would let legacy rules style DS markup (and the other way round).
 * Exempt: styles/ds/legacy-bridge.css (it restyles the legacy task classes on
 * purpose) and the short INTENDED list below.
 *
 * usage: node scripts/check-css-collisions.mjs [--list]
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LEGACY = ["app/globals.css", "styles/app.css", "styles/report.css"];
const DS_DIR = join(ROOT, "styles/ds");

function walk(dir) {
  let out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out = out.concat(walk(p));
    else if (name.endsWith(".css")) out.push(p);
  }
  return out;
}

/**
 * Class names used in selectors (not in declarations). Works with native
 * nesting: every chunk of text that ends in `{` is a selector or an at-rule
 * prelude; declarations end in `;` or `}`.
 */
export function selectorClasses(css) {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const classes = new Set();
  let buf = "";
  for (const ch of src) {
    if (ch === "{") {
      const prelude = buf.trim();
      buf = "";
      if (!prelude || prelude.startsWith("@")) continue;
      // drop attribute selectors and strings so values inside them are not read as classes
      const sel = prelude.replace(/\[[^\]]*\]/g, "").replace(/"[^"]*"|'[^']*'/g, "");
      for (const m of sel.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) classes.add(m[1]);
    } else if (ch === ";" || ch === "}") {
      buf = "";
    } else {
      buf += ch;
    }
  }
  return classes;
}

const legacy = new Map(); // class -> files
for (const f of LEGACY) {
  let css;
  try {
    css = readFileSync(join(ROOT, f), "utf8");
  } catch {
    continue;
  }
  for (const c of selectorClasses(css)) legacy.set(c, [...(legacy.get(c) ?? []), f]);
}
// `.ev` is the DS root itself: legacy rules may scope themselves to it with `:where(.ev)`
// (styles/app.css does, so it can never restyle the landing), which is not a collision.
legacy.delete("ev");

let dsFiles = [];
try {
  dsFiles = walk(DS_DIR);
} catch {
  console.log("styles/ds does not exist yet — nothing to check.");
  process.exit(0);
}

// deliberate overrides of a legacy class from a DS screen file (two-class selectors there)
const INTENDED = new Set(["report-stats"]);

const hits = [];
let total = 0;
const all = new Set();
for (const f of dsFiles) {
  const set = selectorClasses(readFileSync(f, "utf8"));
  // the bridge exists to restyle the legacy task classes inside the DS player: sharing names is its job
  const bridge = relative(ROOT, f) === "styles/ds/legacy-bridge.css";
  for (const c of set) {
    all.add(c);
    if (bridge || INTENDED.has(c)) continue;
    if (legacy.has(c)) hits.push(`  .${c}  (${relative(ROOT, f)} ↔ ${legacy.get(c).join(", ")})`);
  }
}
total = all.size;

if (process.argv.includes("--list")) console.log([...all].sort().join("\n"));
console.log(`DS classes: ${total} in ${dsFiles.length} files · legacy classes: ${legacy.size}`);
if (hits.length) {
  console.log(`COLLISIONS (${hits.length}):\n${hits.join("\n")}`);
  process.exit(1);
}
console.log("no collisions");
