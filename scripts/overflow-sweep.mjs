#!/usr/bin/env node
/**
 * Horizontal-overflow sweep at narrow widths (320 and 390 px), parent and therapist.
 *
 *   BASE_URL=http://localhost:3100 node scripts/overflow-sweep.mjs
 *
 * Env: BASE_URL, E2E_PARENT, E2E_THERAPIST, E2E_PASSWORD (as in e2e-smoke.mjs),
 *      SWEEP_WIDTHS (default "320,390"). Read-only. Exit code 1 on any overflow.
 */
import { chromium } from "playwright";

const BASE = (process.env.BASE_URL ?? "http://localhost:3100").replace(/\/$/, "");
const PASSWORD = process.env.E2E_PASSWORD;
if (!PASSWORD) {
  console.error("Set E2E_PASSWORD (the demo accounts' password is not stored in the repo).");
  process.exit(2);
}
// Set EVOLVEA_BILLING=on here only when the server under test runs with billing on;
// otherwise the checkout and referrals pages redirect and are skipped.
const BILLING_ON = process.env.EVOLVEA_BILLING === "on";
const PARENT = process.env.E2E_PARENT ?? "stuodstrelovaci+test@gmail.com";
const THERAPIST = process.env.E2E_THERAPIST ?? "stuodstrelovaci+logoped@gmail.com";
const WIDTHS = (process.env.SWEEP_WIDTHS ?? "320,390").split(",").map(Number);

let bad = 0;
async function launch() {
  try {
    return await chromium.launch({ channel: "chrome" });
  } catch {
    return chromium.launch();
  }
}
const browser = await launch();

async function sweep(width, email, routes, discover) {
  const ctx = await browser.newContext({ viewport: { width, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await ctx.addCookies([{ name: "NEXT_LOCALE", value: "sk", url: BASE }]);
  const page = await ctx.newPage();
  if (email) {
    await page.goto(`${BASE}/login`);
    await page.fill("#email", email);
    await page.fill("#password", PASSWORD);
    await Promise.all([page.waitForURL((u) => /^\/(app|therapist)(\/|$)/.test(u.pathname), { timeout: 60_000 }), page.press("#password", "Enter")]);
  }
  const all = [...routes];
  if (discover) all.push(...(await discover(page)));
  for (const path of all) {
    try {
      await page.goto(`${BASE}${path}`, { waitUntil: "networkidle", timeout: 120_000 });
      const r = await page.evaluate(() => {
        const d = document.documentElement;
        const over = [];
        if (d.scrollWidth > d.clientWidth + 1) {
          for (const el of document.querySelectorAll("body *")) {
            const b = el.getBoundingClientRect();
            if (b.right > d.clientWidth + 1 && b.width > 0) over.push(`${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]} (right=${Math.round(b.right)})`);
          }
        }
        return { scrollW: d.scrollWidth, clientW: d.clientWidth, over: [...new Set(over)].slice(0, 4) };
      });
      const o = r.scrollW > r.clientW + 1;
      if (o) bad += 1;
      console.log(`${o ? "✗ OVERFLOW" : "✓ ok      "} ${width}px ${path}${o ? `  (scrollW=${r.scrollW}) -> ${r.over.join(", ")}` : ""}`);
    } catch (e) {
      bad += 1;
      console.log(`! error ${width}px ${path}: ${String(e.message).split("\n")[0]}`);
    }
  }
  await ctx.close();
}

const hrefs = (page, path, prefix) =>
  page.goto(`${BASE}${path}`, { waitUntil: "networkidle" }).then(() =>
    page.locator(`a[href^="${prefix}"]`).evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")))]),
  );

for (const w of WIDTHS) {
  console.log(`\n=== public ${w}px ===`);
  await sweep(w, null, ["/", "/login", "/register", "/forgot-password", "/reset-password"]);
  console.log(`\n=== parent ${w}px ===`);
  await sweep(
    w,
    PARENT,
    ["/app", "/app/plan", "/app/progress", "/app/profile/messages", "/app/profile", "/app/profile/about", ...(BILLING_ON ? ["/app/checkout"] : []), "/app/conversation/cv-13", "/app/play/cv-13"],
    async (page) => (await hrefs(page, "/app/plan", "/app/exercise/")).slice(0, 4),
  );
  console.log(`\n=== therapist ${w}px ===`);
  await sweep(
    w,
    THERAPIST,
    ["/therapist", "/therapist/library", "/therapist/library/new", "/therapist/invites", ...(BILLING_ON ? ["/therapist/referrals"] : [])],
    async (page) => {
      const fam = (await hrefs(page, "/therapist", "/therapist/families/")).filter((h) => /^\/therapist\/families\/[^/]+$/.test(h)).slice(0, 2);
      return fam.flatMap((f) => [f, `${f}/plan`, `${f}/report`]);
    },
  );
}

await browser.close();
console.log(bad ? `\n${bad} PROBLEMS` : "\nno overflow");
process.exit(bad ? 1 : 0);
