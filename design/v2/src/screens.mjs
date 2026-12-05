import {
  icon, sphere, useSphere, brand, childAv, ill, AREAS, AREA, EX, TRIED, IN_PROGRESS, DOMAIN,
  coverMark, sliverStyle, brandPanel,
} from "./parts.mjs";

/* ---------------- shell ---------------- */
const NAV = [
  ["home", "Cvičenia", "grid"],
  ["progress", "Pokrok", "path"],
  ["messages", "Správy", "chat"],
  ["profile", "Profil", "user"],
];
function rail(active) {
  return `<aside class="rail">${brand()}
  <nav>${NAV.map(([k, l, i]) => `<a class="${k === active ? "on" : ""}">${icon(i)}${l}${k === "messages" ? '<span class="cnt" aria-label="1 nová správa"></span>' : ""}</a>`).join("")}</nav>
  <div class="rail-foot">
    <a class="rail-card ${active === "method" ? "on" : ""}">${useSphere("sph-s", "rc-orb")}<span class="kicker plain">O metóde</span><span class="rc-t">13 vedeckých zdrojov</span><span class="rc-l">Ako rozhovory fungujú${icon("chevR")}</span></a>
    <div class="who flat">${childAv()}<span><b>Miško</b><i>7 rokov</i></span>${icon("chevD", "s")}</div>
  </div></aside>`;
}
function tabbar(active) {
  return `<nav class="tabbar">${NAV.map(([k, l, i]) => `<a class="${k === active ? "on" : ""}"><span class="${k === "messages" ? "badge" : ""}">${icon(i)}</span>${l}</a>`).join("")}</nav>`;
}
function mtop() {
  return `<div class="mtop">${brand()}<span class="who">${childAv()}Miško</span></div>`;
}
function shell(active, inner, { top = true, tabs = true } = {}) {
  return `<div class="screen"><div class="shell">${rail(active)}<div class="col"><main class="main">${top ? mtop() : ""}${inner}</main>${tabs ? tabbar(active) : ""}</div></div></div>`;
}

/* ---------------- shared bits ---------------- */
export function cover(n, cls = "") {
  const [, , , , area, pic] = EX[n];
  if (pic) return `<div class="cover pic a-${area} ${cls}"><img src="${ill(pic)}" alt=""></div>`;
  return `<div class="cover gen a-${area} ${cls}"><span class="dots"></span>${useSphere("sph-s", "arc").replace('class="arc"', `class="arc" style="${sliverStyle(n)}"`)}${coverMark(n)}</div>`;
}
function xcard(n) {
  const [title, fmt, age, time, area] = EX[n];
  return `<a class="xcard a-${area}">${cover(n)}<div class="body"><div class="t-card">${title}</div><div class="meta">${fmt}<i class="dotsep"></i>${time} min</div></div></a>`;
}
const glyph = (t) => `<i class="g ${t}"></i>`;
const prints = (a, b, c) =>
  `<div class="prints"><img class="p3" src="${ill(c)}" alt=""><img class="p2" src="${ill(b)}" alt=""><img class="p1" src="${ill(a)}" alt=""></div>`;
const authors = (list) => `<div class="authors">${list.map(([n, y]) => `<span class="srcchip"><b>${n}</b>${y}</span>`).join("")}</div>`;

/* ======================= 1 · ONBOARDING ======================= */
export function onboarding() {
  return `<div class="screen"><div class="onb">
  <div class="bpanel">
    <div class="bp-clip">${brandPanel()}</div>
    <div class="bp-top"><span class="brand on-blue">${brandMark()}Evolvea</span><a class="bp-login">Prihlásiť sa</a></div>
    <span class="qb q1">Prečo si to myslíš?</span>
    <span class="qb q2">Ako to vieš?</span>
    <div class="fcard f-ex a-logic"><img src="${ill("ex15-1")}" alt=""><div><b>Čo sem nepatrí?</b><span>Logika · 8–12 min</span></div></div>
    <div class="fcard f-say"><p class="kicker plain">${icon("chat", "xs")}Povedzte</p><p class="read">„Dobrý nápad! Aj takto sa dá triediť. Patrilo by sem auto?“</p></div>
  </div>
  <div class="onb-side">
    <div class="top"><span class="brand m-only">${brandMark()}Evolvea</span><a class="link">Prihlásiť sa</a></div>
    <div class="copy">
      <p class="kicker">Pre rodičov detí od 6 do 12 rokov</p>
      <h1 class="d-xl">Desať minút rozhovoru, ktoré rozvíjajú reč aj&nbsp;myslenie.</h1>
      <p class="t-body lede">Vy čítate a pýtate sa, dieťa rozpráva. Ku každej odpovedi dostanete ďalšiu vetu.</p>
      <div class="stats">
        <div><span class="num">20</span><span class="t-cap">rozhovorov</span></div>
        <div><span class="num">10<small> min</small></span><span class="t-cap">na večer</span></div>
        <div><span class="num">13</span><span class="t-cap">vedeckých zdrojov</span></div>
      </div>
      ${authors([["Whitehurst", "1988"], ["Wood a kol.", "1976"], ["Flavell", "1979"]])}
    </div>
    <div class="foot">
      <a class="btn block">Pokračovať ${icon("arrowR")}</a>
      <div class="frow"><div class="steps"><i class="on"></i><i></i><i></i><span class="t-cap">1 z 3</span></div><p class="safe">${icon("lock")}Údaje v EÚ · len krstné meno</p></div>
    </div>
  </div>
</div></div>`;
}
function brandMark() {
  return `<svg class="mark" viewBox="0 0 1024 1024" aria-hidden="true"><rect width="1024" height="1024" fill="#23649f"/><g transform="translate(504 566) scale(1.26) translate(-512 -512)"><g fill="#f4c25a"><path d="M480.9 371.1Q480.9 360.4 464.4 346.6A74 74 0 1 1 559.6 346.6Q543.1 360.4 543.1 371.1Q543.1 378.7 535.5 378.7H488.5Q480.9 378.7 480.9 371.1Z"/><rect x="480.9" y="387.2" width="62.2" height="22.8" rx="11.4"/></g><g fill="#fbfaf6"><circle cx="411" cy="518" r="90"/><circle cx="612" cy="523" r="85"/><path d="M329.2 695.3V694.5A81.8 69.5 0 0 1 492.8 694.5V725.7Q492.8 741.7 476.8 740.9A560 560 0 0 1 344.4 716.3Q329.2 711.3 329.2 695.3Z"/><path d="M534.7 725.5V690.7A77.3 65.7 0 0 1 689.3 690.7V697.2Q689.3 713.2 674 718A560 560 0 0 1 550.7 740.7Q534.7 741.5 534.7 725.5Z"/></g></g></svg>`;
}

/* ======================= 2 · HOME ======================= */
export function home() {
  const planItems = [
    ["Prvá hláska", "phonemic_awareness", "5 min", true],
    ["Slová s hláskou R", "articulation", "5 min", false],
    ["Zapamätaj si poradie", "working_memory", "5 min", false],
  ];
  const ptile = ([t, d, m, done]) => {
    const D = DOMAIN[d];
    return `<a class="ptile a-${D.fam} ${done ? "done" : ""}"><span class="tile s">${icon(D.icon)}</span><span class="t-card">${t}</span>${
      done ? `<span class="st">${icon("check")}Dnes</span>` : `<span class="st">${D.name}<i class="dotsep"></i>${m}</span>`
    }</a>`;
  };
  const chapters = AREAS.map(
    (a) => `<section class="chapter a-${a.key}">
      <div class="ch-h"><span class="tile s">${icon(a.icon)}</span><h3 class="d-s">${a.name}</h3><span class="cnt">${a.ids.length}</span></div>
      <div class="xgrid">${a.ids.map(xcard).join("")}</div></section>`
  ).join("");
  const inner = `
  <header class="greet"><p class="kicker">Piatok 5. decembra</p><h1 class="d-l">Dobrý večer, Jana.</h1></header>
  <div class="home-top">
    <article class="hero a-logic">
      <div class="hero-art">${prints("ex15-1", "ex15-2", "ex15-3")}</div>
      <div class="hb">
        <div class="row"><span class="tag">${icon("shapes")}Logika</span><span class="t-cap">Rozpracované včera</span></div>
        <h2 class="d-l h-title">Čo sem nepatrí?</h2>
        <div class="pos"><div class="prog"><i class="on"></i><i class="on"></i><i class="now"></i><i></i><i></i><i></i><i></i><i></i></div><span class="t-cap">Otázka 3 z 8 · asi 6 minút</span></div>
        <a class="btn block">Pokračovať ${icon("arrowR")}</a>
      </div>
    </article>
    <section class="card ther-card">
      <div class="head"><span class="av init">JK</span><div style="flex:1;min-width:0"><div class="t-card">Od logopédky</div><div class="t-cap">Mgr. Jana Kováčová</div></div><a class="link">Plán${icon("chevR")}</a></div>
      <p class="quote">Tento týždeň hlavne hláska R. Stačí päť minút pred večerou.</p>
      <div class="shelf">${planItems.map(ptile).join("")}</div>
    </section>
  </div>
  <section class="sec">
    <div class="sec-h"><div><p class="kicker">Kedykoľvek</p><h2 class="d-m">Rozhovory</h2></div><span class="chip">${icon("child")}Pre 7 rokov${icon("chevD")}</span></div>
    <div class="filters"><span class="chip on">Všetky · 20</span>${AREAS.map((a) => `<span class="chip area a-${a.key}"><i class="dot"></i>${a.name}</span>`).join("")}</div>
    ${chapters}
  </section>
  <a class="card teaser sec"><div><p class="kicker">O metóde</p><p class="d-s">Postavené na 13&nbsp;vedeckých zdrojoch.</p></div><span class="go">${icon("arrowR")}</span>${useSphere("sph-m")}</a>`;
  return shell("home", inner);
}

/* ======================= 3 · DETAIL cv-15 ======================= */
export function detail() {
  const thumbs = [1, 2, 3, 4, 5, 6].map((k) => `<img class="${k === 1 ? "on" : ""}" src="${ill("ex15-" + k)}" alt="">`).join("");
  const inner = `
  <a class="back">${icon("arrowL")}Cvičenia</a>
  <div class="det a-logic">
    <div class="det-left">
      <div class="det-cover">${prints("ex15-1", "ex15-4", "ex15-6")}<span class="pill">${icon("image")}6 obrázkov</span></div>
      <div class="thumbs">${thumbs}</div>
    </div>
    <div class="det-info">
      <div class="row"><span class="tag">${icon("shapes")}Logika</span><span class="t-cap">Hádanka na triedenie</span></div>
      <h1 class="d-xl">Čo sem nepatrí?</h1>
      <p class="t-body lede">Jeden obrázok je navyše. Dieťa hľadá pravidlo a&nbsp;vysvetlí ho.</p>
      <div class="facts3">
        <div>${icon("child")}<b>6–8</b><span>rokov</span></div>
        <div>${icon("clock")}<b>8–12</b><span>minút</span></div>
        <div>${icon("qbubble")}<b>8</b><span>otázok</span></div>
      </div>
      <div class="dock"><a class="btn block">Začať rozhovor</a><p class="t-cap pause">${icon("info", "xs")}Môžete kedykoľvek prerušiť a pokračovať neskôr.</p></div>
      <div class="blk"><span class="h-label">Rozvíja</span>
        <div class="tags"><span class="chip">Triedenie</span><span class="chip">Zdôvodňovanie</span><span class="chip">Pružné myslenie</span><span class="chip">Slovná zásoba</span></div></div>
      <div class="blk"><span class="h-label">Pred začiatkom</span>
        <div class="before"><div>${icon("people")}Sadnite si vedľa seba</div><div>${icon("phone")}Obrázky ukážte dieťaťu</div><div>${icon("speaker")}Otázky čítajte nahlas</div></div></div>
      <div class="card research"><div class="rh"><span class="t-card">Prečo to funguje</span>${icon("chevD", "s")}</div>
        <p class="t-small">Dieťa samo hľadá pravidlo a obhajuje ho. Vy sa pýtate, odpoveď neprezradíte.</p>
        ${authors([["Whitehurst", "1988 · dialogické čítanie"], ["Wood a kol.", "1976 · postupná opora"], ["EEF", "2021 · metakognícia"]])}</div>
    </div>
  </div>`;
  return shell("home", inner, { top: false, tabs: false });
}

/* ======================= 4 · PLAYER (question, tier chosen) ======================= */
export function player() {
  const dots = [1, 2, 3, 4, 5, 6].map((k) => `<i class="${k === 2 ? "on" : ""}"></i>`).join("");
  return `<div class="screen"><div class="player a-logic">
  <div class="ptop">
    <span class="ib">${icon("x")}</span>
    <div class="pt-title"><b>Čo sem nepatrí?</b><span class="tag">${icon("shapes")}Logika</span></div>
    <div class="pt-prog"><div class="prog"><i class="on"></i><i class="on"></i><i class="now"></i><i></i><i></i><i></i><i></i><i></i></div><span class="t-cap">Otázka 3 z 8</span></div>
    <span class="ib aa">Aa</span>
  </div>
  <div class="pwrap">
    <div class="pic-pane">
      <div class="frame"><img src="${ill("ex15-2")}" alt="Stolička, stôl, rozsvietená lampa a lopta."><span class="expand" aria-label="Na celú obrazovku">${icon("image", "xs")}</span></div>
      <div class="cap"><span>Obrázok 2 z 6 · ukážte dieťaťu</span><span class="pdots">${dots}</span></div>
    </div>
    <div class="pbody">
      <div class="pq"><p class="kicker plain eyebrow">${icon("speaker", "xs")}Prečítajte nahlas</p><p class="read">Teraz sa pozri na sadu 2: stolička, stôl, lampa a lopta. Čo sem nepatrí a aké je tvoje pravidlo?</p></div>
      <div class="ans"><span class="h-label">Odpoveď dieťaťa</span>
      <div class="seg" role="radiogroup" aria-label="Odpoveď dieťaťa">
        <button>${glyph("strong")}Silná</button><button>${glyph("partial")}Čiastočná</button><button class="on" aria-checked="true">${glyph("needs")}Potrebuje oporu</button>
      </div></div>
      <div class="say"><div class="sh"><p class="kicker plain">${icon("chat", "xs")}Povedzte</p><span class="lvl">${glyph("needs")}Malá nápoveda</span></div>
        <p class="read">„Veľkosť si môžeme všímať. Ale je stolička vždy menšia ako stôl? Čo robíš s každou z týchto vecí?“</p></div>
      <button class="examples"><span>${icon("info", "s")}Príklady odpovedí a prečo</span>${icon("chevD", "s")}</button>
      <div class="dock"><span class="ib back2">${icon("arrowL")}</span><a class="btn block">Ďalšia otázka ${icon("arrowR")}</a></div>
    </div>
  </div>
</div></div>`;
}

/* ======================= 5 · PROGRESS (filled) ======================= */
export function progress() {
  const map = AREAS.map((a) => {
    let h = "";
    a.ids.forEach((n, k) => {
      const st = TRIED.has(n) ? "done" : n === IN_PROGRESS ? "half" : "todo";
      if (k) {
        const prevLit = TRIED.has(a.ids[k - 1]) && st !== "todo";
        h += `<i class="link-l ${prevLit ? "lit" : ""}"></i>`;
      }
      h += `<span class="node ${st}" title="${EX[n][0]}">${st === "done" ? icon("check") : ""}</span>`;
    });
    return `<div class="maprow a-${a.key}"><span class="lab">${icon(a.icon)}${a.name}</span><div class="nodes">${h}</div></div>`;
  }).join("");
  const week = [
    ["Po", ["stories"]], ["Ut", []], ["St", ["logic", "feelings"]], ["Št", ["sounds"]], ["Pi", ["sounds"], "today"], ["So", [], "future"], ["Ne", [], "future"],
  ].map(([d, s, c = ""]) => `<div class="day ${c}"><div class="col">${s.map((a) => `<i class="a-${a}"></i>`).join("")}</div><span class="lbl">${d}</span></div>`).join("");
  const hist = [
    ["Prvá hláska", "Dnes · 6 min", "sounds", "wave"],
    ["Hláskoví detektívi", "Štvrtok · 11 min", "sounds", "sounds"],
    ["Sušienky, ktoré sa nepodarili", "Streda · 14 min", "logic", "shapes"],
    ["Nové dievča v škole", "Streda · 12 min", "feelings", "heart"],
    ["Záhada v záhrade", "Pondelok · 13 min", "stories", "book"],
    ["Slovná hra: rýmy a slabiky", "Minulý týždeň · 9 min", "sounds", "sounds"],
  ].map(([t, w, a, i]) => `<div class="hrow a-${a}"><span class="tile s">${icon(i)}</span><div><div class="t-card">${t}</div><div class="t-cap">${w}</div></div>${icon("chevR", "s")}</div>`).join("");
  const tierTile = (cls, n, label, line) => `<div class="ttile ${cls}">${glyph(cls)}<span class="num">${n}</span><b>${label}</b><span class="t-cap">${line}</span></div>`;
  const inner = `
  <header class="pg-head">${sphere({ N: 300, rotY: 0.5, tilt: -0.3, lit: ["stories", "logic", "feelings", "sounds", "stories", "logic", "sounds", "stories"], dim: 0.85 })}
    <p class="kicker">Pokrok · Miško</p><h1 class="d-l">Spolu ste prešli osem rozhovorov.</h1><p class="t-body">Každý svetlý bod je jeden rozhovor.</p></header>
  <div class="pg-grid">
    <section class="card pad mapcard"><div class="card-h"><h2 class="t-title">Mapa rozhovorov</h2><span class="t-cap">20 v 5 oblastiach</span></div>
      <div class="map">${map}</div>
      <div class="legend"><span><i class="node done"></i>Vyskúšané</span><span><i class="node half"></i>Rozpracované</span><span><i class="node todo"></i>Ešte nie</span></div></section>
    <section class="card pad weekcard"><div class="card-h"><h2 class="t-title">Tento týždeň</h2><span class="t-cap">1. – 7. decembra</span></div><div class="week">${week}</div>
      <p class="t-cap" style="margin-top:14px">Aj jeden rozhovor do týždňa má zmysel.</p></section>
    <section class="card pad span2 anscard"><div class="card-h"><h2 class="t-title">Ako dieťa odpovedalo</h2><span class="t-cap">44 odpovedí</span></div>
      <div class="ttiles">${tierTile("strong", 21, "Silná", "celá odpoveď")}${tierTile("partial", 14, "Čiastočná", "na dobrej ceste")}${tierTile("needs", 9, "Potrebuje oporu", "pozvánka pomôcť")}</div>
      <p class="t-cap note">${icon("info", "xs")}Úroveň opisuje odpoveď, nie dieťa. Žiadna nie je horšia.</p></section>
    <section class="card pad span2"><div class="card-h"><h2 class="t-title">Posledné rozhovory</h2><a class="link">Všetky${icon("chevR")}</a></div><div class="hist">${hist}</div></section>
  </div>
  <p class="priv t-cap">${icon("lock")}Vidíte len vy a vaša logopédka.</p>`;
  return shell("progress", inner);
}

/* ======================= 6 · PROGRESS (empty) ======================= */
export function progressEmpty() {
  const ghostMap = AREAS.map((a) => `<div class="gm-row a-${a.key}">${a.ids.map(() => `<i></i>`).join("")}</div>`).join("");
  const inner = `
  <div class="empty">
    <div class="orbwrap">${sphere({ N: 360, rotY: 1.2, tilt: -0.35, dim: 0.5 })}<span class="seed"></span></div>
    <div class="left">
      <div class="txt"><p class="kicker">Pokrok</p><h1 class="d-l">Prvý rozhovor vás čaká.</h1><p class="t-body">Po každom rozhovore sa tu rozsvieti jeden bod.</p><p class="nb">${icon("check", "xs")}Bez bodov a bez známok.</p></div>
      <div class="card start a-stories">${cover(1)}<div class="st-b"><span class="t-cap">Na začiatok</span><span class="t-title">Mačiatko na strome</span><span class="t-cap">Príbeh · 10–15 min</span></div></div>
      <a class="btn block">Začať prvý rozhovor</a>
      <div class="ghostmap"><span class="t-cap">Tu sa časom ukáže mapa všetkých 20 rozhovorov</span><div class="gm">${ghostMap}</div></div>
    </div>
  </div>`;
  return shell("progress", inner);
}

/* ======================= 7 · O METÓDE ======================= */
export function method() {
  const pic = {
    read: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M24 15c-4.8-3.4-10.8-4.2-17-2.6v24c6.2-1.6 12.2-.8 17 2.6 4.8-3.4 10.8-4.2 17-2.6v-24c-6.2-1.6-12.2-.8-17 2.6zM24 15v24"/><path d="M11 20.5c2.6-.6 5.4-.4 8 .6M11 26c2.6-.6 5.4-.4 8 .6M29 21c2.6-1 5.4-1.2 8-.6" stroke-opacity=".45"/><path d="M33 6.5c1.6 1.2 1.6 3.3 0 4.5M37 4c3 2.6 3 6.9 0 9.5" stroke="var(--accent)"/></svg>`,
    ask: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M40 22a15 15 0 0 1-21.8 13.4L9 38l2.2-8.4A15 15 0 1 1 40 22z"/><path d="M20.5 18.5a4 4 0 1 1 5.8 3.6c-1.2.6-1.8 1.4-1.8 2.6M24.5 29.5v.2" stroke="var(--accent)" stroke-width="1.8"/></svg>`,
    tap: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M13 17a9 9 0 1 1 18 0c0 5.6-5.4 7.6-5.4 13a5 5 0 0 1-9.2 2.8M17.6 18.6a3.6 3.6 0 0 1 7.2 0"/><circle cx="38" cy="14" r="3.6" fill="var(--strong-mark)" stroke="none"/><circle cx="38" cy="25" r="3" stroke="var(--partial-mark)"/><path d="M38 21.4a3.6 3.6 0 0 0 0 7.2z" fill="var(--partial-mark)" stroke="none"/><circle cx="38" cy="36" r="3" stroke="var(--needs-mark)" stroke-width="1.6"/></svg>`,
    say: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 12.5A4.5 4.5 0 0 1 12.5 8h23A4.5 4.5 0 0 1 40 12.5v15a4.5 4.5 0 0 1-4.5 4.5H20l-8 7v-7h.5A4.5 4.5 0 0 1 8 27.5z" fill="var(--accent-tint)"/><path d="M15 16.5h18M15 22h12" stroke="var(--accent)" stroke-width="1.8"/></svg>`,
  };
  const steps = [
    ["01", "Prečítajte", "Príbeh nahlas, obrázok ukážte.", pic.read],
    ["02", "Spýtajte sa", "Jedna otázka naraz.", pic.ask],
    ["03", "Ťuknite", "Čomu sa odpoveď podobala?", pic.tap],
    ["04", "Povedzte", "Vetu, ktorou nadviažete.", pic.say],
  ].map(([n, t, b, p]) => `<div class="step"><div class="pic">${p}</div><div><span class="n">${n}</span><h3>${t}</h3><p class="t-small">${b}</p></div></div>`).join("");
  const pillars = [
    ["stories", "book", "Dialogické čítanie", "Dieťa rozpráva, vy sa pýtate.", [["Whitehurst", "1988"], ["WWC", "2007"]]],
    ["logic", "route", "Postupná opora", "Nápoveda len tam, kde treba.", [["Wood a kol.", "1976"], ["Vygotskij", "1978"]]],
    ["thinking", "bulb", "Metakognícia", "Premýšľať o vlastnom myslení.", [["Flavell", "1979"], ["EEF", "2021"]]],
  ].map(([a, i, t, b, au]) => `<div class="card pillar a-${a}"><span class="tile">${icon(i)}</span><div><h4>${t}</h4><p class="t-small">${b}</p>${authors(au)}</div></div>`).join("");
  const inner = `
  <header class="m-hero">${sphere({ N: 360, rotY: 2.2, tilt: -0.28, arcs: 2, words: [], seed: 5 })}
    <p class="kicker">O metóde</p>
    <h1 class="d-xxl">Rozhovor, nie&nbsp;test.</h1>
    <div class="lede-wrap"><p class="t-body lede">Krátke rozhovory postavené na výskume o tom, ako sa deti učia rozprávať a premýšľať.</p>
    <div class="m-stats"><div><span class="num">13</span><span class="t-cap">vedeckých zdrojov</span></div><div><span class="num">5</span><span class="t-cap">overených metód</span></div><div><span class="num">EÚ</span><span class="t-cap">tu sú vaše údaje</span></div></div></div>
  </header>
  <section class="sec"><div class="sec-h"><div><p class="kicker">Ako to funguje</p><h2 class="d-m">Štyri kroky pri každej otázke</h2></div></div><div class="flow">${steps}</div></section>
  <section class="sec"><div class="sec-h"><div><p class="kicker">Tri úrovne odpovede</p><h2 class="d-m">Nie je to známka.</h2></div></div>
    <div class="tiers3"><div class="tcard strong">${glyph("strong")}<div><b>Silná</b><span class="t-small">Celá odpoveď aj s&nbsp;dôvodom.</span></div></div><div class="tcard partial">${glyph("partial")}<div><b>Čiastočná</b><span class="t-small">Odpoveď je na dobrej ceste.</span></div></div><div class="tcard needs">${glyph("needs")}<div><b>Potrebuje oporu</b><span class="t-small">Pozvánka pomôcť, nie neúspech.</span></div></div></div></section>
  <section class="sec"><div class="sec-h"><div><p class="kicker">Na čom stojí</p><h2 class="d-m">Overené metódy</h2></div><a class="link">Všetkých 13 zdrojov${icon("chevR")}</a></div><div class="pillars">${pillars}</div></section>`;
  return shell("method", inner);
}

/* ======================= 8 · PROFIL ======================= */
export function profile() {
  const inner = `
  <header class="greet"><p class="kicker">Profil</p><h1 class="d-l pf-title">Rodina Novákových</h1></header>
  <div class="pf">
    <div class="pf-col">
      <section class="card child">${useSphere("sph-m")}
        <div class="top">${childAv()}<div style="flex:1"><h2 class="d-m">Miško</h2><p class="t-cap">7 rokov</p></div><span class="btn-2 icon-only" aria-label="Upraviť">${icon("edit")}</span></div>
        <div class="mini-stats"><div><span class="num">8</span><p class="t-cap">rozhovorov spolu</p></div><div class="go-pg"><a class="link">Pozrieť pokrok${icon("chevR")}</a></div></div>
      </section>
      <section class="card tcard2">
        <div class="top"><span class="av init">JK</span><div style="flex:1"><div class="t-title">Mgr. Jana Kováčová</div><div class="t-cap">Logopédka · prepojení od 12. 11.</div></div></div>
        <p class="msg">Super, že ste skúsili hlásku R. Zajtra pridám ešte jedno cvičenie.</p>
        <div class="acts"><a class="btn-2">${icon("chat")}Napísať</a><a class="btn-2">${icon("plan")}Plán</a></div>
      </section>
      <section class="privacy">
        <div>${icon("globe")}<b>Údaje v EÚ</b><span>spracúvame ich v Únii</span></div>
        <div>${icon("child")}<b>Len krstné meno</b><span>nič viac o dieťati</span></div>
        <div>${icon("trash")}<b>Vymazanie kedykoľvek</b><span>priamo tu v Profile</span></div>
      </section>
    </div>
    <div class="pf-col">
      <section class="card set"><p class="set-h">Nastavenia</p>
        <div class="srow"><span class="tile">${icon("contrast")}</span><span class="t-card">Vzhľad</span><span class="mseg"><span class="on">Svetlý</span><span>Tmavý</span><span>Auto</span></span></div>
        <div class="srow"><span class="tile">${icon("textsize")}</span><span class="t-card">Veľkosť textu</span><span class="mseg"><span>A</span><span class="on" style="font-size:15px">A</span><span style="font-size:17px">A</span></span></div>
        <div class="srow"><span class="tile">${icon("globe")}</span><span class="t-card">Jazyk</span><span class="v">Slovenčina${icon("chevR")}</span></div>
        <div class="srow"><span class="tile">${icon("mic")}</span><div><div class="t-card">Nahrávať odpovede</div><div class="t-cap">Vypnuté. Len pre vás a logopédku.</div></div><span class="toggle" role="switch" aria-checked="false"></span></div>
      </section>
      <a class="card srow mlink"><span class="tile" style="background:var(--accent-tint);color:var(--accent)">${icon("star")}</span><div><div class="t-card">O metóde</div><div class="t-cap">13 vedeckých zdrojov</div></div><span class="v">${icon("chevR")}</span></a>
      <section class="acct">
        <div class="srow"><span class="tile ghost-t">${icon("logout")}</span><span class="t-card">Odhlásiť sa</span><span></span></div>
        <div class="srow danger"><span class="tile ghost-t">${icon("trash")}</span><span class="t-card">Vymazať údaje dieťaťa</span><span></span></div>
      </section>
      <p class="t-cap disclaimer">Evolvea podporuje rozvoj reči a myslenia doma, nenahrádza logopéda.</p>
    </div>
  </div>`;
  return shell("profile", inner);
}
