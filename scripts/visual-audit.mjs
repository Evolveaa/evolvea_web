#!/usr/bin/env node
/**
 * Visual audit: screenshot every screen of the redesigned web in light and dark
 * at phone (390), tablet (768) and desktop (1280) widths.
 *
 *   BASE_URL=http://localhost:3100 SHOTS=./audit-shots node scripts/visual-audit.mjs
 *
 * Env: BASE_URL, SHOTS, E2E_PARENT, E2E_THERAPIST, E2E_PASSWORD (as in e2e-smoke.mjs),
 *      AUDIT_WIDTHS (default "390,768,1280"), AUDIT_THEMES (default "light,dark").
 *
 * Read-only: nothing is saved. Never throws on a single screen; every problem is
 * collected and printed at the end:
 *   - console errors, page errors and hydration warnings,
 *   - horizontal overflow (the document wider than the viewport),
 *   - next-intl missing-message placeholders in the rendered text.
 * Exit code 1 when any problem was found.
 */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = (process.env.BASE_URL ?? "http://localhost:3100").replace(/\/$/, "");
const SHOTS = process.env.SHOTS ?? "./audit-shots";
const PASSWORD = process.env.E2E_PASSWORD;
if (!PASSWORD) {
  console.error("Set E2E_PASSWORD (the demo accounts' password is not stored in the repo).");
  process.exit(2);
}
const PARENT = process.env.E2E_PARENT ?? "stuodstrelovaci+test@gmail.com";
const THERAPIST = process.env.E2E_THERAPIST ?? "stuodstrelovaci+logoped@gmail.com";
// Set EVOLVEA_BILLING=on here only when the server under test runs with billing on;
// otherwise the checkout and referrals pages redirect and are skipped.
const BILLING_ON = process.env.EVOLVEA_BILLING === "on";
const WIDTHS = (process.env.AUDIT_WIDTHS ?? "390,768,1280").split(",").map(Number);
const THEMES = (process.env.AUDIT_THEMES ?? "light,dark").split(",");
mkdirSync(SHOTS, { recursive: true });

const problems = [];
let n = 0;

async function launch() {
  try {
    return await chromium.launch({ channel: "chrome" });
  } catch {
    return chromium.launch();
  }
}
const browser = await launch();

async function context(width, theme) {
  const phone = width < 700;
  const ctx = await browser.newContext({
    viewport: { width, height: phone ? 844 : 900 },
    deviceScaleFactor: phone ? 2 : 1,
    isMobile: phone,
    hasTouch: phone,
    colorScheme: theme,
    reducedMotion: "reduce",
    locale: "sk-SK",
  });
  await ctx.addInitScript((t) => {
    try {
      localStorage.setItem("theme", t);
    } catch {}
  }, theme);
  await ctx.addCookies([{ name: "NEXT_LOCALE", value: "sk", url: BASE }]);
  return ctx;
}

async function login(ctx, email) {
  const page = await ctx.newPage();
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.fill("#email", email);
  await page.fill("#password", PASSWORD);
  await Promise.all([
    page.waitForURL((u) => /^\/(app|therapist)(\/|$)/.test(u.pathname), { timeout: 60_000 }),
    page.press("#password", "Enter"),
  ]);
  return page;
}

/** Open a path (optionally run `act`), check it and take a full-page screenshot. */
async function audit(page, name, path, tag, act) {
  n += 1;
  const issues = [];
  const onErr = (e) => issues.push(`pageerror ${e.message}`);
  const onConsole = (m) => {
    const text = m.text();
    if (/Failed to load resource/.test(text)) return;
    if (m.type() === "error" || /hydrat/i.test(text)) issues.push(`${m.type()} ${text.slice(0, 160)}`);
  };
  page.on("pageerror", onErr);
  page.on("console", onConsole);
  try {
    if (path) await page.goto(`${BASE}${path}`, { waitUntil: "networkidle", timeout: 120_000 });
    if (act) await act(page);
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => {
      const d = document.documentElement;
      const over = [];
      if (d.scrollWidth > d.clientWidth + 1) {
        for (const el of document.querySelectorAll("body *")) {
          const b = el.getBoundingClientRect();
          if (b.right > d.clientWidth + 1 && b.width > 0) over.push(`${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]}`);
        }
      }
      const text = document.body.innerText;
      const missing = text.match(/\b(?:ev|evParent|evPlayer|evLegacy|evTherapist|evAuth|therapist|player|parent|common|domains)\.[a-zA-Z]+\.[\w.]+/g) ?? [];
      return { overflow: d.scrollWidth - d.clientWidth, over: [...new Set(over)].slice(0, 4), missing: [...new Set(missing)].slice(0, 4) };
    });
    if (r.overflow > 1) issues.push(`overflow ${r.overflow}px: ${r.over.join(", ")}`);
    if (r.missing.length) issues.push(`missing messages: ${r.missing.join(", ")}`);
    const file = `${SHOTS}/${String(n).padStart(3, "0")}-${name}__${tag}.png`;
    await page.screenshot({ path: file, fullPage: true });
  } catch (e) {
    issues.push(`failed: ${String(e.message).split("\n")[0]}`);
  } finally {
    page.off("pageerror", onErr);
    page.off("console", onConsole);
  }
  for (const i of issues) problems.push(`${name} [${tag}] ${i}`);
  console.log(`${issues.length ? "✗" : "✓"} ${name} [${tag}]${issues.length ? `  ${issues.join(" | ")}` : ""}`);
}

const firstHref = (page, prefix, exact) =>
  page
    .locator(`a[href^="${prefix}"]`)
    .evaluateAll((as, re) => as.map((a) => a.getAttribute("href")).find((h) => (re ? new RegExp(re).test(h) : true)) ?? null, exact ?? null);

for (const width of WIDTHS) {
  for (const theme of THEMES) {
    const tag = `${width}-${theme}`;
    console.log(`\n=== ${tag} ===`);

    /* public */
    {
      const ctx = await context(width, theme);
      const page = await ctx.newPage();
      await audit(page, "landing", "/", tag);
      for (const p of ["login", "register", "forgot-password", "reset-password"]) await audit(page, p, `/${p}`, tag);
      await audit(page, "not-found", "/stranka-ktora-neexistuje", tag);
      await ctx.close();
    }

    /* parent */
    {
      const ctx = await context(width, theme);
      const page = await login(ctx, PARENT);
      await audit(page, "parent-home", "/app", tag);
      await audit(page, "parent-age-sheet", null, tag, async (p) => {
        await p.getByRole("button", { name: /^Vek/ }).first().click();
        await p.getByRole("dialog").waitFor();
      });
      await audit(page, "parent-plan", "/app/plan", tag);
      await audit(page, "parent-progress", "/app/progress", tag);
      await audit(page, "parent-progress-sheet", null, tag, async (p) => {
        await p.locator("main button:has(.tier-bar), main a:has(.tier-bar)").first().click({ timeout: 4000 });
        await p.getByRole("dialog").waitFor();
      });
      await audit(page, "parent-messages", "/app/profile/messages", tag);
      await audit(page, "parent-profile", "/app/profile", tag);
      await audit(page, "parent-about", "/app/profile/about", tag);
      if (BILLING_ON) await audit(page, "parent-checkout", "/app/checkout", tag);
      await audit(page, "cv-detail", "/app/conversation/cv-06", tag);
      await audit(page, "cv-intro", "/app/play/cv-06?restart=1", tag);
      await audit(page, "cv-pictures", null, tag, async (p) => {
        await p.keyboard.press("Enter");
      });
      await audit(page, "cv-question", null, tag, async (p) => {
        for (let i = 0; i < 8 && !(await p.locator(".cvp-top__step").innerText()).startsWith("Otázka"); i++) {
          await p.keyboard.press("Enter");
          await p.waitForTimeout(200);
        }
        await p.locator(".cvp-ans__row").nth(2).click(); // pick a model answer
      });
      await audit(page, "cv-exit-dialog", null, tag, async (p) => {
        await p.getByRole("button", { name: "Zavrieť cvičenie" }).click();
        await p.getByRole("alertdialog").waitFor();
      });
      // leave the draft behind cleanly (Zahodiť rozpracované)
      await page.getByRole("button", { name: /Zahodiť/ }).click().catch(() => {});
      await page.goto(`${BASE}/app/plan`, { waitUntil: "networkidle" });
      for (const href of await page.locator('a[href^="/app/exercise/"]').evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")))])) {
        await page.goto(`${BASE}${href}`, { waitUntil: "networkidle" });
        if (await page.locator(".cvp").count()) continue;
        await audit(page, "legacy-intro", null, tag);
        await audit(page, "legacy-strategy", null, tag, async (p) => {
          await p.getByRole("button", { name: "Začať", exact: true }).click();
        });
        await audit(page, "legacy-play", null, tag, async (p) => {
          if (await p.locator(".lp-choices button").count()) await p.locator(".lp-choices button").first().click();
          await p.locator(".lp-stage").waitFor({ timeout: 5000 });
        });
        await audit(page, "legacy-quit-dialog", null, tag, async (p) => {
          await p.getByRole("button", { name: "Zavrieť cvičenie" }).click();
          await p.getByRole("alertdialog").waitFor();
        });
        break;
      }
      await ctx.close();
    }

    /* therapist */
    {
      const ctx = await context(width, theme);
      const page = await login(ctx, THERAPIST);
      await audit(page, "therapist-dashboard", "/therapist", tag);
      const family = await firstHref(page, "/therapist/families/", "^/therapist/families/[^/]+$");
      if (family) {
        await audit(page, "therapist-family", family, tag, async (p) => {
          const conv = p.locator("details.tp-sess:has(.tier-bar) summary").first();
          if (await conv.count()) await conv.click();
        });
        await audit(page, "therapist-plan-builder", `${family}/plan`, tag);
        await audit(page, "therapist-report", `${family}/report`, tag);
      }
      await audit(page, "therapist-library", "/therapist/library", tag);
      const preview = await firstHref(page, "/therapist/preview/");
      if (preview) await audit(page, "therapist-preview", preview, tag);
      for (const p of BILLING_ON ? ["library/new", "invites", "referrals"] : ["library/new", "invites"]) await audit(page, `therapist-${p.replace("/", "-")}`, `/therapist/${p}`, tag);
      await ctx.close();
    }
  }
}

await browser.close();
console.log(`\nDONE — ${n} screenshots in ${SHOTS}`);
if (problems.length) {
  console.log(`\n${problems.length} PROBLEMS:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log("no problems");
