#!/usr/bin/env node
/**
 * Click-through smoke test of the redesigned web against a running server.
 *
 *   BASE_URL=http://localhost:3100 node scripts/e2e-smoke.mjs
 *
 * Env:
 *   BASE_URL      server to test (default http://localhost:3100)
 *   SHOTS         screenshot folder (default ./e2e-shots, git-ignored)
 *   E2E_PARENT    parent account (default the +test demo parent: active subscription, plan)
 *   E2E_THERAPIST therapist account (default the +logoped demo therapist)
 *   E2E_PASSWORD  password of both (default the README demo password)
 *   E2E_SAVE=1    also press "Hotovo" at the end of the conversation run, which WRITES
 *                 one session. Use only with the +test parent (docs/REDESIGN.md §6.1).
 *                 Without it the run stops on the wrap-up and nothing is written.
 *
 * Covers (docs/REDESIGN.md §6.2 P8): landing; parent login → Cvičenia (dose + areas),
 * Celý plán, Pokrok, Profil (+ Správy pod ním), Ako to funguje, checkout, redirects; a full conversation
 * run of cv-15 (pictures) → Pokrok row with a tier bar; legacy player intro → strategy →
 * play → quit; therapist dashboard → family detail with a conversation session expanded →
 * plan builder → library "Rozhovory" + preview → report. Every page is also checked for
 * console errors and hydration warnings, and the parent chrome for "%" and streak emoji.
 *
 * Missing conversation rows (cv-01…cv-20 not seeded yet) are reported as SKIPPED, not as
 * failures, so the script stays useful before gate G1.
 */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = (process.env.BASE_URL ?? "http://localhost:3100").replace(/\/$/, "");
const SHOTS = process.env.SHOTS ?? "./e2e-shots";
const PASSWORD = process.env.E2E_PASSWORD ?? "EvolveaDemo2026";
const PARENT = process.env.E2E_PARENT ?? "stuodstrelovaci+test@gmail.com";
const THERAPIST = process.env.E2E_THERAPIST ?? "stuodstrelovaci+logoped@gmail.com";
const SAVE = process.env.E2E_SAVE === "1";
// Set EVOLVEA_BILLING=on here only when the server under test runs with billing on;
// otherwise the checkout and referrals pages redirect and are skipped.
const BILLING_ON = process.env.EVOLVEA_BILLING === "on";
const CV = "cv-15";
mkdirSync(SHOTS, { recursive: true });

let failures = 0;
const skipped = [];
class Skip extends Error {}
const skip = (why) => {
  throw new Skip(why);
};
const step = async (name, fn) => {
  try {
    await fn();
    console.log(`✓ ${name}`);
  } catch (e) {
    if (e instanceof Skip) {
      skipped.push(`${name}: ${e.message}`);
      console.log(`- ${name} (skipped: ${e.message})`);
      return;
    }
    failures += 1;
    console.error(`✗ ${name}: ${String(e.message).split("\n")[0]}`);
  }
};
const expect = (cond, msg) => {
  if (!cond) throw new Error(msg);
};

async function launch() {
  try {
    return await chromium.launch({ channel: "chrome" });
  } catch {
    return chromium.launch();
  }
}
const browser = await launch();

/** A page that records console errors, page errors and hydration warnings. */
async function newPage(viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport, reducedMotion: "reduce", locale: "sk-SK", ...opts });
  await ctx.addCookies([{ name: "NEXT_LOCALE", value: "sk", url: BASE }]);
  const page = await ctx.newPage();
  page.problems = [];
  page.on("pageerror", (e) => page.problems.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    const text = m.text();
    if (/Failed to load resource/.test(text)) return; // 404 pages report their own status
    if (m.type() === "error" || /hydrat/i.test(text)) page.problems.push(`${m.type()}: ${text.slice(0, 200)}`);
  });
  page.on("dialog", (d) => d.dismiss());
  return page;
}
function assertClean(page, where) {
  const p = page.problems.splice(0);
  expect(p.length === 0, `${where}: ${p.join(" | ")}`);
}
async function go(page, path) {
  const res = await page.goto(`${BASE}${path}`, { waitUntil: "networkidle", timeout: 120_000 });
  // a lost session silently lands on /login, where many checks would still find a heading
  const at = new URL(page.url()).pathname;
  if (at === "/login" && !path.startsWith("/login")) throw new Error(`${path} redirected to /login (not signed in)`);
  return res;
}
const heading = (page, name) => page.getByRole("heading", { name, exact: true }).first();
async function seen(locator, what, timeout = 15_000) {
  try {
    await locator.waitFor({ state: "visible", timeout });
  } catch {
    throw new Error(`not visible: ${what}`);
  }
}
async function shot(page, name, fullPage = true) {
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage });
}
async function login(page, email) {
  await go(page, "/login");
  await page.fill("#email", email);
  await page.fill("#password", PASSWORD);
  await Promise.all([
    page.waitForURL((u) => /^\/(app|therapist)(\/|$)/.test(u.pathname), { timeout: 60_000 }),
    page.press("#password", "Enter"),
  ]);
}
/** Parent chrome must never show a percentage or a streak (DESIGN rules 3–5, REDESIGN D5). */
async function assertCalm(page, where) {
  const text = await page.locator("main").first().innerText();
  expect(!/\d\s?%/.test(text), `${where}: shows a percentage`);
  expect(!/🔥/.test(text), `${where}: shows a streak emoji`);
}
const stepName = (page) => page.locator(".cvp-top__step").first().innerText();

/* ------------------------------------------------------------------ landing */
{
  const page = await newPage({ width: 1280, height: 900 });
  await step("landing renders with its sign-in link", async () => {
    // "/" is the parents' homepage with the waiting list (B2C, 2026-12-05)
    await go(page, "/");
    await seen(page.locator(".hm h1").first(), "parents' hero headline");
    await seen(page.locator('.hm input[type="email"]').first(), "waiting-list e-mail field");
    await seen(page.getByRole("link", { name: "Prihlásiť sa" }).first(), "sign-in link");
    await seen(page.getByRole("link", { name: "Pre logopédov" }).first(), "link to the therapists' page");
    await shot(page, "00-landing", false);
    assertClean(page, "landing");
    // the owner's original homepage now lives at /pre-logopedov
    await go(page, "/pre-logopedov");
    await seen(page.locator(".lp h1"), "therapists' hero headline");
    await seen(page.locator(".lp [data-orb]").first(), "hero orb");
    await shot(page, "00b-pre-logopedov", false);
    assertClean(page, "pre-logopedov");
  });
  await step("login screen", async () => {
    await go(page, "/login");
    await seen(page.locator("#email"), "e-mail field");
    await seen(page.locator("#password"), "password field");
    await shot(page, "01-login", false);
    assertClean(page, "login");
  });
  await page.context().close();
}

/* ------------------------------------------------------------------ parent (phone) */
let cvSeeded = true;
{
  const page = await newPage({ width: 390, height: 844 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

  await step("parent login → Cvičenia (dose + areas)", async () => {
    await login(page, PARENT);
    expect(new URL(page.url()).pathname === "/app", `landed on ${page.url()}`);
    await seen(page.locator("main h1").first(), "home greeting");
    expect((await page.title()).startsWith("Cvičenia"), `home title is ${await page.title()}`);
    // exactly three tabs: Cvičenia · Pokrok · Profil (no Správy tab, owner decision 2026-12-05)
    const nav = page.getByRole("navigation").last();
    for (const tab of ["Cvičenia", "Pokrok", "Profil"]) await seen(nav.getByRole("link", { name: new RegExp(`^${tab}`) }), `tab ${tab}`);
    expect((await nav.getByRole("link").count()) === 3, "the tab bar has exactly 3 links");
    expect((await nav.getByRole("link", { name: /^Správy/ }).count()) === 0, "no Správy tab");
    if (await page.getByText("Od logopéda dnes").count()) await seen(page.getByText("Od logopéda dnes").first(), "dose section");
    else console.log("  (no plan for this child: dose section omitted)");
    const areas = await page.getByRole("heading", { name: "Príbehy", exact: true }).count();
    if (!areas) {
      cvSeeded = false;
      console.log("  (no conversation rows yet: area sections omitted)");
    }
    await shot(page, "10-parent-home");
    await assertCalm(page, "home");
    assertClean(page, "home");
  });

  await step("Celý plán", async () => {
    await go(page, "/app/plan");
    await seen(page.getByRole("link", { name: /Cvičenia/ }).first(), "back link");
    const empty = await page.getByText("Logopéd zatiaľ nepripravil plán").count();
    if (!empty) await seen(page.locator('a[href^="/app/exercise/"]').first(), "plan item link");
    await shot(page, "11-parent-plan");
    await assertCalm(page, "plan");
    assertClean(page, "plan");
  });

  await step("Pokrok", async () => {
    await go(page, "/app/progress");
    await seen(page.locator("main h1").first(), "Pokrok headline");
    expect((await page.title()).startsWith("Pokrok"), `progress title is ${await page.title()}`);
    await shot(page, "12-parent-progress");
    await assertCalm(page, "progress");
    assertClean(page, "progress");
  });

  await step("Správy are inside Profil (no tab)", async () => {
    // the old route is a redirect: with a therapist it lands on the thread under Profil, without one on Profil itself
    await go(page, "/app/messages");
    const path = new URL(page.url()).pathname;
    expect(path === "/app/profile" || path === "/app/profile/messages", `/app/messages landed on ${path}`);
    if (path === "/app/profile/messages") {
      await seen(page.locator(".msgs-who h1"), "therapist name heading");
      await seen(page.getByRole("log"), "message thread");
      await seen(page.locator("textarea").first(), "composer");
      await shot(page, "13-parent-messages", false);
      await assertCalm(page, "messages");
      assertClean(page, "profile/messages");
    } else {
      console.log("  (no therapist linked: /app/messages sent the parent to /app/profile)");
      expect((await page.getByRole("link", { name: /Napísať správu/ }).count()) === 0, "no message row without a therapist");
    }
  });

  await step("Profil + Ako to funguje (#metodika)", async () => {
    await go(page, "/app/profile");
    await seen(heading(page, "Profil"), "Profil heading");
    await seen(page.getByText("Nastavenia", { exact: true }).first(), "settings group");
    await seen(page.locator('main a[href="/app/profile/about"]').first(), "Ako to funguje row");
    await seen(page.getByText("Odhlásiť sa").first(), "sign-out row");
    await shot(page, "14-parent-profile");
    await assertCalm(page, "profile");
    await go(page, "/app/profile/about");
    await seen(page.locator("#metodika"), "#metodika section");
    await shot(page, "15-parent-about");
    assertClean(page, "profile/about");
  });

  await step(BILLING_ON ? "checkout (mock gateway)" : "checkout redirects to /app (billing off)", async () => {
    await go(page, "/app/checkout");
    if (BILLING_ON) {
      await seen(page.locator("main h1").first(), "checkout heading");
      await shot(page, "16-parent-checkout", false);
    } else {
      expect(new URL(page.url()).pathname === "/app", `checkout should redirect to /app, got ${page.url()}`);
    }
    assertClean(page, "checkout");
  });

  await step("old URLs redirect (/app/child, /app/metodika)", async () => {
    await go(page, "/app/child");
    expect(new URL(page.url()).pathname === "/app/profile", `/app/child → ${page.url()}`);
    await go(page, "/app/metodika");
    expect(new URL(page.url()).pathname === "/app/profile/about", `/app/metodika → ${page.url()}`);
    assertClean(page, "redirects");
  });

  await step(`conversation run ${CV} (pictures) → wrap-up${SAVE ? " → save → Pokrok tier bar" : ""}`, async () => {
    if (!cvSeeded) skip("conversation rows are not seeded");
    await go(page, `/app/conversation/${CV}`);
    await seen(page.getByRole("heading", { name: "Čo sem nepatrí?" }), "detail title");
    await shot(page, "20-cv-detail");
    // "Začať" (or "Pokračovať" when a draft exists: start over for a deterministic run)
    await go(page, `/app/play/${CV}?restart=1`);
    await seen(page.locator(".cvp-top__step"), "player top bar");
    expect((await stepName(page)) === "Úvod", `starts at ${await stepName(page)}`);
    await shot(page, "21-cv-intro", false);
    // intro → pictures → questions, by keyboard (Enter = primary action)
    for (let i = 0; i < 12 && !(await stepName(page)).startsWith("Otázka"); i++) {
      await page.keyboard.press("Enter");
      await page.waitForTimeout(250);
      if (i === 0) await shot(page, "22-cv-pictures", false);
    }
    const first = await stepName(page);
    const m = /^Otázka 1 z (\d+)$/.exec(first);
    expect(m, `questions did not start (${first})`);
    const total = Number(m[1]);
    for (let q = 1; q <= total; q++) {
      expect((await stepName(page)) === `Otázka ${q} z ${total}`, `expected question ${q}, got ${await stepName(page)}`);
      // digits act only while focus is in the tier group (WCAG 2.1.4)
      await page.locator(".cvp-seg [role=radio]").first().focus();
      await page.keyboard.press(String(((q - 1) % 3) + 1)); // 1 strong · 2 partial · 3 needs
      await page.waitForTimeout(200);
      // the tier caption is shown only on the first question
      if (q === 1) await seen(page.locator(".cvp-q__caption"), "tier caption on the first question");
      if (q === 3) {
        await shot(page, "23-cv-question-needs", false);
      }
      await page.keyboard.press("Enter");
      await page.waitForTimeout(250);
    }
    expect((await stepName(page)) === "Na záver spolu", `wrap-up not reached (${await stepName(page)})`);
    await shot(page, "24-cv-wrapup", false);
    assertClean(page, "conversation player");
    if (!SAVE) return;
    await page.getByRole("button", { name: "Hotovo", exact: true }).click();
    await page.waitForURL((u) => u.pathname === "/app", { timeout: 60_000 });
    await seen(page.getByText("Uložené do Pokroku.").first(), "saved toast");
    await go(page, "/app/progress");
    const row = page.locator("li, a, button").filter({ hasText: "Čo sem nepatrí?" }).filter({ has: page.locator(".tier-bar") }).first();
    await seen(row, "Pokrok row with a tier bar");
    await shot(page, "25-cv-progress-row");
    assertClean(page, "progress after save");
  });

  await step("Pokrok history: a conversation row opens its answers", async () => {
    await go(page, "/app/progress");
    if (!(await page.locator(".v2-pg-list--hist").count())) skip("no history yet");
    const rows = page.locator(".v2-pg-list--hist button.v2-pg-row");
    if (!(await rows.count())) skip("no session in the history yet");
    await rows.first().click();
    await seen(page.getByRole("dialog"), "session sheet");
    await seen(page.locator(".v2-pg-sheet").first(), "session details in the sheet");
    if (!(await page.locator(".tp-answers").count())) console.log("  (first history row is not a conversation: no answer list)");
    await shot(page, "26-progress-sheet", false);
    assertClean(page, "progress sheet");
  });

  await step("legacy player intro → strategy → play → quit", async () => {
    await go(page, "/app/plan");
    const hrefs = await page.locator('a[href^="/app/exercise/"]').evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")))]);
    if (!hrefs.length) skip("no plan items");
    let found = false;
    for (const href of hrefs) {
      await go(page, href);
      if (await page.locator(".cvp").count()) continue; // a conversation item
      found = true;
      break;
    }
    if (!found) skip("the plan has no legacy exercise");
    await seen(page.getByText("Cvičenie od logopéda").first(), "legacy intro overline");
    await shot(page, "30-legacy-intro", false);
    await page.getByRole("button", { name: "Začať", exact: true }).click();
    await page.waitForTimeout(300);
    if ((await page.locator(".player-bar__step").first().innerText()) === "Môj plán") {
      await shot(page, "31-legacy-strategy", false);
      await page.locator(".lp-choices button").first().click();
      await page.waitForTimeout(900); // 550 ms auto-advance
    }
    await seen(page.locator(".lp-stage"), "task stage");
    await shot(page, "32-legacy-play", false);
    await page.getByRole("button", { name: "Zavrieť cvičenie" }).click();
    await seen(page.getByRole("alertdialog"), "quit dialog");
    await page.getByRole("button", { name: "Ukončiť", exact: true }).click();
    // opened from the plan (?from=plan), so closing returns there
    await page.waitForURL((u) => u.pathname === "/app/plan", { timeout: 60_000 });
    assertClean(page, "legacy player");
  });

  await page.context().close();
}

/* ------------------------------------------------------------------ therapist (desktop) */
{
  const page = await newPage({ width: 1280, height: 900 });
  let familyHref = null;

  await step("therapist login → dashboard", async () => {
    await login(page, THERAPIST);
    expect(new URL(page.url()).pathname === "/therapist", `landed on ${page.url()}`);
    await seen(heading(page, "Vaše rodiny"), "dashboard heading");
    for (const tab of BILLING_ON ? ["Rodiny", "Knižnica", "Pozvánky", "Provízie"] : ["Rodiny", "Knižnica", "Pozvánky"]) await seen(page.getByRole("link", { name: new RegExp(`^${tab}`) }).first(), `tab ${tab}`);
    await shot(page, "40-therapist-dashboard");
    assertClean(page, "dashboard");
  });

  await step("family detail with a conversation session expanded", async () => {
    const hrefs = await page.locator('a[href^="/therapist/families/"]').evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")).filter((h) => /^\/therapist\/families\/[^/]+$/.test(h)))]);
    expect(hrefs.length, "no families on the dashboard");
    familyHref = hrefs[0];
    for (const href of hrefs) {
      await go(page, href);
      if (await page.locator("details.tp-sess:has(.tier-bar)").count()) {
        familyHref = href;
        break;
      }
    }
    await go(page, familyHref);
    const conv = page.locator("details.tp-sess:has(.tier-bar)").first();
    if (!(await conv.count())) {
      await shot(page, "41-family-detail");
      skip("no family has a conversation session yet");
    }
    await conv.locator("summary").click();
    await seen(conv.locator(".tp-answers"), "conversation answers");
    await shot(page, "41-family-detail");
    assertClean(page, "family detail");
  });

  await step("plan builder", async () => {
    expect(familyHref, "no family");
    await go(page, `${familyHref}/plan`);
    await seen(page.getByRole("heading", { name: /Knižnica/ }).first(), "library column");
    await shot(page, "42-plan-builder");
    assertClean(page, "plan builder");
  });

  await step("library: 'Rozhovory rodič–dieťa' group + conversation preview", async () => {
    await go(page, "/therapist/library");
    await seen(heading(page, "Knižnica cvičení"), "library heading");
    await shot(page, "43-library");
    const group = page.locator("section").filter({ has: page.getByRole("heading", { name: "Rozhovory rodič–dieťa" }) }).first();
    if (!(await group.count())) skip("conversation rows are not seeded");
    await group.getByRole("link", { name: "Náhľad" }).first().click();
    await page.waitForURL((u) => u.pathname.startsWith("/therapist/preview/"), { timeout: 60_000 });
    await seen(page.locator(".cvp"), "conversation player in preview");
    await seen(page.getByRole("button", { name: "Zavrieť náhľad" }), "preview close button");
    await shot(page, "44-preview", false);
    assertClean(page, "library + preview");
  });

  await step("report (print layout) with the conversation section", async () => {
    expect(familyHref, "no family");
    await go(page, `${familyHref}/report`);
    await page.emulateMedia({ media: "print" });
    await seen(page.locator("h1").first(), "report heading");
    await shot(page, "45-report");
    await page.emulateMedia({ media: "screen" });
    if (!(await page.getByText("Rozhovory rodič–dieťa").count())) skip("no conversation session in the report period");
    assertClean(page, "report");
  });

  await step("invites, referrals, new exercise form", async () => {
    for (const [path, name] of [["/therapist/invites", "46-invites"], ["/therapist/referrals", "47-referrals"], ["/therapist/library/new", "48-exercise-form"]]) {
      if (path === "/therapist/referrals" && !BILLING_ON) {
        await go(page, path);
        expect(new URL(page.url()).pathname === "/therapist", `referrals should redirect to /therapist, got ${page.url()}`);
        continue;
      }
      await go(page, path);
      await seen(page.locator("main h1").first(), `${path} heading`);
      await shot(page, name);
    }
    assertClean(page, "therapist sub-pages");
  });

  await page.context().close();
}

await browser.close();
if (skipped.length) console.log(`\nSKIPPED (${skipped.length}):\n  ${skipped.join("\n  ")}`);
console.log(failures === 0 ? "\nSMOKE OK" : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
