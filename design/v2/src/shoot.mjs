import { chromium } from "/Users/stefanec/STU_FIIT/Projects/evolvea_web/.claude/worktrees/novy-dizajn/node_modules/playwright/index.mjs";
import path from "node:path";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const FILE = "file://" + path.join(HERE, "..", "mockup.html");
const OUT = path.join(HERE, "..", "shots");
const only = process.argv[2] ? process.argv[2].split(",") : null;
const DSF = Number(process.env.DSF || 2);

const JOBS = [
  ["onb", "light"], ["home", "light"], ["home", "dark"], ["detail", "light"], ["player", "light"], ["player", "dark"],
  ["progress", "light"], ["progress", "dark"], ["empty", "light"], ["method", "light"], ["profile", "light"],
];
const FULL_D = new Set(["home", "progress", "method", "detail", "profile"]);

const browser = await chromium.launch({ channel: "chrome" });
for (const [f, t] of JOBS) {
  if (only && !only.includes(f)) continue;
  const base = `${f}${t === "dark" ? "-dark" : ""}`;
  for (const v of ["m", "d"]) {
    const vp = v === "m" ? { width: 390, height: 844 } : { width: 1440, height: 900 };
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: v === "m" ? DSF : 1, colorScheme: t });
    const page = await ctx.newPage();
    await page.goto(`${FILE}?f=${f}&v=${v}&t=${t}`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    if (v === "m") {
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      await page.setViewportSize({ width: 390, height: Math.max(844, h) });
      await page.waitForTimeout(100);
      const h2 = await page.evaluate(() => document.documentElement.scrollHeight);
      if (h2 !== h) await page.setViewportSize({ width: 390, height: Math.max(844, h2) });
      await page.screenshot({ path: `${OUT}/${base}-m.png` });
    } else {
      await page.screenshot({ path: `${OUT}/${base}-d.png` });
      if (FULL_D.has(f)) await page.screenshot({ path: `${OUT}/${base}-d-full.png`, fullPage: true });
    }
    await ctx.close();
  }
}
if (!only || only.includes("board")) {
  const ctx = await browser.newContext({ viewport: { width: 1900, height: 1200 } });
  const page = await ctx.newPage();
  await page.goto(FILE);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${OUT}/board.png`, fullPage: true });
  await ctx.close();
}
await browser.close();
console.log("done");
