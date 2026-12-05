// node shot.mjs <prefix>  → shots/<prefix>-*.png
import { chromium } from '/Users/stefanec/STU_FIIT/Projects/evolvea_web/.claude/worktrees/novy-dizajn/node_modules/playwright/index.mjs';
const P = process.argv[2] || 'r1';
const only = process.argv[3];
const base = 'file://' + new URL('../index.html', import.meta.url).pathname;
const out = (n) => new URL(`../shots/${P}-${n}.png`, import.meta.url).pathname;
const b = await chromium.launch({ channel: 'chrome' });
const errors = [];
async function page(w, h, q = '', opts = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: opts.dsf || 1, reducedMotion: opts.rm ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(q + ' ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(q + ' ' + m.text()); });
  await p.goto(base + q); await p.waitForTimeout(opts.wait ?? 400);
  return p;
}
const jobs = {
  async full1440() { const p = await page(1440, 900, '?static=1'); await p.screenshot({ path: out('1440-full'), fullPage: true }); await p.close(); },
  async fold1440() { const p = await page(1440, 900, '?static=1'); await p.screenshot({ path: out('1440-fold') }); 
    const r = await p.$eval('#wl-hero button[type=submit]', e => { const b = e.getBoundingClientRect(); return [b.top, b.bottom]; }); console.log('1440 CTA y', r); await p.close(); },
  async fold1440short() { const p = await page(1366, 768, '?static=1'); await p.screenshot({ path: out('1366x768-fold') }); await p.close(); },
  async full390() { const p = await page(390, 844, '?static=1'); await p.screenshot({ path: out('390-full'), fullPage: true }); await p.close(); },
  async fold375() { const p = await page(375, 812, '?static=1', { dsf: 2 }); await p.screenshot({ path: out('375-fold') });
    const r = await p.$eval('#wl-hero button[type=submit]', e => { const b = e.getBoundingClientRect(); return [b.top, b.bottom]; }); console.log('375 CTA y', r);
    const ov = await p.evaluate(() => document.documentElement.scrollWidth); console.log('375 scrollWidth', ov); await p.close(); },
  async pages390() { const p = await page(390, 844, '?static=1'); const H = await p.evaluate(() => document.documentElement.scrollHeight); console.log('390 height', H, 'sw', await p.evaluate(()=>document.documentElement.scrollWidth)); for (let i = 0, y = 0; y < H; i++, y += 1700) await p.screenshot({ path: out('390-part' + i), clip: { x: 0, y, width: 390, height: Math.min(1700, H - y) }, fullPage: true }); await p.close(); },
  async pages1440() { const p = await page(1440, 900, '?static=1'); const H = await p.evaluate(() => document.documentElement.scrollHeight); console.log('1440 height', H); for (let i = 0, y = 0; y < H; i++, y += 1800) await p.screenshot({ path: out('1440-part' + i), clip: { x: 0, y, width: 1440, height: Math.min(1800, H - y) }, fullPage: true }); await p.close(); },
  async step2_1440() { const p = await page(1440, 900, '?static=1&state=step2&age=8&ints=logic,feelings'); await p.screenshot({ path: out('1440-step2') }); await p.close(); },
  async success1440() { const p = await page(1440, 900, '?static=1&state=success&age=8&ints=logic,feelings', { wait: 600 }); const el = await p.$('#wl-hero'); await el.scrollIntoViewIfNeeded(); await p.screenshot({ path: out('1440-success-card'), clip: await (async () => { const bb = await el.boundingBox(); return { x: bb.x - 30, y: bb.y - 30, width: bb.width + 60, height: bb.height + 60 }; })() }); await p.screenshot({ path: out('1440-success-full'), fullPage: true }); await p.close(); },
  async success390() { const p = await page(390, 844, '?static=1&state=success&age=8&ints=logic,feelings', { wait: 600 }); const el = await p.$('#wl-hero'); await el.scrollIntoViewIfNeeded(); const bb = await el.boundingBox(); await p.screenshot({ path: out('390-success'), clip: { x: 0, y: Math.max(0,bb.y - 20), width: 390, height: bb.height + 40 }, fullPage: true }); await p.close(); },
  async step2_390() { const p = await page(390, 844, '?static=1&state=step2&age=7&ints=stories'); const el = await p.$('#wl-hero'); const bb = await el.boundingBox(); await p.screenshot({ path: out('390-step2'), clip: { x: 0, y: Math.max(0,bb.y - 20), width: 390, height: bb.height + 40 }, fullPage: true }); await p.close(); },
  async error390() { const p = await page(375, 812, '?static=1&state=error'); await p.screenshot({ path: out('375-error') }); await p.close(); },
  async closing1440() { const p = await page(1440, 900, '?static=1'); await p.$eval('#pozvanka', e => e.scrollIntoView()); await p.waitForTimeout(200); await p.screenshot({ path: out('1440-closing') }); await p.close(); },
  async closing390() { const p = await page(390, 844, '?static=1'); const el = await p.$('#pozvanka'); const bb = await el.boundingBox(); await p.screenshot({ path: out('390-closing'), clip: { x: 0, y: bb.y, width: 390, height: bb.height }, fullPage: true }); await p.close(); },
  async filter1440() { const p = await page(1440, 900, '?static=1&filter=8'); await p.$eval('#oblasti', e => e.scrollIntoView()); await p.waitForTimeout(200); await p.screenshot({ path: out('1440-areas-age8') }); await p.close(); },
  async live() { const p = await page(1440, 900, '', { wait: 5200 }); await p.screenshot({ path: out('1440-live-motion') }); await p.close(); },
  async flow() { // skutočný tok: e-mail → krok 2 → uložiť → úspech
    const p = await page(390, 844, '?static=1'); await p.fill('#em1', 'test.rodic@example.sk'); await p.click('#wl-hero button[type=submit]'); await p.waitForTimeout(300);
    await p.click('#wl-hero [data-age] [data-v="9"]'); await p.click('#wl-hero [data-int] [data-v="sounds"]'); await p.click('#wl-hero [data-save]'); await p.waitForTimeout(300);
    const t = await p.$eval('#wl-hero [data-line]', e => e.textContent); const f = await p.$eval('#wl-foot .ok-k', e => e.textContent); console.log('flow:', t, '| footer:', f); await p.close(); },
  async closingSuccess390() { const p = await page(390, 844, '?static=1&state=success&age=7&ints=stories,sounds', { wait: 600 }); const el = await p.$('#wl-foot'); const bb = await el.boundingBox(); await p.screenshot({ path: out('390-closing-success'), clip: { x: 0, y: bb.y - 40, width: 390, height: bb.height + 80 }, fullPage: true }); await p.close(); },
  async filter390() { const p = await page(390, 844, '?static=1&filter=11'); const el = await p.$('#oblasti'); const bb = await el.boundingBox(); await p.screenshot({ path: out('390-areas-age11'), clip: { x: 0, y: bb.y, width: 390, height: 1400 }, fullPage: true }); await p.close(); },
  async rm() { const p = await page(1440, 900, '', { rm: true, wait: 600 }); await p.screenshot({ path: out('1440-reduced-motion') }); await p.close(); },
};
for (const [k, f] of Object.entries(jobs)) { if (only && !only.split(',').includes(k)) continue; await f(); }
await b.close();
console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no console errors');
