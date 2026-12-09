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
 *   E2E_PASSWORD  password of the demo accounts (required; not stored in the repo)
 *   E2E_ADMIN / E2E_ADMIN_PASSWORD  a dedicated QA admin (optional; enables the "admin signs in" step)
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
const PASSWORD = process.env.E2E_PASSWORD;
if (!PASSWORD) {
  console.error("Set E2E_PASSWORD (the demo accounts' password is not stored in the repo).");
  process.exit(2);
}
const PARENT = process.env.E2E_PARENT ?? "stuodstrelovaci+test@gmail.com";
const THERAPIST = process.env.E2E_THERAPIST ?? "stuodstrelovaci+logoped@gmail.com";
const SAVE = process.env.E2E_SAVE === "1";
// Set EVOLVEA_BILLING=on here only when the server under test runs with billing on;
// otherwise the checkout and referrals pages redirect and are skipped.
const BILLING_ON = process.env.EVOLVEA_BILLING === "on";
// The parent app is B2C-only whatever EVOLVEA_THERAPIST says (lib/therapist.ts): no plan, no messages, no therapist card.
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
/** "Otázka 3 z 8" (or the title on the story screen, "Na záver" on the wrap-up): the player has no step label in its top bar. */
const stepName = async (page) => {
  if (await page.locator(".ap-answer, .ap-answer__q").count()) return (await page.locator("main p.ap-foot").first().innerText()).trim();
  return (await page.locator("main h1").first().innerText()).trim();
};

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
    await seen(page.getByRole("heading", { name: "Prihlásenie" }), "login heading");
    await seen(page.locator("#email"), "e-mail field");
    await seen(page.locator("#password"), "password field");
    await seen(page.getByRole("link", { name: "Zabudnuté heslo?" }), "forgot-password link");
    const family = await page.locator("h1").first().evaluate((el) => getComputedStyle(el).fontFamily);
    expect(!/fraunces|inter\b/i.test(family), `login still uses a web font: ${family}`);
    expect((await page.getByText(/vidíte ich len vy/i).count()) === 0, "login claims only the family sees the data");
    await shot(page, "01-login", false);
    assertClean(page, "login");
  });
  await step("register (waiting list) and forgot-password screens", async () => {
    await go(page, "/register");
    await seen(page.locator("main h1").first(), "register heading");
    await seen(page.locator("#email"), "e-mail field on /register");
    assertClean(page, "register");
    await go(page, "/forgot-password");
    await seen(page.getByRole("heading", { name: "Zabudnuté heslo" }), "forgot-password heading");
    await seen(page.locator("#email"), "e-mail field on /forgot-password");
    assertClean(page, "forgot-password");
    await go(page, "/reset-password");
    await seen(page.getByRole("heading", { name: "Odkaz už nie je platný" }), "expired reset link");
    assertClean(page, "reset-password");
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
    await seen(page.locator("main h1").first(), "home heading");
    expect((await page.title()).startsWith("Cvičenia"), `home title is ${await page.title()}`);
    // no greeting with the account holder's name, no filter chips, one eyebrow "Na dnes" and ONE primary "Začať"
    expect((await page.getByText(/^(Dobré ráno|Dobrý deň|Dobrý večer)/).count()) === 0, "home still greets the account holder");
    expect((await page.locator(".v2h-filters").count()) === 0, "home still has area filter chips");
    // exactly three tabs: Cvičenia · Pokrok · Profil (no Správy tab, owner decision 2026-12-05)
    const nav = page.getByRole("navigation").last();
    for (const tab of ["Cvičenia", "Pokrok", "Profil"]) await seen(nav.getByRole("link", { name: new RegExp(`^${tab}`) }), `tab ${tab}`);
    expect((await nav.getByRole("link").count()) === 3, "the tab bar has exactly 3 links");
    expect((await nav.getByRole("link", { name: /^Správy/ }).count()) === 0, "no Správy tab");
    expect((await page.getByText("Od logopéda").count()) === 0, "B2C home shows no therapist card");
    const areas = await page.getByRole("heading", { name: "Príbehy", exact: true }).count();
    if (!areas) {
      cvSeeded = false;
      console.log("  (no conversation rows yet: area sections omitted)");
    } else {
      // the "Na dnes" card with ONE "Začať", then a plain list per area: title, plus a green "Hotovo" tag on finished rows, nothing else
      await seen(page.getByText(/^(Na dnes|Rozpracované)$/i).first(), "card eyebrow");
      expect((await page.locator(".ap-today .ap-btn").count()) === 1, "the Na dnes card has exactly one button");
      expect((await page.locator('main a.ap-row[href^="/app/conversation/"]').count()) > 0, "no conversation rows");
      const rowText = await page.locator('main a.ap-row[href^="/app/conversation/"]').first().innerText();
      expect(!/min|rokov|\d/.test(rowText), `a row carries more than the title: ${rowText}`);
      // nothing on a row may look like a checkbox the parent could tick: only finished rows carry a "Hotovo" tag
      expect((await page.locator("main a.ap-row .ap-state, main a.ap-row input").count()) === 0, "a row has a checkbox-like control");
      for (const tag of await page.locator("main a.ap-row .ap-donetag").allInnerTexts()) expect(/Hotovo/.test(tag), `done tag reads ${tag}`);
      expect((await page.getByText(/rozhovorov|rozhovory/).count()) === 0, "the home shows a catalogue count");
    }
    await shot(page, "10-parent-home");
    await assertCalm(page, "home");
    assertClean(page, "home");
  });

  await step("plan redirects to /app (B2C)", async () => {
    await go(page, "/app/plan");
    expect(new URL(page.url()).pathname === "/app", `/app/plan should redirect to /app, got ${page.url()}`);
    assertClean(page, "plan redirect");
    // the legacy plan player is gated too (old links / bookmarks)
    await go(page, "/app/exercise/00000000-0000-0000-0000-000000000000");
    expect(new URL(page.url()).pathname === "/app", `/app/exercise/<id> should redirect to /app, got ${page.url()}`);
  });

  await step("Pokrok", async () => {
    await go(page, "/app/progress");
    await seen(page.locator("main h1").first(), "Pokrok headline");
    expect((await page.title()).startsWith("Pokrok"), `progress title is ${await page.title()}`);
    await shot(page, "12-parent-progress");
    await assertCalm(page, "progress");
    assertClean(page, "progress");
  });

  await step("messages redirect to /app (B2C)", async () => {
    await go(page, "/app/messages");
    expect(new URL(page.url()).pathname === "/app", `/app/messages should redirect to /app, got ${page.url()}`);
    await go(page, "/app/profile/messages");
    expect(new URL(page.url()).pathname === "/app/profile", `/app/profile/messages should redirect to /app/profile, got ${page.url()}`);
    expect((await page.getByRole("link", { name: /Napísať správu|Prepojiť kódom/ }).count()) === 0, "no therapist rows in B2C");
  });

  await step("Profil + Ako to funguje (#metodika)", async () => {
    await go(page, "/app/profile");
    await seen(heading(page, "Profil"), "Profil heading");
    await seen(page.getByText("Nastavenia", { exact: true }).first(), "settings group");
    await seen(page.locator('main a[href="/app/profile/about"]').first(), "Ako to funguje row");
    await seen(page.getByText("Odhlásiť sa").first(), "sign-out row");
    expect((await page.getByText("Vymazať údaje dieťaťa").count()) === 0, "Profil shows the child-data deletion (it lives under Moje údaje)");
    await seen(page.getByText("Vymazať účet a údaje").first(), "delete account row");
    await seen(page.getByText("Údaje sú uložené v EÚ.").first(), "EU line");
    await seen(page.getByRole("button", { name: /Pridať ďalšie dieťa/ }), "Pridať dieťa row in the child group");
    await shot(page, "14-parent-profile");
    // the deletions live under Súkromie a údaje > Vaše údaje
    await go(page, "/app/profile/privacy");
    await seen(page.getByRole("heading", { name: "Vaše údaje" }), "Vaše údaje section");
    await seen(page.getByText("Vymazať údaje dieťaťa").first(), "delete child data row");
    await seen(page.getByRole("link", { name: /Celé zásady ochrany súkromia/ }), "link to the full policy");
    await seen(page.getByRole("link", { name: "info@evolvea.sk" }).first(), "contact");
    await shot(page, "14b-parent-privacy");
    await assertCalm(page, "profile");
    await go(page, "/app/profile/about");
    await seen(page.getByText(/Postavené na výskume · Údaje v EÚ/).first(), "trust line on Ako to funguje");
    await seen(page.getByRole("heading", { name: "O Evolvei" }), "About Evolvea block (no names yet)");
    expect((await page.locator(".v2-m-qt").count()) === 0, "question-type grid is back");
    await seen(page.locator("#vyskum"), "#vyskum section");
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
    await seen(page.locator(".ap-ptop"), "player top bar");
    // ONE story screen: the title, "Najprv povedzte", the pictures and ONE "Ďalej"
    expect((await stepName(page)) === "Čo sem nepatrí?", `starts at ${await stepName(page)}`);
    await seen(page.getByText("Najprv povedzte", { exact: true }), "setup card");
    await seen(page.getByText("Ukážte dieťaťu", { exact: true }).first(), "pictures kicker");
    await shot(page, "21-cv-intro", false);
    // intro → pictures → questions, by keyboard (Enter = primary action)
    await shot(page, "22-cv-pictures", false);
    for (let i = 0; i < 4 && !(await stepName(page)).startsWith("Otázka"); i++) {
      await page.keyboard.press("Enter");
      await page.waitForTimeout(250);
    }
    const first = await stepName(page);
    const m = /^Otázka 1 z (\d+)$/.exec(first);
    expect(m, `questions did not start (${first})`);
    const total = Number(m[1]);
    for (let q = 1; q <= total; q++) {
      expect((await stepName(page)) === `Otázka ${q} z ${total}`, `expected question ${q}, got ${await stepName(page)}`);
      // every new question starts with nothing selected, and the primary button is disabled
      expect((await page.locator(".ap-answer--on").count()) === 0, `question ${q} starts with a selection`);
      expect((await page.locator(".ap-say").count()) === 0, `question ${q} shows a "Povedzte" card before a pick`);
      // the legend of the three marks is always there; the recording placeholder is one quiet line that says "V príprave"
      expect((await page.locator(".ap-legend").count()) === 1, `legend count on question ${q}`);
      expect((await page.locator('.ap-rec[aria-disabled="true"]').count()) === 1, `recording placeholder missing on question ${q}`);
      await seen(page.locator(".ap-rec").getByText("Nahrávanie · V príprave", { exact: true }), "recording placeholder line");
      await seen(page.getByRole("button", { name: "Dieťa povedalo niečo iné" }), `skip link before a pick on question ${q}`);
      expect(await page.locator(".ap-btns button").last().isDisabled(), `primary enabled on question ${q} before a pick`);
      // tap a model answer: the row tints, then the other five disappear and "Povedzte" shows
      const rows = page.locator(".ap-answer[role=radio]");
      expect((await rows.count()) === 6, `question ${q} has ${await rows.count()} model answers`);
      await rows.nth((q - 1) % 6).click();
      await page.waitForTimeout(500);
      expect((await rows.count()) === 0, `the other answers stay after a pick on question ${q}`);
      await seen(page.locator(".ap-answer--picked"), `picked answer on question ${q}`);
      await seen(page.locator(".ap-say"), `"Povedzte" card on question ${q}`);
      expect((await page.getByRole("button", { name: "Dieťa povedalo niečo iné" }).count()) === 0, `skip link stays after a pick on question ${q}`);
      if (q === 1) {
        // the recording placeholder must not touch the microphone nor send anything
        await page.evaluate(() => {
          window.__mic = 0;
          const md = navigator.mediaDevices;
          if (md) md.getUserMedia = async () => { window.__mic++; throw new Error("blocked"); };
        });
        const writes = [];
        const onReq = (r) => { if (r.method() !== "GET" && r.method() !== "HEAD" && r.method() !== "OPTIONS") writes.push(`${r.method()} ${r.url()}`); };
        page.on("request", onReq);
        await page.locator(".ap-rec").dispatchEvent("click");
        await page.waitForTimeout(400);
        page.off("request", onReq);
        expect((await page.evaluate(() => window.__mic)) === 0, "recording placeholder asked for the microphone");
        expect(writes.length === 0, `recording placeholder sent a request: ${writes.join(", ")}`);
        await seen(page.getByText("Nahrávanie a vyhodnotenie odpovedí pripravujeme."), "recording toast");
        await shot(page, "23a-cv-question-picked", false);
      }
      // "Zmeniť" brings the six back; another tap switches the pick, tapping the marked row clears it
      await page.getByRole("button", { name: "Zmeniť", exact: true }).click();
      await page.waitForTimeout(200);
      expect((await rows.count()) === 6, "Zmeniť did not reopen the answers");
      await rows.nth(q % 6).click();
      await page.waitForTimeout(500);
      await page.getByRole("button", { name: "Zmeniť", exact: true }).click();
      expect((await rows.nth(q % 6).getAttribute("aria-checked")) === "true", "second tap switches the pick");
      expect((await rows.nth((q - 1) % 6).getAttribute("aria-checked")) !== "true", "the old pick is released");
      await rows.nth(q % 6).click();
      expect((await page.locator(".ap-answer--on").count()) === 0, "tap on the marked row clears it");
      // keys 1-6 act only while focus is inside the answer list (WCAG 2.1.4)
      await rows.first().focus();
      await page.keyboard.press(String(((q - 1) % 6) + 1));
      await page.waitForTimeout(500);
      await page.getByRole("button", { name: "Zmeniť", exact: true }).click();
      expect((await rows.nth((q - 1) % 6).getAttribute("aria-checked")) === "true", `key ${((q - 1) % 6) + 1} picks row ${(q - 1) % 6 + 1}`);
      await page.locator(".ap-answer--on").click();
      await page.waitForTimeout(100);
      await rows.nth((q - 1) % 6).click();
      await page.waitForTimeout(500);
      if (q === 3) {
        await shot(page, "23-cv-question-needs", false);
        // back to the previous question: its pick is kept; going forward again starts the next one clean
        await page.getByRole("button", { name: "Späť", exact: true }).click();
        await page.waitForTimeout(300);
        expect((await stepName(page)) === `Otázka ${q - 1} z ${total}`, `back went to ${await stepName(page)}`);
        await seen(page.locator(".ap-answer--picked"), "previous question keeps its pick after going back");
        await shot(page, "23b-cv-after-back", false);
        await page.keyboard.press("Enter");
        await page.waitForTimeout(300);
        expect((await stepName(page)) === `Otázka ${q} z ${total}`, `forward went to ${await stepName(page)}`);
        await seen(page.locator(".ap-answer--picked"), "later question keeps its pick when coming forward again");
      }
      await page.keyboard.press("Enter");
      await page.waitForTimeout(250);
    }
    expect((await stepName(page)) === "Na záver", `wrap-up not reached (${await stepName(page)})`);
    await shot(page, "24-cv-wrapup", false);
    // the wrap-up keeps ONE primary "Dokončiť" plus "Späť"; the reflection is offered after saving
    expect((await page.getByText(/krátkym zamyslením/).count()) === 0, "wrap-up still offers the reflection");
    expect((await page.locator(".ap-btns").getByRole("button").count()) === 2, "wrap-up must have exactly Späť + Dokončiť");
    const wrapText = await page.locator("main, body").first().innerText();
    expect(!/logop/i.test(wrapText), "B2C wrap-up mentions a therapist");
    assertClean(page, "conversation player");
    if (!SAVE) return;
    await page.getByRole("button", { name: "Dokončiť", exact: true }).click();
    // the done screen: a green disc with a check, "Hotovo", the title, ONE primary and the link to the saved answers
    await seen(page.getByRole("heading", { name: "Hotovo", exact: true }), "done screen heading");
    await seen(page.locator(".ap-done__disc"), "check in a solid circle");
    expect((await page.locator(".ap-done").innerText()).includes("%") === false, "done screen shows a percentage");
    await seen(page.getByRole("link", { name: "Späť na cvičenia" }), "primary back to the exercises");
    await shot(page, "25a-cv-done", false);
    await page.getByRole("link", { name: "Pozrieť odpovede" }).click();
    await page.waitForURL((u) => u.pathname === "/app/progress", { timeout: 60_000 });
    await seen(page.getByRole("dialog"), "the record's sheet opened by ?open=");
    const sheetText = await page.getByRole("dialog").first().innerText();
    expect(sheetText.includes("„") && /Silná|Čiastočná|Potrebuje oporu|Iná odpoveď/.test(sheetText), "sheet rows show the chosen quote and a tier label");
    await shot(page, "25-cv-progress-row", false);
    assertClean(page, "progress after save");
  });

  await step("Pokrok history: a conversation row opens its answers", async () => {
    await go(page, "/app/progress");
    const rows = page.locator('main button.ap-row[aria-haspopup="dialog"]');
    if (!(await rows.count())) skip("no session in the history yet");
    await rows.first().click();
    await seen(page.getByRole("dialog"), "session sheet");
    const t = await page.getByRole("dialog").first().innerText();
    expect(/Silná|Čiastočná|Potrebuje oporu|Iná odpoveď/.test(t), "answer rows carry a tier label");
    await seen(page.getByRole("button", { name: "Vymazať záznam" }), "delete row in the record");
    await shot(page, "26-progress-sheet", false);
    assertClean(page, "progress sheet");
  });

  await step("legacy player intro → strategy → play → quit", async () => {
    skip("B2C mode: no therapist plan, so no legacy exercise");
    await go(page, "/app/plan");
    const hrefs = await page.locator('a[href^="/app/exercise/"]').evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")))]);
    if (!hrefs.length) skip("no plan items");
    let found = false;
    for (const href of hrefs) {
      await go(page, href);
      if (await page.locator(".ap-ptop").count()) continue; // a conversation item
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
    await seen(page.locator(".ap-ptop"), "conversation player in preview");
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

/* ------------------------------------------------------------------ admin console */
{
  const NON_ADMIN = process.env.E2E_NON_ADMIN ?? "stuodstrelovaci+rodic1@gmail.com";
  const ADMIN = process.env.E2E_ADMIN;
  const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD;
  if (ADMIN && ADMIN_PASSWORD) {
    const page = await newPage({ width: 1280, height: 800 });
    await step("admin: the dedicated QA admin signs in to the console (/admin)", async () => {
      await go(page, "/login?next=%2Fadmin");
      await page.fill("#email", ADMIN);
      await page.fill("#password", ADMIN_PASSWORD);
      await Promise.all([page.waitForURL((u) => u.pathname.startsWith("/admin"), { timeout: 60_000 }), page.press("#password", "Enter")]);
      await seen(heading(page, "Prehľad"), "console heading");
      await seen(page.getByText("Konzola").first(), "top bar title");
      await seen(page.getByRole("link", { name: "Čakacia listina" }).first(), "waiting-list nav");
      await go(page, "/admin/cakacia-listina");
      await seen(heading(page, "Čakacia listina"), "waiting-list heading");
      await seen(page.getByRole("button", { name: "Kopírovať e-maily" }), "copy button");
      await go(page, "/admin/pouzivatelia");
      await seen(heading(page, "Účty"), "accounts heading");
      assertClean(page, "admin console");
    });
    await page.context().close();
  } else {
    await step("admin: the dedicated QA admin signs in to the console (/admin)", async () => skip("set E2E_ADMIN and E2E_ADMIN_PASSWORD"));
  }
  // accounts whose password is public must never be admins (the repo is public)
  for (const [label, email] of [["the public-password QA parent", PARENT], ["a non-admin parent", NON_ADMIN]]) {
    const page2 = await newPage({ width: 1280, height: 800 });
    await step(`admin: ${label} gets 404 on /admin`, async () => {
      await login(page2, email);
      for (const path of ["/admin", "/admin/cakacia-listina", "/admin/pouzivatelia", "/admin/cakacia-listina/export"]) {
        const res = await page2.goto(`${BASE}${path}`, { waitUntil: "networkidle", timeout: 120_000 });
        expect(res && res.status() === 404, `${path} answered ${res && res.status()} (this account must NOT be in public.admins)`);
      }
      expect((await page2.getByText("Konzola").count()) === 0, "console visible to a non-admin");
      expect(!/Konzola/.test(await page2.title()), "tab title reveals the console");
    });
    await page2.context().close();
  }
}

await browser.close();
if (skipped.length) console.log(`\nSKIPPED (${skipped.length}):\n  ${skipped.join("\n  ")}`);
console.log(failures === 0 ? "\nSMOKE OK" : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
