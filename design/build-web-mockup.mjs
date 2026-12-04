import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const SRC = new URL('../../../../../evolvea_app/design/final-mockup.html', import.meta.url).pathname
const OUT = new URL('./web-mockup.html', import.meta.url).pathname
const src = readFileSync(SRC, 'utf8')
let css = src.slice(src.indexOf('<style>') + 7, src.indexOf('</style>'))
css = css.replaceAll('../node_modules/', '../../../../../evolvea_app/node_modules/')
  .replace('.phone{\n  --bg', '.phone,.desk{\n  --bg').replace('.phone.dark{', '.phone.dark,.desk.dark{')
  .replace('repeat(4,390px)', 'repeat(5,390px)').replace('repeat(3,1fr)', 'repeat(4,1fr)')

const extra = `
/* ================= web additions (DESIGN-WEB.md) ================= */
.sheet-head p{max-width:1100px}
.band{font-size:15px;font-weight:650;letter-spacing:-.01em;margin:72px 0 28px 4px;padding-top:28px;border-top:1px solid #cfcdc6}
.band span{font-weight:400;color:#5a6475;margin-left:10px;font-size:14px}
.board.wide{grid-template-columns:repeat(2,1280px);gap:56px 64px}
body.single .band{display:none}
.t-row{font-size:16px;line-height:22px;font-weight:500;letter-spacing:-.008em}
.t-sect{font-size:15px;line-height:20px;font-weight:600;letter-spacing:-.008em}
.t-call{font-size:14px;line-height:21px}
.wm{font-family:var(--font-read);font-size:22px;font-weight:600;letter-spacing:-.01em;font-variation-settings:"opsz" 36;color:var(--accent)}
svg.ic.s20{width:20px;height:20px}svg.ic.s18{width:18px;height:18px}svg.ic.s16{width:16px;height:16px}
.a,.sect span.a{color:var(--accent);font-weight:500}
.pill{white-space:nowrap}
.el{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.kv2.nb::before{display:none}
/* tab bar badge */
.tab{position:relative}
.tab .dot{position:absolute;top:13px;left:50%;margin-left:7px;width:8px;height:8px;border-radius:50%;background:var(--accent);box-shadow:0 0 0 2px var(--surface)}
/* avatar disc */
.av{font-style:normal;width:40px;height:40px;border-radius:50%;background:var(--fill);display:grid;place-items:center;font-size:15px;font-weight:600;color:var(--soft);flex:none}
.av.sm{width:24px;height:24px;font-size:12px}.av.md{width:32px;height:32px;font-size:13px}.av.lg{width:56px;height:56px;font-size:20px}
.pill.child{padding:0 10px 0 6px;gap:6px}
/* plain rows (no lead number) */
.row.pl{grid-template-columns:1fr 24px;padding-left:16px}
.row.pl+.row::before,.row+.row.pl::before{left:16px}
.row.id{grid-template-columns:40px 1fr 24px;gap:0 12px}
.row.id+.row.id::before{left:68px}
.srow b{font-weight:500}
/* subscription note */
.subnote{display:grid;grid-template-columns:20px 1fr auto;gap:0 10px;align-items:center;padding:12px 6px 12px 14px}
.subnote svg.ic{width:20px;height:20px;color:var(--soft)}
.subnote b{display:block;font-size:15px;line-height:20px;font-weight:600}
.subnote div span{display:block;font-size:13px;line-height:18px;color:var(--soft)}
.subnote .link{padding:0 10px}
/* goal status tag row */
.grow{display:grid;grid-template-columns:1fr auto;gap:0 12px;align-items:center;min-height:62px;padding:10px 16px;position:relative}
.grow+.grow::before{content:"";position:absolute;top:0;left:16px;right:0;height:1px;background:var(--line)}
.day{font-size:12px;line-height:16px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--soft);margin:16px 0 8px 2px}
/* forms */
.field label,.lbl{display:block;font-size:13px;line-height:18px;font-weight:500;margin-bottom:6px}
.field+.field{margin-top:16px}
.input{min-height:52px;border-radius:14px;background:var(--raised);box-shadow:inset 0 0 0 1px var(--control);padding:0 16px;display:flex;align-items:center;font-size:16px;line-height:22px}
.input.ph{color:var(--soft)}
.input.focus{box-shadow:inset 0 0 0 2px var(--accent)}
.input.err{box-shadow:inset 0 0 0 2px var(--text)}
.input.area{align-items:flex-start;padding:14px 16px;min-height:96px}
.input.code{font-size:22px;font-weight:600;letter-spacing:.14em;font-variant-numeric:tabular-nums}
.input.sm{min-height:40px;border-radius:12px;font-size:15px;padding:0 12px;gap:8px}
.hint{font-size:13px;line-height:18px;color:var(--soft);margin-top:6px}
.ferr{display:flex;gap:6px;align-items:flex-start;font-size:13px;line-height:18px;font-weight:500;margin-top:6px}
.ferr svg.ic{width:16px;height:16px;margin-top:1px}
.check{display:grid;grid-template-columns:22px 1fr;gap:12px;font-size:13px;line-height:18px;color:var(--soft)}
.check i{width:22px;height:22px;border-radius:6px;box-shadow:inset 0 0 0 1.5px var(--control);display:grid;place-items:center}
.check i.on{background:var(--accent);box-shadow:none;color:var(--on-accent)}
.check i svg{width:16px;height:16px;stroke-width:2.25}
.switch{width:51px;height:31px;border-radius:16px;background:var(--control);position:relative;flex:none}
.switch::after{content:"";position:absolute;top:2px;left:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:var(--shadow-thumb)}
.switch.on{background:var(--accent)}.switch.on::after{left:22px}
.choice .radio{flex:none}
.choice.on{box-shadow:inset 0 0 0 2px var(--accent);background:var(--accent-tint)}
/* messages */
.thread{display:flex;flex-direction:column;gap:6px}
.msg{max-width:80%;padding:10px 14px;border-radius:18px;font-size:15px;line-height:22px}
.msg.in{background:var(--surface);box-shadow:inset 0 0 0 1px var(--line);border-bottom-left-radius:6px;align-self:flex-start}
.msg.out{background:var(--fill);border-bottom-right-radius:6px;align-self:flex-end}
.mt{font-size:12px;line-height:16px;color:var(--soft);margin:0 4px 8px}
.mt.r{align-self:flex-end}
.sys{align-self:center;display:flex;align-items:center;gap:6px;font-size:13px;line-height:18px;color:var(--soft);margin:10px 0;text-align:center}
.sys svg.ic{width:16px;height:16px}
.composer{flex:none;display:grid;grid-template-columns:1fr 44px;gap:8px;align-items:end;padding:8px 12px 8px 20px;background:var(--bg);border-top:1px solid var(--line)}
.composer .input{min-height:44px;font-size:16px}
.send{width:44px;height:44px;border-radius:14px;background:var(--accent);color:var(--on-accent);display:grid;place-items:center}
.send.off{background:var(--fill);color:var(--soft)}
/* sheet */
.scrim{position:absolute;inset:0;background:rgba(22,31,51,.38);z-index:6}
.dark .scrim{background:rgba(3,6,14,.6)}
.bsheet{position:absolute;left:0;right:0;bottom:0;z-index:7;background:var(--raised);border-radius:20px 20px 0 0;box-shadow:0 -8px 32px rgba(22,31,51,.14);padding:0 20px 42px}
.bsheet .grab{width:36px;height:4px;border-radius:2px;background:var(--line-strong);margin:8px auto 0}
.bsheet .sh{height:52px;display:flex;justify-content:space-between;align-items:center;font-size:17px;font-weight:600}
.opt{display:grid;grid-template-columns:40px 1fr 24px;gap:0 12px;align-items:center;min-height:60px;position:relative}
.opt+.opt::before{content:"";position:absolute;top:0;left:52px;right:0;height:1px;background:var(--line)}
.opt svg.ic{color:var(--accent);width:20px;height:20px}
/* legacy player */
.stage{background:var(--raised);border-radius:20px;box-shadow:inset 0 0 0 1px var(--line);padding:20px 16px 16px}
.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:18px}
.tile{aspect-ratio:1/1;border-radius:16px;background:var(--surface);box-shadow:inset 0 0 0 1px var(--line);display:grid;place-items:center;font-size:34px;font-weight:650}
.tile.on{background:var(--accent-tint);box-shadow:inset 0 0 0 2px var(--accent);color:var(--accent)}
.kv2{display:grid;grid-template-columns:1fr auto;gap:12px;min-height:48px;align-items:center;padding:0 16px;font-size:15px;position:relative}
.kv2+.kv2::before{content:"";position:absolute;top:0;left:16px;right:0;height:1px;background:var(--line)}
.kv2 span{color:var(--soft)}
/* ---------- desktop ---------- */
.desk{width:1280px;min-height:800px;background:var(--bg);color:var(--text);border-radius:14px;overflow:hidden;display:grid;grid-template-columns:232px 1fr;font-family:var(--font-ui);font-size:15px;line-height:22px;
  box-shadow:0 0 0 1px rgba(22,31,51,.08),0 24px 48px -16px rgba(22,31,51,.22);font-feature-settings:"cv11","calt";align-items:stretch}
.desk.plain{grid-template-columns:1fr}
.rail{background:var(--surface);box-shadow:inset -1px 0 0 var(--line);padding:24px 12px 16px;display:flex;flex-direction:column;gap:2px}
.rail .wm{padding:0 12px 22px}
.rail .wm small{display:block;font-family:var(--font-ui);font-size:12px;line-height:16px;font-weight:500;color:var(--soft);letter-spacing:0;margin-top:2px}
.rl{height:44px;border-radius:10px;display:flex;align-items:center;gap:12px;padding:0 12px;font-size:15px;font-weight:500;color:var(--soft)}
.rl svg.ic{width:20px;height:20px}
.rl.on{background:var(--accent-tint);color:var(--accent)}
.rl em{margin-left:auto;font-style:normal;font-size:12px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--accent)}
.rail .rf{margin-top:auto;border-top:1px solid var(--line);padding-top:10px}
.rail .who{display:flex;gap:10px;align-items:center;padding:6px 12px 10px;font-size:14px;line-height:18px;font-weight:500}
.rail .who small{display:block;font-size:12px;line-height:16px;font-weight:400;color:var(--soft)}
.main{padding:40px 40px 48px;min-width:0}
.phd{display:flex;justify-content:space-between;align-items:flex-end;gap:24px}
.btn.auto{width:auto;display:inline-flex;height:44px;padding:0 18px;border-radius:12px;font-size:15px;gap:8px}
.btn.auto svg.ic{width:18px;height:18px}
.btn.xs{height:36px;padding:0 12px;border-radius:10px;font-size:14px;font-weight:500}
.crumb{display:inline-flex;align-items:center;gap:2px;color:var(--accent);font-size:15px;font-weight:500;margin:-8px 0 14px -6px}
.crumb svg.ic{width:20px;height:20px}
.stats.four{grid-template-columns:repeat(4,1fr)}
.tr{display:grid;grid-template-columns:var(--cols);align-items:center;gap:0 16px;min-height:56px;padding:8px 16px;position:relative;font-size:15px}
.tr+.tr::before{content:"";position:absolute;top:0;left:16px;right:0;height:1px;background:var(--line)}
.tr.th{min-height:36px;padding-top:0;padding-bottom:0;font-size:12px;line-height:16px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--soft);background:var(--bg);box-shadow:inset 0 -1px 0 var(--line)}
.tr.th+.tr::before{display:none}
.tr .ti{font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tr .me{font-size:13px;line-height:18px;color:var(--soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tr .r{text-align:right;font-variant-numeric:tabular-nums}
.tr svg.ic.chev{width:20px;height:20px;color:var(--line-strong);justify-self:end}
.who2{display:flex;gap:12px;align-items:center;min-width:0}
.tags{display:flex;flex-wrap:wrap;gap:6px}
.tag.lead{background:var(--text);color:var(--bg)}
.adh{display:grid;gap:5px;font-variant-numeric:tabular-nums}
.meter{height:4px;width:72px;border-radius:2px;background:var(--line);overflow:hidden;position:relative}
.meter i{display:block;height:100%;background:var(--accent);border-radius:2px}
.meter.goal{width:100%;height:6px;border-radius:3px;overflow:visible;margin-top:8px}
.meter.goal i{border-radius:3px}
.meter.goal u{position:absolute;top:-3px;width:2px;height:12px;background:var(--text);border-radius:1px}
.cols2{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:32px;align-items:start}
.seg.eq{grid-template-columns:repeat(var(--n,3),1fr);height:36px;border-radius:10px;padding:2px}
.seg.eq>div{border-radius:8px;font-size:13px}
.seg.eq>div.on{background:var(--raised);color:var(--text)}
.stepper{display:inline-grid;grid-template-columns:32px 34px 32px;height:36px;border-radius:10px;background:var(--surface);box-shadow:inset 0 0 0 1px var(--line);align-items:center;text-align:center;font-weight:600;font-variant-numeric:tabular-nums;font-size:14px}
.stepper span{color:var(--soft);font-size:17px;font-weight:500}
.stepper b{box-shadow:inset 1px 0 0 var(--line),inset -1px 0 0 var(--line);height:100%;display:grid;place-items:center;font-weight:600}
.ib{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;color:var(--soft)}
.ib.f{background:var(--fill)}
.ib svg.ic{width:18px;height:18px}
.pitem{padding:12px 12px 12px 8px;display:grid;grid-template-columns:28px 1fr 36px;gap:0 8px;position:relative}
.pitem+.pitem::before{content:"";position:absolute;top:0;left:16px;right:0;height:1px;background:var(--line)}
.pitem .mv{display:grid;gap:0;color:var(--line-strong);align-content:start}
.pitem .mv svg{width:18px;height:18px}
.pitem .ctl{display:flex;gap:10px;align-items:center;margin-top:10px}
.spark{width:72px;height:22px;fill:none;stroke:var(--soft);stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.qa{display:grid;grid-template-columns:18px 1fr;gap:4px 10px;padding:10px 0;font-size:14px;line-height:20px;position:relative}
.qa+.qa{border-top:1px solid var(--line)}
.qa .glyph{width:14px;height:14px;margin-top:3px}
.qa .r-quote{font-size:15px;line-height:21px}
.authp{background:var(--surface);box-shadow:inset -1px 0 0 var(--line);padding:56px 64px;display:flex;flex-direction:column}
`

const ic = (n, c = '') => `<svg class="ic ${c}"><use href="#i-${n}"/></svg>`
const symbols = `
    <symbol id="i-chat" viewBox="0 0 24 24"><path d="M5 5.500h14a1.500 1.500 0 0 1 1.500 1.500v8a1.500 1.500 0 0 1-1.500 1.500h-7L8 20v-3.500H5A1.500 1.500 0 0 1 3.500 15V7A1.500 1.500 0 0 1 5 5.500Z"/><path d="M8 9.700h8M8 12.800h5"/></symbol>
    <symbol id="i-user" viewBox="0 0 24 24"><circle cx="12" cy="8.500" r="3.500"/><path d="M5 19.500c.6-3.400 3.400-5.500 7-5.500s6.400 2.100 7 5.500"/></symbol>
    <symbol id="i-users" viewBox="0 0 24 24"><circle cx="9" cy="9" r="3"/><path d="M3.500 19c.5-3 2.700-4.800 5.500-4.800s5 1.800 5.500 4.800"/><path d="M15.500 6.300a3 3 0 0 1 0 5.400M17.300 14.600c1.800.6 2.900 2.100 3.200 4.400"/></symbol>
    <symbol id="i-library" viewBox="0 0 24 24"><path d="M5 4.500v15M9.500 4.500v15M14 5.200l4.500 14"/><path d="M3.500 19.500h8"/></symbol>
    <symbol id="i-mail" viewBox="0 0 24 24"><rect x="3.500" y="5.500" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6"/></symbol>
    <symbol id="i-coin" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.500"/><path d="M14.800 9.300c-.5-.9-1.500-1.400-2.700-1.400-1.600 0-2.800.8-2.800 2 0 2.900 5.700 1.300 5.700 4.200 0 1.200-1.200 2-2.900 2-1.300 0-2.400-.6-2.900-1.500M12 6.300v1.600M12 16.100v1.600"/></symbol>
    <symbol id="i-calendar" viewBox="0 0 24 24"><rect x="4" y="5.500" width="16" height="14" rx="2"/><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4"/></symbol>
    <symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5.500v13M5.500 12h13"/></symbol>
    <symbol id="i-minus" viewBox="0 0 24 24"><path d="M5.500 12h13"/></symbol>
    <symbol id="i-logout" viewBox="0 0 24 24"><path d="M10 4.500H6.500A1.500 1.500 0 0 0 5 6v12a1.500 1.500 0 0 0 1.500 1.500H10"/><path d="M14.500 8 19 12l-4.500 4M19 12H9.500"/></symbol>
    <symbol id="i-send" viewBox="0 0 24 24"><path d="M12 19V5.500M6 11l6-6 6 6"/></symbol>
    <symbol id="i-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.500"/><path d="m16 16 4 4"/></symbol>
    <symbol id="i-tick" viewBox="0 0 24 24"><path d="m5.500 12.500 4.300 4.300 8.700-9.300"/></symbol>
    <symbol id="i-up" viewBox="0 0 24 24"><path d="M5.500 14.500 12 8l6.500 6.500"/></symbol>
    <symbol id="i-eye" viewBox="0 0 24 24"><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z"/><circle cx="12" cy="12" r="2.800"/></symbol>
    <symbol id="i-copy" viewBox="0 0 24 24"><rect x="8.500" y="8.500" width="11" height="11" rx="2"/><path d="M15.500 8.500v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/></symbol>
    <symbol id="i-print" viewBox="0 0 24 24"><path d="M7 8.500v-4h10v4"/><rect x="3.500" y="8.500" width="17" height="8" rx="2"/><path d="M7 14h10v5.500H7z"/></symbol>
    <symbol id="i-globe" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c2.500 2.300 3.800 5.100 3.800 8.500s-1.300 6.200-3.800 8.500c-2.500-2.300-3.800-5.100-3.800-8.500s1.300-6.200 3.800-8.500Z"/></symbol>
`
const status = `<div class="status"><span>9:41</span><i></i></div>`
const tabs = (on, unread = true) => `<nav class="tabbar">
    <div class="tab ${on === 0 ? 'on' : ''}">${ic('book')}Cvičenia</div>
    <div class="tab ${on === 1 ? 'on' : ''}">${ic('bars')}Pokrok</div>
    <div class="tab ${on === 2 ? 'on' : ''}">${ic('chat')}${unread ? '<i class="dot"></i>' : ''}Správy</div>
    <div class="tab ${on === 3 ? 'on' : ''}">${ic('user')}Profil</div>
  </nav><div class="home-ind"></div>`
const phone = (id, name, sub, inner, cls = '') => `
<section class="cell" id="${id}"><h2><b>${id}</b>${name} <span>${sub ? '· ' + sub : ''}</span></h2>
<div class="phone ${cls}">${status}${inner}</div></section>`
const row = (n, ti, me, done) => `<div class="row ${done ? 'done' : ''}"><span class="n">${n}</span><div><div class="ti">${ti}</div><div class="me">${me}</div></div>${ic(done ? 'check' : 'right')}</div>`
const prow = (ti, me, done) => `<div class="row pl ${done ? 'done' : ''}"><div><div class="ti">${ti}</div><div class="me">${me}</div></div>${ic(done ? 'check' : 'right')}</div>`
const srow = (l, v, chev = true) => `<div class="srow"><span>${l}</span><em>${v || ''}${chev ? ic('right') : ''}</em></div>`
const arow = (l) => `<div class="srow danger"><span>${l}</span></div>`
const sect = (t, r = '', st = '') => `<div class="sect" ${st ? `style="${st}"` : ''}><h3>${t}</h3><span class="num">${r}</span></div>`
const field = (l, v, o = {}) => `<div class="field"><label>${l}</label><div class="input ${o.cls || ''}">${v}</div>${o.hint ? `<div class="hint">${o.hint}</div>` : ''}${o.err ? `<div class="ferr">${ic('info')}<span>${o.err}</span></div>` : ''}</div>`
const bar = (s, p, n, sm = true) => `<div class="bar ${sm ? 'sm' : ''}"><i class="s" style="flex:${s}"></i><i class="p" style="flex:${p}"></i><i class="n" style="flex:${n}"></i></div>`
const subnote = (t, s, a) => `<div class="group subnote">${ic('clock')}<div><b>${t}</b><span>${s}</span></div><span class="link">${a}</span></div>`
const authTop = `<div style="flex:none;height:48px;display:flex;justify-content:space-between;align-items:center;padding:0 20px 0 28px"><span class="wm">Evolvea</span><span class="pill" style="height:32px">${ic('globe')}SK${ic('down')}</span></div>`
const pbar = (step, pct, aside = '') => `<div class="pbar"><div class="x">${ic('close')}</div><div class="step">${step}</div><div style="display:flex;justify-content:flex-end">${aside}</div></div><div class="track"><i style="width:${pct}%"></i></div>`

/* ---------------- parent phones ---------------- */
const homeHeader = (pill = true) => `<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:14px">
      <div><div class="t-foot soft">Dobrý večer</div><h1 class="t-large">Cvičenia</h1></div>
      ${pill ? `<span class="pill child" style="margin-bottom:1px"><i class="av sm">M</i>Miško${ic('down')}</span>` : ''}
    </div>`
const convHead = `<div style="display:flex;justify-content:space-between;align-items:center;margin-top:34px">
      <h2 class="t-title">Rozhovory</h2><span class="pill">Vek 7 rokov${ic('down')}</span></div>
    <p class="t-foot soft" style="margin-top:4px">Môžete ich robiť kedykoľvek, aj nad rámec plánu od logopéda.</p>`

const A = phone('a', 'Cvičenia', 'domov s plánom od logopéda, skúšobné obdobie', `
  <div class="body" style="overflow:visible;padding-bottom:24px">
    ${homeHeader()}
    <div style="margin-top:16px">${subnote('Skúšobné obdobie', 'Ešte 5 dní, potom 9,90 € mesačne.', 'Aktivovať')}</div>
    <div class="card" style="margin-top:12px">
      <div class="over acc">Ďalšie z plánu od logopéda</div>
      <div class="t-title" style="margin-top:6px">Prvá hláska v slove</div>
      <div class="t-body soft" style="margin-top:2px">Hlásky a zvuky · asi 6 min · s pomocou</div>
      <div class="btn sm" style="margin-top:16px">Začať</div>
    </div>
    ${sect('Od logopéda dnes', '1 z 3')}
    <div class="group">
      ${prow('Detektív slabík', 'Hlásky a zvuky · Hotové dnes', true)}
      ${prow('Prvá hláska v slove', 'Hlásky a zvuky · asi 6 min')}
      ${prow('Stratený balón', 'Rozhovor · Príbehy a porozumenie · 10–15 min')}
      <div class="srow"><span class="a">Celý plán</span><em>4 z 9 tento týždeň${ic('right')}</em></div>
    </div>
    ${convHead}
    ${sect('Príbehy a porozumenie', '1 z 4', 'margin-top:18px')}
    <div class="group">
      ${row(1, 'Mačiatko na strome', 'Príbeh · 6–8 rokov · 10–15 min')}
      ${row(6, 'Stratený balón', 'Obrázkový príbeh · Hotové 28. 11.', true)}
      ${row(7, 'Pokazený bicykel', 'Príbeh · Rozpracované')}
      ${row(9, 'Záhada v záhrade', 'Obrázok · 7–9 rokov · 10–15 min')}
    </div>
    ${sect('Logika a uvažovanie', '0 z 2')}
    <div class="group">
      ${row(13, 'Sušienky, ktoré sa nepodarili', 'Hádanka · 7–9 rokov · 10–15 min')}
      ${row(15, 'Čo sem nepatrí?', 'Hádanka · 6–8 rokov · 8–12 min')}
    </div>
    ${sect('Slová a hlásky', '0 z 2')}
    <div class="group">
      ${row(4, 'Slovná hra: rýmy a slabiky', 'Slovná hra · 6–7 rokov · 8–12 min')}
      ${row(18, 'Stavitelia slov', 'Obrázok · 7–9 rokov · 8–12 min')}
    </div>
  </div>${tabs(0)}`, 'tall')

const B = phone('b', 'Cvičenia', 'po skúšobnom období, plán na týždeň splnený', `
  <div class="body">
    ${homeHeader(false)}
    <div class="card" style="margin-top:18px">
      <div class="over acc">Skúšobné obdobie sa skončilo</div>
      <div class="t-title" style="margin-top:6px">Pokračujte tam, kde ste skončili</div>
      <div class="t-body soft" style="margin-top:2px">Plán aj história zostávajú uložené. 9,90 € mesačne, zrušíte kedykoľvek.</div>
      <div class="btn sm" style="margin-top:16px">Aktivovať predplatné</div>
    </div>
    ${sect('Od logopéda', '9 z 9 tento týždeň')}
    <div class="note">Tento týždeň máte plán splnený.<div class="a" style="margin-top:8px">Celý plán</div></div>
    ${convHead}
    ${sect('Príbehy a porozumenie', '1 z 4', 'margin-top:18px')}
    <div class="group">
      ${row(1, 'Mačiatko na strome', 'Príbeh · 6–8 rokov · 10–15 min')}
      ${row(6, 'Stratený balón', 'Obrázkový príbeh · Hotové 28. 11.', true)}
      ${row(7, 'Pokazený bicykel', 'Príbeh · 7–9 rokov · 10–15 min')}
    </div>
  </div>${tabs(0, false)}`)

const hrow = (ti, me, tail) => `<div class="hrow"><div style="min-width:0"><div class="t-row" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${ti}</div><div class="t-foot soft">${me}</div></div>${tail}</div>`
const chevTail = `<div style="justify-self:end;color:var(--line-strong);display:flex">${ic('right', 's20')}</div>`
const grow = (ti, me, tag) => `<div class="grow"><div style="min-width:0"><div class="t-row">${ti}</div><div class="t-foot soft">${me}</div></div>${tag}</div>`
const C = phone('c', 'Pokrok', 'ciele logopéda bez percent', `
  <div class="body" style="overflow:visible;padding-bottom:24px">
    <h1 class="t-large" style="margin-top:32px">Pokrok</h1>
    <p class="t-body soft" style="margin-top:6px">Prehľad toho, čo ste s Miškom spolu urobili. Nejde o body ani o skóre.</p>
    <div class="group stats" style="margin-top:18px">
      <div><b>23</b><span>dokončených cvičení za 90 dní</span></div>
      <div><b>4 <small>z 20</small></b><span>vyskúšaných rozhovorov</span></div>
    </div>
    ${sect('Plán od logopéda')}
    <div class="group">${srow('Tento týždeň', '4 z 9')}</div>
    ${sect('Na čom pracujeme', '3 ciele')}
    <div class="group">
      ${grow('Samostatne určí prvú hlásku v slove', 'Hlásky a zvuky · do 31. 1.', '<span class="tag">Blízko cieľa</span>')}
      ${grow('Prerozpráva krátky príbeh v troch krokoch', 'Rozprávanie', '<span class="tag">Na ceste</span>')}
      ${grow('Zopakuje postupnosť 4 prvkov', 'Pamäť · Splnené 12. 11.', `<span style="color:var(--soft);display:flex">${ic('check')}</span>`)}
    </div>
    <p class="t-foot soft" style="margin:8px 4px 0">Ciele nastavuje logopéd a priebežne ich s vami upraví.</p>
    ${sect('Oplatí sa zopakovať')}
    <div class="group">
      ${prow('Prvá hláska v slove', 'mak · sova · lopta')}
      ${prow('Poradie obrázkov', 'štyri obrázky za sebou')}
    </div>
    <div class="sect"><h3>História</h3>
      <div class="legend"><span><i class="glyph sm s"></i>Silná</span><span><i class="glyph sm p"></i>Čiastočná</span><span><i class="glyph sm n"></i>Opora</span></div>
    </div>
    <div class="day" style="margin-top:0">Dnes</div>
    <div class="group">
      ${hrow('Detektív slabík', '17:40 · Hlásky a zvuky · 6 min', chevTail)}
      ${hrow('Mačiatko na strome', '17:05 · Príbehy a porozumenie · 12 min', bar(4, 3, 1))}
    </div>
    <div class="day">Streda 2. decembra</div>
    <div class="group">
      ${hrow('Čo sem nepatrí?', '18:10 · Logika a uvažovanie · 9 min', bar(5, 2, 1))}
      ${hrow('Poradie obrázkov', '17:55 · Pamäť · 5 min', chevTail)}
      ${hrow('Prvá hláska v slove', '17:48 · Hlásky a zvuky · 7 min', chevTail)}
    </div>
    <div class="link" style="margin-top:4px">Staršie záznamy</div>
    <div class="privacy" style="margin:6px 4px 0">${ic('lock')}<span>Záznamy vidíte vy a váš logopéd. Uložené sú v EÚ.</span></div>
  </div>${tabs(1)}`, 'tall')

const D = phone('d', 'Správy', 'vlákno s logopédom', `
  <div class="body" style="display:flex;flex-direction:column">
    <h1 class="t-large" style="margin-top:32px">Správy</h1>
    <div style="display:flex;gap:12px;align-items:center;margin-top:12px;padding-bottom:14px;border-bottom:1px solid var(--line)">
      <i class="av">K</i><div><div class="t-row">Mgr. Katarína Novotná</div><div class="t-foot soft">Váš logopéd · odpovedá zvyčajne do 24 hodín</div></div>
    </div>
    <div class="thread" style="flex:1;justify-content:flex-end;padding-bottom:12px">
      <div class="sys">${ic('users')}Rodina je prepojená s logopédom · 18. 11.</div>
      <div class="msg in">Dobrý deň, pani Kováčová. Pripravila som Miškovi prvý plán. Začnite pokojne, stačia dve cvičenia denne.</div>
      <div class="mt">Pondelok 16:02</div>
      <div class="sys">${ic('calendar')}Nový plán: Hlásky a rytmus<span class="a">Zobraziť</span></div>
      <div class="msg out">Ďakujeme. Pri prvej hláske sa mu mýli M a N. Máme pokračovať, alebo sa vrátiť k slabikám?</div>
      <div class="mt r">Včera 19:24 · Prečítané</div>
      <div class="msg in">Pokračujte. Slovo povedzte pomaly a prvú hlásku natiahnite: mmmak. V stredu to preberieme spolu.</div>
      <div class="mt" style="margin-bottom:0">Dnes 8:15</div>
    </div>
  </div>
  <div class="composer"><div class="input ph">Napíšte správu…</div><div class="send off">${ic('send')}</div></div>
  ${tabs(2, false)}`)

const profBody = `
    <div style="display:flex;gap:14px;align-items:center;margin-top:28px">
      <i class="av lg">M</i>
      <div style="flex:1;min-width:0"><h1 class="t-large">Miško</h1><div class="t-foot soft">7 rokov</div></div>
      <span class="pill">Prepnúť${ic('down')}</span>
    </div>
    ${sect('Dieťa')}
    <div class="group">${srow('Meno', 'Miško')}${srow('Rok narodenia', '2019')}</div>
    ${sect('Logopéd')}
    <div class="group">
      <div class="row id" style="min-height:68px"><i class="av">K</i><div><div class="ti">Mgr. Katarína Novotná</div><div class="me">Plán „Hlásky a rytmus“ od 30. 11.</div></div><span></span></div>
      <div class="srow"><span>Napísať správu</span><em><i style="width:8px;height:8px;border-radius:50%;background:var(--accent);margin-right:2px"></i>1 nová${ic('right')}</em></div>
    </div>
    ${sect('Predplatné')}
    <div class="group">
      ${srow('Rodinný plán', 'Skúšobné, ešte 5 dní')}
      <div class="srow danger"><span>Aktivovať predplatné</span><em style="color:var(--soft);font-weight:400">9,90 € / mesiac</em></div>
    </div>
    ${sect('Hlasové nahrávky')}
    <div class="group"><div class="srow" style="min-height:60px"><span>Povoliť nahrávanie pri cvičeniach</span><i class="switch"></i></div></div>
    <p class="t-foot soft" style="margin:8px 4px 0">Nahrávku vyhodnotíme a vidí ju len váš logopéd. Súhlas môžete kedykoľvek odvolať.</p>
    ${sect('Nastavenia')}
    <div class="group">
      ${srow('Jazyk', 'Slovenčina')}${srow('Vzhľad', 'Podľa systému')}
      <div class="srow"><span>Veľkosť textu</span><div class="tsize"><b>A</b><b>A</b></div></div>
    </div>
    <p class="r-quote soft" style="margin:10px 4px 0">Takto bude vyzerať text, ktorý čítate nahlas.</p>
    ${sect('O aplikácii')}
    <div class="group">${srow('O metóde', '')}${srow('Súkromie a údaje', '')}</div>
    ${sect('Účet')}
    <div class="group">${srow('E-mail', 'jana.kovacova@example.sk', false)}${arow('Pridať ďalšie dieťa')}${arow('Odhlásiť sa')}</div>
    <div class="group" style="margin-top:10px">${arow('Zrušiť predplatné')}${arow('Vymazať údaje dieťaťa')}</div>
    <p class="t-foot soft" style="margin:16px 4px 0">Evolvea nenahrádza odbornú starostlivosť. Verzia 2.0.0</p>`
const E = phone('e', 'Profil', 'dieťa, logopéd, predplatné, nastavenia', `
  <div class="body" style="overflow:visible;padding-bottom:24px">${profBody}</div>${tabs(3)}`, 'tall')

const F = phone('f', 'Profil', 'prepínač detí (sheet), tmavý režim', `
  <div class="body">${profBody}</div>${tabs(3)}
  <div class="scrim"></div>
  <div class="bsheet"><div class="grab"></div>
    <div class="sh"><span>Ktoré dieťa cvičí?</span>${ic('close')}</div>
    <div class="opt"><i class="av">M</i><div><div class="t-row">Miško</div><div class="t-foot soft">7 rokov · Mgr. Katarína Novotná</div></div>${ic('tick')}</div>
    <div class="opt"><i class="av">E</i><div><div class="t-row">Ela</div><div class="t-foot soft">5 rokov · Mgr. Katarína Novotná</div></div><span></span></div>
    <div class="link" style="justify-content:flex-start;margin-top:6px;gap:8px">${ic('plus', 's20')}Pridať ďalšie dieťa</div>
  </div>`, 'dark')

const G = phone('g', 'Prepojenie', 'kód pozvánky po prvom prihlásení', `
  <div style="flex:none;height:48px;display:flex;justify-content:flex-end;align-items:center;padding:0 8px"><span class="link" style="padding:0 12px">Odhlásiť sa</span></div>
  <div class="body" style="padding:0 28px;display:flex;flex-direction:column;justify-content:center">
    <div class="wm">Evolvea</div>
    <h1 class="t-large" style="margin-top:20px;text-wrap:balance">Zadajte kód od logopéda</h1>
    <p style="font-size:17px;line-height:26px;margin-top:14px" class="soft">Kód prepojí vaše dieťa s jeho logopédom. Dostali ste ho v pozvánke.</p>
    <div style="margin-top:28px">${field('Kód pozvánky', 'ABCD23<span style="color:var(--line-strong)">··</span>', { cls: 'code focus', hint: '8 znakov, napríklad ABCD2345.' })}</div>
    <div class="note" style="margin-top:20px"><b style="font-weight:600">Nemáte kód?</b> Požiadajte oň svojho logopéda. Vytvorí ho za pár sekúnd a pošle vám ho e-mailom.</div>
    <div style="height:40px"></div>
  </div>
  <div class="dock"><div class="btn" style="background:var(--fill);color:var(--soft)">Prepojiť dieťa</div></div><div class="home-ind"></div>`)

const H = phone('h', 'Prihlásenie', '', `${authTop}
  <div class="body" style="padding:0 28px">
    <h1 class="t-large" style="margin-top:40px">Prihlásenie</h1>
    <p class="t-body soft" style="margin-top:8px">Pokračujte tam, kde ste skončili.</p>
    <div style="margin-top:28px">
      ${field('E-mail', 'jana.kovacova@example.sk')}
      ${field('Heslo', '••••••••••', { cls: 'err', err: 'Nesprávny e-mail alebo heslo.' })}
    </div>
    <div class="link" style="justify-content:flex-end;margin-top:2px">Zabudnuté heslo?</div>
    <div class="btn" style="margin-top:10px">Prihlásiť sa</div>
    <p class="t-body soft" style="text-align:center;margin-top:22px">Ešte nemáte účet? <span class="a">Zaregistrujte sa</span></p>
  </div><div class="home-ind"></div>`)

const I = phone('i', 'Registrácia', 'výber roly', `${authTop}
  <div class="body" style="padding:0 28px 44px;overflow:visible">
    <h1 class="t-large" style="margin-top:28px">Registrácia</h1>
    <p class="t-body soft" style="margin-top:8px">Rodičia sa po registrácii prepoja s logopédom kódom z pozvánky.</p>
    <div class="lbl" style="margin-top:24px">Kto ste?</div>
    <div class="choices">
      <div class="choice on"><i class="radio on" style="box-shadow:inset 0 0 0 2px var(--accent),inset 0 0 0 5px var(--accent-tint)"></i><div><b>Rodič</b><span>Budem cvičiť s dieťaťom doma.</span></div></div>
      <div class="choice"><i class="radio"></i><div><b>Logopéd</b><span>Vediem terapie a odporúčam cvičenia.</span></div></div>
    </div>
    <div style="margin-top:20px">
      ${field('Meno a priezvisko', 'Jana Kováčová')}
      ${field('E-mail', 'jana.kovacova@example.sk')}
      ${field('Heslo', '', { hint: 'Aspoň 8 znakov.' })}
    </div>
    <div class="check" style="margin-top:18px"><i class="on">${ic('tick')}</i><span>Súhlasím so spracúvaním údajov na účely poskytovania služby Evolvea. Údaje uchovávame v EÚ a neposkytujeme ich tretím stranám.</span></div>
    <div class="btn" style="margin-top:22px">Vytvoriť účet</div>
    <p class="t-body soft" style="text-align:center;margin-top:22px">Už máte účet? <span class="a">Prihláste sa</span></p>
  </div><div class="home-ind"></div>`, 'tall')

const J = phone('j', 'Zabudnuté heslo', 'po odoslaní', `${authTop}
  <div class="body" style="padding:0 28px">
    <div class="link" style="justify-content:flex-start;margin:14px 0 0 -6px">${ic('left', 's20')}Prihlásenie</div>
    <h1 class="t-large" style="margin-top:14px">Zabudnuté heslo</h1>
    <p class="t-body soft" style="margin-top:8px">Zadajte e-mail, s ktorým ste sa registrovali. Pošleme vám odkaz na nastavenie nového hesla.</p>
    <div style="margin-top:28px">${field('E-mail', 'jana.kovacova@example.sk')}</div>
    <div class="btn sec" style="margin-top:20px">Poslať odkaz znova</div>
    <div class="note" style="margin-top:20px;display:grid;grid-template-columns:20px 1fr;gap:10px">${ic('mail', 's20')}<span>Ak účet existuje, poslali sme naň odkaz. Skontrolujte si schránku aj spam.</span></div>
  </div><div class="home-ind"></div>`)

const K = phone('k', 'Predplatné', 'testovacia brána', `
  <div style="flex:none;height:44px;display:flex;align-items:center;padding:0 8px;color:var(--accent);font-size:17px">${ic('left')}Profil</div>
  <div class="body">
    <h1 class="t-large" style="margin-top:8px">Predplatné</h1>
    <p class="t-body soft" style="margin-top:8px">Skúšobné obdobie beží ešte 5 dní. Po aktivácii vás nič nezastaví.</p>
    <div class="group" style="margin-top:18px">
      <div style="display:flex;justify-content:space-between;align-items:center;padding:14px 16px">
        <div><div class="t-row" style="font-weight:600">Rodinný plán</div><div class="t-foot soft">Miško · plný prístup</div></div>
        <div style="text-align:right"><b style="font-size:26px;line-height:32px;font-weight:650;letter-spacing:-.02em" class="num">9,90 €</b><div class="t-foot soft">mesačne</div></div>
      </div>
      <div style="border-top:1px solid var(--line);padding:12px 16px;display:grid;gap:8px" class="t-call">
        ${['Denné cvičenia podľa plánu od logopéda', '20 rozhovorov pre vás a dieťa', 'História pre vás aj pre logopéda', 'Správy s logopédom'].map(b => `<div style="display:grid;grid-template-columns:18px 1fr;gap:10px;align-items:center">${ic('tick', 's18')}<span>${b}</span></div>`).join('')}
      </div>
    </div>
    <div class="note t-call" style="margin-top:12px;display:grid;grid-template-columns:20px 1fr;gap:10px">${ic('info', 's20')}<span>Toto je testovacia platobná brána. Nezadávajte skutočné údaje o karte, nič sa neúčtuje.</span></div>
    <div style="margin-top:16px">${field('Číslo karty', '4242 4242 4242 4242', { cls: 'ph' })}</div>
    <div style="margin-top:16px;display:grid;grid-template-columns:1fr 1fr;gap:12px">${field('Platnosť', 'MM / RR', { cls: 'ph' })}</div>
  </div>
  <div class="dock"><div class="btn">Zaplatiť a aktivovať</div><p class="t-foot soft" style="text-align:center;margin-top:8px">Zrušíte kedykoľvek v Profile.</p></div><div class="home-ind"></div>`)

const L = phone('l', 'Cvičenie od logopéda', 'úvod s mierou opory', `${pbar('Úvod', 6)}
  <div class="body">
    <div class="over acc" style="margin-top:22px">Cvičenie od logopéda</div>
    <h1 class="t-large" style="margin-top:6px">Prvá hláska v slove</h1>
    <p class="t-body soft" style="margin-top:8px">Dieťa počúva slovo a určí, ktorou hláskou sa začína.</p>
    <dl class="group facts" style="margin-top:18px">
      <div><dt>Oblasť</dt><dd>Hlásky a zvuky</dd></div>
      <div><dt>Trvanie</dt><dd>asi 6 min</dd></div>
      <div><dt>Úroveň</dt><dd>1 z 3</dd></div>
    </dl>
    <div class="over" style="margin:24px 0 10px">Miera opory dnes</div>
    <div class="note"><div class="t-head">S malou pomocou</div><div class="soft" style="margin-top:4px">Dieťa pracuje samo, vy ste nablízku. Pomôcku použite, len keď sa zasekne.</div></div>
    <div class="group" style="margin-top:12px">
      <div class="disc">Sprievodca pre rodiča${ic('down')}</div>
      <div class="disc" style="border-top:1px solid var(--line)">Metodický základ${ic('down')}</div>
    </div>
    <div class="over" style="margin:24px 0 8px;color:var(--accent)">Povedzte dieťaťu</div>
    <p class="r-say">„Poď sa hrať na detektíva hlások!“</p>
  </div>
  <div class="dock"><div class="btn">Začať</div></div><div class="home-ind"></div>`)

const M = phone('m', 'Cvičenie od logopéda', 'rám úlohy', `${pbar('Úloha 3 z 8', 38, '<span class="link" style="padding:0 8px">Pomôcka</span>')}
  <div class="body">
    <div style="margin-top:16px"><span class="tag">Môj plán: poviem si slovo pomaly</span></div>
    <div class="over acc" style="margin-top:16px">Spýtajte sa</div>
    <p class="r-ask compact" style="margin-top:6px;font-size:22px;line-height:28px">Ktorou hláskou sa začína slovo „mak“?</p>
    <div class="stage" style="margin-top:18px">
      <div class="t-foot soft" style="text-align:center">Dieťa ťukne na odpoveď</div>
      <div class="tiles"><div class="tile">K</div><div class="tile on">M</div><div class="tile">A</div></div>
      <div class="t-head" style="text-align:center;margin-top:16px">Presne tak!</div>
    </div>
    <div class="group" style="margin-top:14px"><div class="disc">Sprievodca pre rodiča${ic('down')}</div></div>
  </div>
  <div class="dock"><div class="btn">Ďalej</div></div><div class="home-ind"></div>`)

const N = phone('n', 'Cvičenie od logopéda', 'záver s poznámkou rodiča', `${pbar('Na záver', 100)}
  <div class="body">
    <div class="over acc" style="margin-top:22px">Povedzte dieťaťu</div>
    <p class="r-say" style="margin-top:8px">„Dnes si pozorne počúval každé slovo. Presne tak pracuje detektív.“</p>
    <div class="sect"><h3>Dnešné cvičenie</h3><span class="num">8 úloh · 6 min</span></div>
    <div class="group">
      <div class="kv2"><span>Plán dieťaťa</span><b style="font-weight:500">Poviem si slovo pomaly</b></div>
      <div class="kv2"><span>Ako to videlo dieťa</span><b style="font-weight:500">Celkom dobre</b></div>
      <div class="kv2"><span>Pomôcky</span><b style="font-weight:500" class="num">2</b></div>
    </div>
    <p class="t-foot soft" style="margin:10px 4px 0">Podrobný záznam dostane logopéd. Vy sa nemusíte pozerať na čísla.</p>
    <div style="margin-top:22px">${field('Poznámka pre logopéda <span class="soft" style="font-weight:400">(nepovinné)</span>', 'Pri M a N si nebol istý, pomohlo natiahnuť hlásku.', { cls: 'area' })}</div>
  </div>
  <div class="dock"><div class="btn">Uložiť a poslať</div></div><div class="home-ind"></div>`)

const O = phone('o', 'Správy', 'prázdny stav, rozpísaná správa', `
  <div class="body" style="display:flex;flex-direction:column">
    <h1 class="t-large" style="margin-top:32px">Správy</h1>
    <div style="display:flex;gap:12px;align-items:center;margin-top:12px;padding-bottom:14px;border-bottom:1px solid var(--line)">
      <i class="av">K</i><div><div class="t-row">Mgr. Katarína Novotná</div><div class="t-foot soft">Váš logopéd · odpovedá zvyčajne do 24 hodín</div></div>
    </div>
    <div style="flex:1;display:grid;place-items:center"><div style="max-width:280px;text-align:center">
      <div style="display:flex;justify-content:center;color:var(--soft)">${ic('chat')}</div>
      <div class="t-head" style="margin-top:12px">Zatiaľ žiadne správy</div>
      <p class="t-body soft" style="margin-top:6px">Napíšte, ako sa vám doma darí, alebo sa spýtajte na cvičenie.</p>
    </div></div>
  </div>
  <div class="composer"><div class="input focus" style="padding:11px 16px;align-items:flex-start">Dobrý deň, chcem sa spýtať na cvičenie so slabikami.</div><div class="send">${ic('send')}</div></div>
  ${tabs(2, false)}`)

/* ---------------- desktop ---------------- */
const desk = (id, name, sub, inner, cls = '') => `
<section class="cell" id="${id}"><h2><b>${id}</b>${name} <span>${sub ? '· ' + sub : ''}</span></h2>
<div class="desk ${cls}">${inner}</div></section>`
const tRail = (on) => `<aside class="rail">
    <div class="wm">Evolvea<small>Portál logopéda</small></div>
    <div class="rl ${on === 0 ? 'on' : ''}">${ic('users')}Rodiny<em>2</em></div>
    <div class="rl ${on === 1 ? 'on' : ''}">${ic('library')}Knižnica</div>
    <div class="rl ${on === 2 ? 'on' : ''}">${ic('mail')}Pozvánky</div>
    <div class="rl ${on === 3 ? 'on' : ''}">${ic('coin')}Provízie</div>
    <div class="rf">
      <div class="who"><i class="av md">K</i><div>Mgr. Katarína Novotná<small>Logopéd</small></div></div>
      <div class="rl">${ic('globe')}Slovenčina</div>
      <div class="rl">${ic('logout')}Odhlásiť sa</div>
    </div>
  </aside>`
const pRail = (on) => `<aside class="rail">
    <div class="wm">Evolvea</div>
    <div class="rl ${on === 0 ? 'on' : ''}">${ic('book')}Cvičenia</div>
    <div class="rl ${on === 1 ? 'on' : ''}">${ic('bars')}Pokrok</div>
    <div class="rl ${on === 2 ? 'on' : ''}">${ic('chat')}Správy<em>1</em></div>
    <div class="rl ${on === 3 ? 'on' : ''}">${ic('user')}Profil</div>
  </aside>`
const adh = (d, t) => `<div class="adh"><span>${d} z ${t}</span><div class="meter"><i style="width:${Math.round(d / t * 100)}%"></i></div></div>`
const fam = (i, n, age, par, st, d, t, sub) => `<div class="tr" style="--cols:minmax(0,1.15fr) minmax(0,.9fr) minmax(0,1.7fr) 110px 150px 20px">
  <div class="who2"><i class="av md">${i}</i><div style="min-width:0"><div class="ti">${n}</div><div class="me">${age}</div></div></div>
  <div class="soft">${par}</div><div>${st}</div>${adh(d, t)}<div class="soft">${sub}</div>${ic('right', 'chev')}</div>`
const famHead = (c3) => `<div class="tr th" style="--cols:minmax(0,1.15fr) minmax(0,.9fr) minmax(0,1.7fr) 110px 150px 20px"><div>Dieťa</div><div>Rodič</div><div>${c3}</div><div>Tento týždeň</div><div>Predplatné</div><div></div></div>`

const P = desk('p', 'Logopéd · Rodiny', 'triáž', `${tRail(0)}
  <div class="main">
    <div class="phd"><div><h1 class="t-large">Vaše rodiny</h1><p class="t-body soft" style="margin-top:6px">Najprv rodiny, pri ktorých má zmysel ozvať sa. Ostatné cvičia podľa plánu.</p></div>
      <div class="btn auto">${ic('plus')}Nová pozvánka</div></div>
    <div class="group stats four" style="margin-top:22px">
      <div><b>12</b><span>rodín v starostlivosti</span></div><div><b>8</b><span>cvičilo tento týždeň</span></div>
      <div><b>3</b><span>vyžadujú pozornosť</span></div><div><b>2</b><span>neprečítané správy</span></div>
    </div>
    ${sect('Vyžadujú pozornosť', '3 rodiny')}
    <div class="group">${famHead('Dôvod')}
      ${fam('M', 'Miško', '7 rokov', 'Jana Kováčová', '<div class="tags"><span class="tag lead">9 dní bez cvičenia</span><span class="tag">neprečítaná správa</span></div>', 0, 6, 'Skúšobné, 5 dní')}
      ${fam('E', 'Ela', '6 rokov', 'Peter Hruška', '<div class="tags"><span class="tag lead">pod týždenným plánom</span><span class="tag">neprečítaná správa</span></div>', 2, 8, 'Platí')}
      ${fam('T', 'Tobias', '9 rokov', 'Lucia Benková', '<div class="tags"><span class="tag">cvičenie sa spomalilo</span></div>', 2, 5, 'Platí')}
    </div>
    ${sect('Ostatné rodiny', '9 rodín')}
    <div class="group">${famHead('Posledná aktivita')}
      ${fam('N', 'Nina', '8 rokov', 'Zuzana Malá', '<span class="soft">dnes · Rozhovor „Čí je dáždnik?“</span>', 5, 6, 'Platí')}
      ${fam('O', 'Oliver', '7 rokov', 'Martin Dudáš', '<span class="soft">včera · Detektív slabík</span>', 6, 6, 'Platí')}
      ${fam('S', 'Sofia', '10 rokov', 'Eva Tóthová', '<span class="soft">včera · Poradie obrázkov</span>', 3, 5, 'Platí')}
      ${fam('J', 'Jakub', '6 rokov', 'Ivana Šimková', '<span class="soft">zatiaľ necvičili · prepojení 2. 12.</span>', 0, 4, 'Skúšobné, 12 dní')}
      <div class="tr" style="--cols:1fr;min-height:48px"><span class="a">Zobraziť všetkých 9</span></div>
    </div>
  </div>`)

const spark = (pts) => `<svg class="spark" viewBox="0 0 72 22"><polyline points="${pts}"/></svg>`
const dom = (n, c, pct, pts, tr) => `<div class="tr" style="--cols:minmax(0,1.4fr) 80px 70px 84px 90px;min-height:48px"><div class="ti">${n}</div><div class="r">${c}</div><div class="r" style="font-weight:600">${pct}</div>${spark(pts)}<div class="soft r">${tr}</div></div>`
const ses = (d, ti, me, tail) => `<div class="tr" style="--cols:86px minmax(0,1fr) 130px 20px"><div class="soft num">${d}</div><div style="min-width:0"><div class="ti">${ti}</div><div class="me">${me}</div></div><div style="justify-self:end">${tail}</div>${ic('down', 'chev')}</div>`
const qa = (g, q, t, quote) => `<div class="qa"><i class="glyph ${g}"></i><div><div>${q}</div><div class="t-foot soft" style="margin-top:2px">${t}</div>${quote ? `<div class="r-quote" style="margin-top:4px">${quote}</div>` : ''}</div></div>`
const goal = (ti, me, cur, tgt) => `<div style="padding:12px 16px;border-top:1px solid var(--line)"><div class="t-row" style="font-size:15px">${ti}</div><div class="t-foot soft num">${me}</div><div class="meter goal"><i style="width:${cur}%"></i><u style="left:${tgt}%"></u></div></div>`
const Q = desk('q', 'Logopéd · Detail dieťaťa', 'výsledky, plán, ciele', `${tRail(0)}
  <div class="main">
    <div class="crumb">${ic('left')}Všetky rodiny</div>
    <div class="phd"><div style="display:flex;gap:16px;align-items:center"><i class="av lg">M</i><div><h1 class="t-large">Miško</h1><p class="t-body soft" style="margin-top:2px">7 rokov · rodič Jana Kováčová · Skúšobné, ešte 5 dní</p></div></div>
      <div style="display:flex;gap:10px"><div class="btn auto sec">${ic('print')}Správa o priebehu</div><div class="btn auto">Upraviť plán</div></div></div>
    <div class="cols2" style="margin-top:24px">
     <div>
      <div class="group stats four">
        <div><b>42</b><span>cvičení za 90 dní</span></div><div><b>78 <small>%</small></b><span>priemerná úspešnosť</span></div>
        <div><b>31</b><span>použitých pomôcok</span></div><div><b>6</b><span>rozhovorov</span></div>
      </div>
      ${sect('Oblasti rozvoja', 'posledných 90 dní')}
      <div class="group">
        <div class="tr th" style="--cols:minmax(0,1.4fr) 80px 70px 84px 90px"><div>Oblasť</div><div class="r">Cvičenia</div><div class="r">Priemer</div><div>Priebeh</div><div class="r">Zmena</div></div>
        ${dom('Hlásky a zvuky', 18, '74 %', '1,16 13,14 25,15 37,10 49,9 61,7 71,6', '+12 b.')}
        ${dom('Pamäť', 11, '85 %', '1,8 13,7 25,9 37,6 49,7 61,6 71,6', 'bez zmeny')}
        ${dom('Pozornosť', 7, '69 %', '1,9 13,10 25,9 37,12 49,13 61,12 71,14', '−6 b.')}
      </div>
      ${sect('Rozhovory rodič–dieťa', '6 rozhovorov · 41 otázok')}
      <div class="group" style="padding:16px">
        ${bar(21, 14, 6, false)}
        <div class="legend" style="margin-top:10px"><span><i class="glyph sm s"></i>Silná odpoveď 21</span><span><i class="glyph sm p"></i>Čiastočná 14</span><span><i class="glyph sm n"></i>Potrebuje oporu 6</span></div>
      </div>
      ${sect('Posledné cvičenia')}
      <div class="group">
        ${ses('Dnes 17:40', 'Detektív slabík', 'Hlásky a zvuky · s pomocou · 6 min', '<span class="num" style="font-weight:600">7 / 8</span> <span class="soft t-foot">· 1 pomôcka</span>')}
        <div class="tr" style="--cols:86px minmax(0,1fr) 130px 20px;background:var(--raised)"><div class="soft num">Dnes 17:05</div><div style="min-width:0"><div class="ti">Mačiatko na strome <span class="tag" style="margin-left:6px;vertical-align:1px">Rozhovor</span></div><div class="me">Príbehy a porozumenie · 8 otázok · 12 min</div></div><div style="justify-self:end">${bar(4, 3, 1)}</div>${ic('up', 'chev')}</div>
        <div style="padding:4px 16px 14px 118px;background:var(--raised)">
          ${qa('s', 'Kde sa Mila hrala, keď začula mňaukanie?', 'Vybavenie · Silná odpoveď', '')}
          ${qa('p', 'Prečo mačiatko vybehlo na strom?', 'Otázka čo–prečo · Čiastočná · rodič vybral príklad', '„Uvidelo motýľa a bežalo za ním.“')}
          ${qa('n', 'Stalo sa ti niekedy, že si sa bál a niekto ti pomohol?', 'Prepojenie so životom · Potrebuje oporu', '')}
          <div class="a t-call" style="margin-top:6px">Zobraziť všetkých 8 otázok</div>
          <div class="note t-call" style="margin-top:12px;background:var(--surface)"><span class="soft">Poznámka rodiča:</span> Pri otázkach „prečo“ potrebuje čas, potom odpovie sám.</div>
        </div>
        ${ses('St 2. 12.', 'Poradie obrázkov', 'Pamäť · samostatne · 5 min', '<span class="num" style="font-weight:600">5 / 6</span>')}
        ${ses('St 2. 12.', 'Prvá hláska v slove', 'Hlásky a zvuky · s pomocou · 7 min', '<span class="num" style="font-weight:600">5 / 8</span> <span class="soft t-foot">· 3 pomôcky</span>')}
      </div>
     </div>
     <div>
      <div class="sect" style="margin-top:0"><h3>Aktuálny plán</h3><span class="a">Upraviť</span></div>
      <div class="group">
        <div style="padding:12px 16px"><div class="t-row" style="font-weight:600">Hlásky a rytmus</div><div class="t-foot soft">aktívny od 30. 11. · 4 z 9 tento týždeň</div></div>
        ${[['Prvá hláska v slove', '3× · s pomocou', '1 z 3'], ['Detektív slabík', '2× · s pomocou', '2 z 2'], ['Poradie obrázkov', '2× · samostatne', '1 z 2'], ['Stratený balón', '2× · rozhovor', '0 z 2']].map(r => `<div class="kv2 nb" style="border-top:1px solid var(--line);min-height:52px"><div style="min-width:0"><div style="font-weight:500">${r[0]}</div><div class="t-foot soft">${r[1]}</div></div><b class="num" style="font-weight:500">${r[2]}</b></div>`).join('')}
      </div>
      <div class="sect"><h3>Ciele terapie</h3><span class="a">Pridať cieľ</span></div>
      <div class="group">
        <div style="margin-top:-1px">${goal('Samostatne určí prvú hlásku v slove', '74 % → cieľ 80 % · do 31. 1.', 74, 80)}${goal('Prerozpráva krátky príbeh v troch krokoch', 'zatiaľ bez dát (14 dní)', 0, 70)}</div>
      </div>
      <div class="sect"><h3>Správy s rodičom</h3><span class="t-foot" style="color:var(--accent);font-weight:600">1 nová</span></div>
      <div class="group" style="padding:14px 16px">
        <div class="thread"><div class="msg in" style="max-width:100%;font-size:14px;line-height:20px">Pri prvej hláske sa mu mýli M a N. Máme pokračovať, alebo sa vrátiť k slabikám?</div><div class="mt" style="margin-bottom:10px">Jana Kováčová · včera 19:24</div></div>
        <div style="display:grid;grid-template-columns:1fr 40px;gap:8px"><div class="input sm ph">Odpovedať…</div><div class="send off" style="width:40px;height:40px;border-radius:12px">${ic('send', 's20')}</div></div>
      </div>
      <div class="sect"><h3>Klinické poznámky</h3><span class="tag">${ic('lock', 's16')}&nbsp;Súkromné</span></div>
      <div class="group" style="padding:14px 16px"><div class="t-foot soft num">30. 11.</div><p class="t-call" style="margin-top:2px">Sykavky bez zmeny. Fonematické uvedomovanie: prvá hláska s oporou, M/N zamieňa. Plán: 3× týždenne prvá hláska, pridať rozhovor.</p><div class="a t-call" style="margin-top:8px">Nová poznámka</div></div>
     </div>
    </div>
  </div>`)

const lib = (ti, me, tag, added) => `<div class="tr" style="--cols:minmax(0,1fr) 36px;min-height:56px;padding-right:10px"><div style="min-width:0"><div class="ti">${ti}${tag ? ` <span class="tag" style="margin-left:6px;vertical-align:1px">${tag}</span>` : ''}</div><div class="me">${me}</div></div><div class="ib ${added ? '' : 'f'}" style="${added ? 'color:var(--soft)' : 'color:var(--text)'}">${ic(added ? 'tick' : 'plus')}</div></div>`
const pitem = (ti, me, n, sup) => `<div class="pitem"><div class="mv">${ic('up')}${ic('down')}</div><div style="min-width:0"><div class="t-row" style="font-size:15px">${ti}</div><div class="t-foot soft">${me}</div>
  <div class="ctl"><div class="stepper"><span>−</span><b>${n}</b><span>+</span></div><span class="t-foot soft" style="white-space:nowrap">× týž.</span>${sup === null ? '<span class="t-foot soft" style="margin-left:auto">Rozhovor · opora sa nenastavuje</span>' : `<div class="seg eq" style="margin-left:auto;width:236px;flex:none">${['Samostatne', 'S pomocou', 'S oporou'].map((s, i) => `<div class="${i === sup ? 'on' : ''}">${s}</div>`).join('')}</div>`}</div></div><div class="ib">${ic('close')}</div></div>`
const R = desk('r', 'Logopéd · Zostavenie plánu', 'knižnica vľavo, plán vpravo', `${tRail(0)}
  <div class="main">
    <div class="crumb">${ic('left')}Miško</div>
    <div class="phd"><div><h1 class="t-large">Plán pre Miška</h1><p class="t-body soft" style="margin-top:6px">Vyberte cvičenia, nastavte frekvenciu a mieru opory. Po zverejnení plán rodina hneď uvidí.</p></div>
      <div class="btn auto sec">Šablóny${ic('down')}</div></div>
    <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:32px;margin-top:8px;align-items:start">
      <div>
        ${sect('Knižnica cvičení', '93 cvičení')}
        <div class="input sm ph">${ic('search', 's18')}Hľadať cvičenie…</div>
        <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><span class="pill" style="box-shadow:inset 0 0 0 1.5px var(--accent);color:var(--accent)">Všetky</span><span class="pill" style="padding-right:14px">Rozhovory</span><span class="pill" style="padding-right:14px">Hlásky</span><span class="pill" style="padding-right:14px">Pamäť</span><span class="pill">Ďalšie${ic('down')}</span></div>
        <div class="day">Rozhovory rodič–dieťa · 20</div>
        <div class="group">
          ${lib('Mačiatko na strome', 'Príbehy a porozumenie · 6–8 rokov · 8 otázok · 13 min', 'Rozhovor')}
          ${lib('Stratený balón', 'Príbehy a porozumenie · 6–8 rokov · 6 otázok · 13 min', 'Rozhovor', true)}
          ${lib('Slovná hra: rýmy a slabiky', 'Slová a hlásky · 6–7 rokov · 7 otázok · 10 min', 'Rozhovor')}
        </div>
        <div class="day">Hlásky a zvuky · 14</div>
        <div class="group">
          ${lib('Prvá hláska v slove', '5–8 rokov · úroveň 1 · 8 úloh · 6 min', '', true)}
          ${lib('Detektív slabík', '5–7 rokov · úroveň 1 · 8 úloh · 6 min', '', true)}
          ${lib('Okienka na hlásky', '6–8 rokov · úroveň 2 · 6 úloh · 8 min', '')}
          ${lib('Rýmované dvojice', '5–7 rokov · úroveň 1 · 8 úloh · 5 min', 'vlastné')}
        </div>
      </div>
      <div>
        ${sect('Plán', '4 cvičenia')}
        <div class="group" style="padding:16px;background:var(--raised)">
          ${field('Názov plánu', 'Hlásky a rytmus', { cls: 'sm' })}
          ${field('Odkaz pre rodiča', 'Tento týždeň sa zameriavame na prvú hlásku. Slovo vždy povedzte pomaly.', { cls: 'area', })}
        </div>
        <div class="group" style="margin-top:12px">
          ${pitem('Prvá hláska v slove', 'Hlásky a zvuky · 6 min', 3, 1)}
          ${pitem('Detektív slabík', 'Hlásky a zvuky · 6 min', 2, 1)}
          ${pitem('Poradie obrázkov', 'Pamäť · 5 min', 2, 0)}
          ${pitem('Stratený balón', 'Rozhovor · Príbehy a porozumenie · 13 min', 2, null)}
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:20px;margin-top:16px">
          <p class="t-foot soft">Týždenne spolu 9 cvičení, asi 66 minút. Odporúčame 5 až 10.<br>Predchádzajúci plán sa archivuje, história zostáva.</p>
          <div class="btn auto" style="flex:none">Zverejniť plán</div>
        </div>
      </div>
    </div>
  </div>`)

const lrow = (ti, sum, dom_, age, lvl, items, min, tag) => `<div class="tr" style="--cols:minmax(0,1.6fr) minmax(0,1fr) 70px 70px 70px 50px 140px"><div style="min-width:0"><div class="ti">${ti}${tag ? ` <span class="tag" style="margin-left:6px;vertical-align:1px">${tag}</span>` : ''}</div><div class="me">${sum}</div></div><div class="soft el">${dom_}</div><div class="num">${age}</div><div class="num">${lvl}</div><div class="num">${items}</div><div class="num r">${min}</div><div style="display:flex;gap:4px;justify-content:flex-end"><span class="btn auto xs sec">Náhľad</span>${tag === 'Rozhovor' ? '' : `<span class="ib">${ic('copy')}</span>`}</div></div>`
const lhead = (c) => `<div class="tr th" style="--cols:minmax(0,1.6fr) minmax(0,1fr) 70px 70px 70px 50px 140px"><div>Cvičenie</div><div>Oblasť</div><div>Vek</div><div>Úroveň</div><div>${c}</div><div class="r">Min</div><div></div></div>`
const S = desk('s', 'Logopéd · Knižnica', 'zoznam, rozhovory ako samostatná skupina', `${tRail(1)}
  <div class="main">
    <div class="phd"><div><h1 class="t-large">Knižnica cvičení</h1><p class="t-body soft" style="margin-top:6px">73 overených cvičení, 20 rozhovorov rodič–dieťa a vaše vlastné.</p></div>
      <div class="btn auto">${ic('plus')}Vytvoriť cvičenie</div></div>
    <div style="display:flex;gap:10px;align-items:center;margin-top:22px">
      <div class="input sm ph" style="width:280px">${ic('search', 's18')}Hľadať…</div>
      <span class="pill">Oblasť: všetky${ic('down')}</span><span class="pill">Vek: 7 rokov${ic('down')}</span><span class="pill">Každá úroveň${ic('down')}</span>
      <span style="display:flex;align-items:center;gap:8px;font-size:14px;margin-left:6px;white-space:nowrap"><i class="switch" style="transform:scale(.8)"></i>len moje</span>
      <div class="seg eq" style="--n:2;width:160px;margin-left:auto"><div class="on">Zoznam</div><div>Mriežka</div></div>
    </div>
    ${sect('Rozhovory rodič–dieťa', '11 z 20 pre vek 7 rokov')}
    <div class="group">${lhead('Otázky')}
      ${lrow('Mačiatko na strome', 'Príbeh. Rozvíja: porozumenie príbehu, príčinné uvažovanie.', 'Príbehy a porozumenie', '6–8', '1', '8', '13', 'Rozhovor')}
      ${lrow('Stratený balón', 'Obrázkový príbeh. Rozvíja: rozprávanie podľa obrázkov.', 'Príbehy a porozumenie', '6–8', '1', '6', '13', 'Rozhovor')}
      ${lrow('Slovná hra: rýmy a slabiky', 'Slovná hra. Rozvíja: rým, delenie na slabiky.', 'Slová a hlásky', '6–7', '1', '7', '10', 'Rozhovor')}
      <div class="tr" style="--cols:1fr;min-height:48px"><span class="a">Zobraziť všetkých 11</span></div>
    </div>
    ${sect('Hlásky a zvuky', '14 cvičení')}
    <div class="group">${lhead('Úlohy')}
      ${lrow('Prvá hláska v slove', 'Dieťa počúva slovo a určí prvú hlásku.', 'Hlásky a zvuky', '5–8', '1', '8', '6', '')}
      ${lrow('Detektív slabík', 'Delenie slov na slabiky vytlieskavaním.', 'Hlásky a zvuky', '5–7', '1', '8', '6', '')}
      ${lrow('Okienka na hlásky', 'Eľkoninove okienka: jeden žetón za každú hlásku.', 'Hlásky a zvuky', '6–8', '2', '6', '8', '')}
      ${lrow('Rýmované dvojice', 'Vlastné cvičenie na rým.', 'Hlásky a zvuky', '5–7', '1', '8', '5', 'vlastné')}
    </div>
  </div>`)

const T = desk('t', 'Rodič · Cvičenia na počítači', 'navigačná lišta, stĺpec 640, bočný panel', `${pRail(0)}
  <div class="main" style="display:grid;grid-template-columns:minmax(0,640px) 300px;gap:48px;justify-content:center;align-items:start">
    <div>
      <div style="display:flex;justify-content:space-between;align-items:flex-end">
        <div><div class="t-foot soft">Dobrý večer</div><h1 class="t-large">Cvičenia</h1></div>
        <span class="pill child"><i class="av sm">M</i>Miško${ic('down')}</span>
      </div>
      <div class="card" style="margin-top:18px;display:grid;grid-template-columns:1fr auto;gap:20px;align-items:center">
        <div><div class="over acc">Ďalšie z plánu od logopéda</div><div class="t-title" style="margin-top:6px">Prvá hláska v slove</div><div class="t-body soft" style="margin-top:2px">Hlásky a zvuky · asi 6 min · s pomocou</div></div>
        <div class="btn sm" style="width:168px">Začať</div>
      </div>
      ${sect('Od logopéda dnes', '1 z 3')}
      <div class="group">
        ${prow('Detektív slabík', 'Hlásky a zvuky · Hotové dnes', true)}
        ${prow('Prvá hláska v slove', 'Hlásky a zvuky · asi 6 min')}
        ${prow('Stratený balón', 'Rozhovor · Príbehy a porozumenie · 10–15 min')}
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:34px"><h2 class="t-title">Rozhovory</h2><span class="pill">Vek 7 rokov${ic('down')}</span></div>
      <p class="t-foot soft" style="margin-top:4px">Môžete ich robiť kedykoľvek, aj nad rámec plánu od logopéda.</p>
      ${sect('Príbehy a porozumenie', '1 z 4', 'margin-top:18px')}
      <div class="group">
        ${row(1, 'Mačiatko na strome', 'Príbeh · 6–8 rokov · 10–15 min')}
        ${row(6, 'Stratený balón', 'Obrázkový príbeh · Hotové 28. 11.', true)}
        ${row(7, 'Pokazený bicykel', 'Príbeh · Rozpracované')}
      </div>
    </div>
    <div style="padding-top:62px">
      ${subnote('Skúšobné obdobie', 'Ešte 5 dní, potom 9,90 € mesačne.', 'Aktivovať')}
      <div class="sect" style="margin-top:22px"><h3>Tento týždeň</h3><span class="num">4 z 9</span></div>
      <div class="group">
        <div style="padding:14px 16px"><div class="over">Odkaz od logopéda</div><p class="t-call" style="margin-top:6px">Tento týždeň sa zameriavame na prvú hlásku. Slovo vždy povedzte pomaly.</p></div>
        <div class="srow" style="border-top:1px solid var(--line)"><span class="a">Celý plán</span><em>${ic('right')}</em></div>
      </div>
      <div class="sect" style="margin-top:22px"><h3>Váš logopéd</h3><span></span></div>
      <div class="group">
        <div class="row id" style="min-height:64px;grid-template-columns:40px 1fr"><i class="av">K</i><div><div class="ti">Mgr. Katarína Novotná</div><div class="me">odpovedá zvyčajne do 24 hodín</div></div></div>
        <div class="srow"><span class="a">Napísať správu</span><em><i style="width:8px;height:8px;border-radius:50%;background:var(--accent)"></i>1 nová</em></div>
      </div>
    </div>
  </div>`)

const U = desk('u', 'Prihlásenie na počítači', 'dvojstĺpcový rám bez obrázkov', `
  <div style="display:grid;grid-template-columns:520px 1fr;min-height:720px">
    <div class="authp">
      <span class="wm">Evolvea</span>
      <div style="margin:auto 0">
        <h2 class="t-large" style="text-wrap:balance;max-width:360px">Logopedická terapia, ktorá pokračuje aj doma</h2>
        <div class="trust" style="margin-top:28px;max-width:360px">
          <div>${ic('calendar')}<span>Cvičenia na mieru od vášho logopéda.</span></div>
          <div>${ic('speech')}<span>20 rozhovorov, ktoré rozvíjajú reč a myslenie.</span></div>
          <div>${ic('lock')}<span>Súkromne a bezpečne. Údaje sú uložené v EÚ.</span></div>
        </div>
      </div>
      <span class="t-foot soft">Evolvea nenahrádza odbornú starostlivosť.</span>
    </div>
    <div style="padding:20px 28px;display:flex;flex-direction:column">
      <div style="display:flex;justify-content:flex-end;gap:8px"><span class="pill" style="height:32px">${ic('globe')}SK${ic('down')}</span></div>
      <div style="width:400px;margin:auto">
        <h1 class="t-large">Prihlásenie</h1>
        <p class="t-body soft" style="margin-top:8px">Pokračujte tam, kde ste skončili.</p>
        <div style="margin-top:28px">${field('E-mail', 'jana.kovacova@example.sk', { cls: 'focus' })}${field('Heslo', '', {})}</div>
        <div class="link" style="justify-content:flex-end;margin-top:2px">Zabudnuté heslo?</div>
        <div class="btn" style="margin-top:10px">Prihlásiť sa</div>
        <p class="t-body soft" style="text-align:center;margin-top:22px">Ešte nemáte účet? <span class="a">Zaregistrujte sa</span></p>
      </div>
    </div>
  </div>`, 'plain')

const head = src.slice(0, src.indexOf('<style>') + 7).replace('Finálny dizajn', 'Web · nové obrazovky')
const defs = src.slice(src.indexOf('<svg width="0"'), src.indexOf('</defs>'))
const html = `${head}${css}${extra}</style>
</head>
<body>
${defs}${symbols}  </defs>
</svg>
<header class="sheet-head">
  <h1>Evolvea · Web · nové obrazovky</h1>
  <p>Doplnok k design/final-mockup.html z evolvea_app: obrazovky, ktoré má web, ale nová aplikácia nie. Rovnaké tokeny, písma, komponenty a päť pravidiel. Špecifikácia: design/DESIGN-WEB.md. Rodič 390 × 844 (a … o), počítač 1280 (p … u); jedna obrazovka cez #a … #u.</p>
</header>
<main class="board">
${[A, C, E, B, D, F, O, G, H, J, K, L, M, N, I].join('\n')}
</main>
<h2 class="band">Počítač<span>logopéd: hustejšie rozloženie pre počítač · rodič: navigačná lišta, stredový stĺpec a bočný panel</span></h2>
<main class="board wide">
${[P, Q, R, S, T, U].join('\n')}
</main>
<script>
(function(){var h=location.hash.replace('#','');if(!h)return;var el=document.getElementById(h);if(!el)return;document.body.classList.add('single');el.classList.add('on');})();
</script>
</body>
</html>
`
mkdirSync(OUT.replace(/\/[^/]+$/, ''), { recursive: true })
writeFileSync(OUT, html)
console.log('wrote', OUT, html.length)
