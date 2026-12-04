#!/usr/bin/env node
/**
 * Verifies that en and de mirror sk key-for-key (sk is the source of truth)
 * and that ICU placeholders match — for the base files messages/{sk,en,de}.json
 * and for every namespace directory messages/<ns>/{sk,en,de}.json
 * (docs/REDESIGN.md §4.7). Also fails when a namespace name equals a base
 * top-level key (i18n/request.ts merges namespaces as `{ ...base, [ns]: file }`)
 * and when an ICU plural in sk lacks the `few` form Slovak needs.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "messages");
const LOCALES = ["sk", "en", "de"];

function flat(obj, prefix = "", out = new Map()) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "object" && v !== null) flat(v, key, out);
    else out.set(key, String(v));
  }
  return out;
}

// Real ICU arguments only: `{name}` or `{name, plural…}` — not branch bodies
// like `{Začnite dnes}` where the word is followed by more text.
// A one-word branch body (`one {rozhovor}`) is not an argument either: it follows a
// plural/select category, and the categories differ between languages (sk has `few`).
const placeholders = (s) =>
  [...new Set([...s.matchAll(/(?<!\b(?:zero|one|two|few|many|other|=\d+)\s*)\{(\w+)\s*[,}]/g)].map((m) => m[1]))]
    .sort()
    .join(",");

let failed = false;

/** Compare one set: `label` for output, `load(locale)` returns parsed JSON or throws. */
function checkSet(label, load) {
  let sk;
  try {
    sk = flat(load("sk"));
  } catch (e) {
    failed = true;
    console.log(`── ${label}: cannot read sk (${e.message})\n`);
    return null;
  }
  const fewMissing = [...sk.entries()]
    .filter(([, v]) => /,\s*plural\s*,/.test(v) && /\bone\s*\{/.test(v) && !/\bfew\s*\{/.test(v))
    .map(([k]) => k);
  if (fewMissing.length) {
    failed = true;
    console.log(`── ${label}/sk ──\nSK PLURAL WITHOUT "few" (${fewMissing.length}):\n  ${fewMissing.join("\n  ")}\n`);
  }
  for (const locale of LOCALES.filter((l) => l !== "sk")) {
    let other;
    try {
      other = flat(load(locale));
    } catch (e) {
      failed = true;
      console.log(`── ${label}/${locale} ──\nMISSING FILE or invalid JSON (${e.message})\n`);
      continue;
    }
    const missing = [...sk.keys()].filter((k) => !other.has(k));
    const extra = [...other.keys()].filter((k) => !sk.has(k));
    const phMismatch = [...sk.keys()].filter(
      (k) => other.has(k) && placeholders(sk.get(k)) !== placeholders(other.get(k)),
    );
    const untranslated = [...sk.keys()].filter(
      (k) => other.has(k) && other.get(k) === sk.get(k) && sk.get(k).length > 25,
    );

    console.log(`── ${label}/${locale} ──`);
    console.log(`keys: ${other.size} (sk: ${sk.size})`);
    if (missing.length) {
      failed = true;
      console.log(`MISSING (${missing.length}):\n  ${missing.join("\n  ")}`);
    }
    if (extra.length) {
      failed = true;
      console.log(`EXTRA (${extra.length}):\n  ${extra.join("\n  ")}`);
    }
    if (phMismatch.length) {
      failed = true;
      console.log(`PLACEHOLDER MISMATCH (${phMismatch.length}):\n  ${phMismatch.join("\n  ")}`);
    }
    if (untranslated.length)
      console.log(`suspiciously identical to sk (check):\n  ${untranslated.join("\n  ")}`);
    console.log();
  }
  return sk;
}

/* ---- base files (the existing check; frozen until P8) ---- */
const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));
checkSet("messages", (l) => readJson(join(DIR, `${l}.json`)));
const baseTop = new Set(Object.keys(readJson(join(DIR, "sk.json"))));

/* ---- namespace directories ---- */
const namespaces = readdirSync(DIR).filter((n) => statSync(join(DIR, n)).isDirectory()).sort();
for (const ns of namespaces) {
  if (baseTop.has(ns)) {
    failed = true;
    console.log(`── messages/${ns} ──\nNAMESPACE COLLIDES with a top-level key of messages/sk.json\n`);
  }
  if (!existsSync(join(DIR, ns, "sk.json"))) {
    failed = true;
    console.log(`── messages/${ns} ──\nMISSING sk.json (sk is the source of truth)\n`);
    continue;
  }
  checkSet(`messages/${ns}`, (l) => readJson(join(DIR, ns, `${l}.json`)));
}

console.log(failed ? "check-messages: FAILED" : `check-messages: OK (base + ${namespaces.length} namespace${namespaces.length === 1 ? "" : "s"})`);
process.exit(failed ? 1 : 0);
