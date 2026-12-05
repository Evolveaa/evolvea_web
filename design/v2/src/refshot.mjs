import { chromium } from "/Users/stefanec/STU_FIIT/Projects/evolvea_web/.claude/worktrees/novy-dizajn/node_modules/playwright/index.mjs";
const R = new URL("../ref/", import.meta.url).pathname;
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1060, height: 420 } });
await p.goto("file://" + new URL("./refs.html", import.meta.url).pathname);
await p.waitForTimeout(400);
await p.screenshot({ path: R + "refs-preview.png" });
await b.close();
