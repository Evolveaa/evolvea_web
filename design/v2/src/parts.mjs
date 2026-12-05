// Shared building blocks: icons, sphere ("guľa"), avatars, data.
import fs from "node:fs";

const ILL = "/Users/stefanec/STU_FIIT/Projects/evolvea_web/.claude/worktrees/novy-dizajn/public/illustrations/cv/";
const illCache = {};
export function ill(name) {
  if (!illCache[name]) {
    const svg = fs.readFileSync(ILL + name + ".svg");
    illCache[name] = "data:image/svg+xml;base64," + svg.toString("base64");
  }
  return illCache[name];
}

/* ---------------- icons (24 grid, 1.6 stroke, round) ---------------- */
const P = (d) => `<path d="${d}"/>`;
export const ICONS = {
  // areas
  book: P("M12 6.6C9.6 4.9 6.6 4.5 3.5 5.3v13.2c3.1-.8 6.1-.4 8.5 1.3 2.4-1.7 5.4-2.1 8.5-1.3V5.3c-3.1-.8-6.1-.4-8.5 1.3zM12 6.6v13.2"),
  shapes: `<circle cx="7.5" cy="7.5" r="3.6"/><rect x="13.6" y="3.9" width="7" height="7" rx="1.6"/>${P("M7.5 13.6l4 6.9h-8z")}<circle cx="17.1" cy="17" r="3.4" stroke-dasharray="2 2.2"/>`,
  heart: P("M12 19.6s-7.6-4.4-7.6-10.1A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.6 2.5c0 5.7-7.6 10.1-7.6 10.1z"),
  sounds: P("M4 6.6A2.6 2.6 0 0 1 6.6 4h10.8A2.6 2.6 0 0 1 20 6.6v7.8a2.6 2.6 0 0 1-2.6 2.6H10.2L5.6 20.4V17A2.6 2.6 0 0 1 4 14.4zM8.6 9.4v2.2M11 7.9v5.2M13.4 8.9v3.2M15.8 9.9v1.2"),
  bulb: P("M9.6 17.6h4.8M10.5 20.5h3M12 3.5a5.6 5.6 0 0 0-3.4 10c.5.4.9 1 .9 1.7v.4h5v-.4c0-.7.4-1.3.9-1.7A5.6 5.6 0 0 0 12 3.5z"),
  // legacy therapist domains
  lips: P("M3 12c2.6-3.6 5.6-5 9-3 3.4-2 6.4-.6 9 3-2.6 3.8-5.6 5.6-9 5.6S5.6 15.8 3 12zM3 12h18"),
  target: `<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1" fill="currentColor"/>`,
  route: `${P("M6.2 16.8c0-4.8 11.6-4.2 11.6-9.4")}<circle cx="6.2" cy="18.6" r="1.9"/><circle cx="17.8" cy="5.4" r="1.9"/>`,
  wave: P("M4 10v4M8 7v10M12 4.5v15M16 7v10M20 10v4"),
  letters: `${P("M3 18.6 7.6 5.6l4.6 13M4.8 14.2h5.6M20.4 12.4v6.2")}<circle cx="17.3" cy="15.5" r="3.1"/>`,
  cards: `<rect x="3.8" y="3.8" width="7" height="7" rx="1.6"/><rect x="13.2" y="3.8" width="7" height="7" rx="1.6"/><rect x="3.8" y="13.2" width="7" height="7" rx="1.6"/><rect x="13.2" y="13.2" width="7" height="7" rx="1.6" fill="currentColor" fill-opacity=".18"/>`,
  // ui
  grid: `<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="3.5"/><rect x="4" y="13" width="7" height="7" rx="3.5"/><rect x="13" y="13" width="7" height="7" rx="2"/>`,
  path: `${P("M4.5 18.5c3.5 0 3-6.5 7-6.5s3.5-5.5 8-5.5")}<circle cx="4.5" cy="18.5" r="1.6" fill="currentColor"/><circle cx="19.5" cy="6.5" r="1.6"/>`,
  chat: P("M20 12a7.6 7.6 0 0 1-11 6.8L4.4 20l1.1-4.2A7.6 7.6 0 1 1 20 12z"),
  user: `<circle cx="12" cy="8.4" r="3.8"/>${P("M4.6 20c1.3-3.6 4.1-5.6 7.4-5.6s6.1 2 7.4 5.6")}`,
  star: P("M12 3.6l2.3 5.7 5.7 2.3-5.7 2.3L12 19.6l-2.3-5.7L4 11.6l5.7-2.3z"),
  clock: `<circle cx="12" cy="12" r="8.5"/>${P("M12 7.6V12l3 2")}`,
  child: `<circle cx="12" cy="6.4" r="2.7"/>${P("M7.6 20.5v-6a4.4 4.4 0 0 1 8.8 0v6M7.6 15.2h8.8")}`,
  image: `<rect x="3.5" y="5" width="17" height="14" rx="2.6"/><circle cx="9" cy="10" r="1.6"/>${P("M20.5 16.2l-5-5-8.2 7.8")}`,
  qbubble: P("M20 12a7.6 7.6 0 0 1-11 6.8L4.4 20l1.1-4.2A7.6 7.6 0 1 1 20 12zM10 10a2 2 0 1 1 2.9 1.8c-.6.3-.9.7-.9 1.3M12 15.6v.1"),
  check: P("M5 12.6l4.4 4.4L19 7.4"),
  chevR: P("M9.5 6l6 6-6 6"),
  chevD: P("M6.5 9.5l5.5 5.5 5.5-5.5"),
  arrowL: P("M14.5 5.8 8.3 12l6.2 6.2"),
  arrowR: P("M5 12h14M13 6l6 6-6 6"),
  x: P("M6.2 6.2l11.6 11.6M17.8 6.2 6.2 17.8"),
  info: `<circle cx="12" cy="12" r="8.5"/>${P("M12 11v5.2M12 7.9v.1")}`,
  lock: `<rect x="5.4" y="10.4" width="13.2" height="9.8" rx="2.6"/>${P("M8.5 10.4V8a3.5 3.5 0 0 1 7 0v2.4")}`,
  globe: `<circle cx="12" cy="12" r="8.5"/>${P("M3.5 12h17M12 3.5c2.4 2.6 3.5 5.4 3.5 8.5s-1.1 5.9-3.5 8.5c-2.4-2.6-3.5-5.4-3.5-8.5s1.1-5.9 3.5-8.5z")}`,
  contrast: `<circle cx="12" cy="12" r="8.5"/>${P("M12 3.5a8.5 8.5 0 0 1 0 17z")}<path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none"/>`,
  textsize: P("M3.5 18 8 6.6 12.5 18M5.2 14h5.6M14.2 18l3-7.4 3 7.4M15.2 15.6h4"),
  mic: `<rect x="9" y="3.5" width="6" height="11" rx="3"/>${P("M5.6 11.4a6.4 6.4 0 0 0 12.8 0M12 17.8v2.7")}`,
  logout: P("M14 4.5h3.4a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14M10 8l-4 4 4 4M6 12h9"),
  trash: P("M4.8 7h14.4M9.4 7V4.8h5.2V7M6.8 7l.9 12.6h8.6L17.2 7"),
  people: `<circle cx="8" cy="7.6" r="2.6"/><circle cx="16" cy="7.6" r="2.6"/>${P("M3.4 19.2c.6-3.4 2.4-5.6 4.6-5.6s4 2.2 4.6 5.6M11.4 19.2c.6-3.4 2.4-5.6 4.6-5.6s4 2.2 4.6 5.6")}`,
  phone: `<rect x="6.8" y="3" width="10.4" height="18" rx="2.6"/>${P("M10.8 18h2.4")}`,
  speaker: P("M4 9.6h3.2l4.3-3.6v12l-4.3-3.6H4zM15 9a4.2 4.2 0 0 1 0 6M17.6 6.4a7.8 7.8 0 0 1 0 11.2"),
  edit: P("M14.8 5.2l4 4L8.6 19.4H4.6v-4z"),
  plan: `<rect x="5" y="3.5" width="14" height="17" rx="2.6"/>${P("M9 8.6h6M9 12h6M9 15.4h3.6")}`,
  send: P("M4.6 12 19.6 4.6 15.4 19.6l-3.2-6.2zM12.2 13.4l7.4-8.8"),
  sliders: P("M4 7h9M17 7h3M4 17h3M11 17h9"),
  leaf: P("M5 19c0-8 5-13.5 14-14 .2 9-5.4 14-14 14zM5 19c3-4 6-6.5 9-8"),
};
export function icon(name, cls = "") {
  return `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${name}"/></svg>`;
}
export function sprite(extraSymbols = "") {
  const syms = Object.entries(ICONS)
    .map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`)
    .join("");
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${syms}${extraSymbols}</svg>`;
}

/* ---------------- sphere ("guľa") ---------------- */
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
function project(N, rotY, tilt) {
  const ga = Math.PI * (3 - Math.sqrt(5));
  const pts = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r0 = Math.sqrt(Math.max(0, 1 - y * y));
    const th = ga * i;
    pts.push({ x: Math.cos(th) * r0, y, z: Math.sin(th) * r0 });
  }
  const cR = Math.cos(rotY), sR = Math.sin(rotY), cT = Math.cos(tilt), sT = Math.sin(tilt);
  return pts.map((p, i) => {
    const x = p.x * cR + p.z * sR, z = -p.x * sR + p.z * cR;
    const y2 = p.y * cT - z * sT, z2 = p.y * sT + z * cT;
    return { i, sx: 100 + x * 92, sy: 100 + y2 * 92, z: z2, raw: p };
  });
}
const f = (n) => Math.round(n * 100) / 100;

/** Inner SVG content of a sphere in a 0 0 200 200 box. Colour = currentColor. */
export function sphereInner({ N = 380, rotY = 0.8, tilt = -0.3, arcs = 0, words = [], lit = [], seed = 7, dim = 1, rScale = 1 } = {}) {
  const pr = project(N, rotY, tilt);
  const rand = rng(seed);
  let out = "";
  const sorted = [...pr].sort((a, b) => a.z - b.z);
  for (const q of sorted) {
    const d = (q.z + 1) / 2;
    const r = (0.38 + d * 0.92) * rScale;
    const o = (0.08 + Math.pow(d, 1.6) * 0.62) * dim;
    out += `<circle cx="${f(q.sx)}" cy="${f(q.sy)}" r="${f(r)}" fill-opacity="${f(o)}"/>`;
  }
  // synapses: like the landing Orb, static
  if (arcs) {
    const front = pr.filter((p) => p.z > 0.35);
    const near = (p) =>
      pr
        .filter((q) => q !== p && q.z > 0.1)
        .map((q) => [(q.raw.x - p.raw.x) ** 2 + (q.raw.y - p.raw.y) ** 2 + (q.raw.z - p.raw.z) ** 2, q])
        .sort((a, b) => a[0] - b[0])
        .slice(0, 6)
        .map((x) => x[1]);
    const origins = [];
    for (let k = 0; k < arcs; k++) {
      const o = front[Math.floor(rand() * front.length)];
      origins.push(o);
      for (let b = 0; b < 3; b++) {
        let cur = o;
        const used = new Set([o.i]);
        let d = `M${f(o.sx)} ${f(o.sy)}`;
        const len = 2 + Math.floor(rand() * 2);
        for (let s = 0; s < len; s++) {
          const cand = near(cur).filter((q) => !used.has(q.i));
          if (!cand.length) break;
          const nx = cand[Math.floor(rand() * cand.length)];
          used.add(nx.i);
          const mx = (cur.sx + nx.sx) / 2, my = (cur.sy + nx.sy) / 2;
          const ox = mx - 100, oy = my - 100, ol = Math.hypot(ox, oy) || 1;
          const bow = 0.14 * Math.hypot(nx.sx - cur.sx, nx.sy - cur.sy);
          d += ` Q${f(mx + (ox / ol) * bow)} ${f(my + (oy / ol) * bow)} ${f(nx.sx)} ${f(nx.sy)}`;
          out += `<circle cx="${f(nx.sx)}" cy="${f(nx.sy)}" r="1.5" fill-opacity=".55"/>`;
          cur = nx;
        }
        out += `<path d="${d}" fill="none" stroke="currentColor" stroke-width=".55" stroke-opacity=".42" stroke-linecap="round"/>`;
      }
      out += `<circle cx="${f(o.sx)}" cy="${f(o.sy)}" r="6.5" fill-opacity=".07"/><circle cx="${f(o.sx)}" cy="${f(o.sy)}" r="3.4" fill-opacity=".16"/><circle cx="${f(o.sx)}" cy="${f(o.sy)}" r="1.9" fill-opacity=".8"/>`;
    }
    words.forEach((w, k) => {
      const o = origins[k % origins.length];
      const ox = o.sx - 100, oy = o.sy - 100, ol = Math.hypot(ox, oy) || 1;
      const tx = Math.max(34, Math.min(160, o.sx + (ox / ol) * 15));
      const ty = Math.max(10, Math.min(192, o.sy + (oy / ol) * 15));
      out += `<text x="${f(tx)}" y="${f(ty)}" text-anchor="middle" dominant-baseline="middle" font-family="Inter, sans-serif" font-weight="500" font-size="6.4" fill-opacity=".95" stroke="var(--paper)" stroke-width="2.4" stroke-opacity=".9" paint-order="stroke" stroke-linejoin="round">${w}</text>`;
    });
  }
  // lit points (Pokrok): one per finished conversation, in area colours
  if (lit.length) {
    const front = pr.filter((p) => p.z > 0.25).sort((a, b) => a.i - b.i);
    const step = Math.floor(front.length / (lit.length + 1));
    lit.forEach((area, k) => {
      const p = front[(k + 1) * step];
      out += `<circle cx="${f(p.sx)}" cy="${f(p.sy)}" r="7" style="fill:var(--${area}-mark)" fill-opacity=".16"/><circle cx="${f(p.sx)}" cy="${f(p.sy)}" r="3.6" style="fill:var(--${area}-mark)"/>`;
    });
  }
  return out;
}
export function sphere(opts = {}, cls = "sphere") {
  return `<svg class="${cls}" viewBox="0 0 200 200" fill="currentColor" aria-hidden="true">${sphereInner(opts)}</svg>`;
}
/** reusable sphere symbols (one copy in the sprite, referenced with <use>) */
export const SPHERE_SYMBOLS =
  `<symbol id="sph-s" viewBox="0 0 200 200">${sphereInner({ N: 240, rotY: 1.6, tilt: -0.5, rScale: 1.5 })}</symbol>` +
  `<symbol id="sph-m" viewBox="0 0 200 200">${sphereInner({ N: 300, rotY: 0.4, tilt: -0.25 })}</symbol>`;
export const useSphere = (id, cls = "sphere") =>
  `<svg class="${cls}" viewBox="0 0 200 200" fill="currentColor" aria-hidden="true"><use href="#${id}"/></svg>`;

/* ---------------- brand mark + avatars ---------------- */
export const MARK = `<svg class="mark" viewBox="0 0 1024 1024" aria-hidden="true"><rect width="1024" height="1024" fill="#23649f"/><g transform="translate(504 566) scale(1.26) translate(-512 -512)"><g fill="#f4c25a"><path d="M480.9 371.1Q480.9 360.4 464.4 346.6A74 74 0 1 1 559.6 346.6Q543.1 360.4 543.1 371.1Q543.1 378.7 535.5 378.7H488.5Q480.9 378.7 480.9 371.1Z"/><rect x="480.9" y="387.2" width="62.2" height="22.8" rx="11.4"/><path d="M437.9 227.7L421.9 214.3M512 193.1L512 172.3M586.1 227.7L602.1 214.3" fill="none" stroke="#f4c25a" stroke-width="28.5" stroke-linecap="round"/></g><g fill="#fbfaf6"><path d="M635.8 448.2 C681.7 422.7 734.4 454.1 731.9 512.8 C731.9 536.6 722.5 551.9 711.5 550.2 C702.1 548.5 701.3 540 703.8 531.5 C708 514.5 705.5 492.4 684.3 479.6 L637.5 480.5 Z"/><circle cx="411" cy="518" r="90"/><circle cx="612" cy="523" r="85"/><path d="M329.2 695.3V694.5A81.8 69.5 0 0 1 492.8 694.5V725.7Q492.8 741.7 476.8 740.9A560 560 0 0 1 344.4 716.3Q329.2 711.3 329.2 695.3Z"/><path d="M534.7 725.5V690.7A77.3 65.7 0 0 1 689.3 690.7V697.2Q689.3 713.2 674 718A560 560 0 0 1 550.7 740.7Q534.7 741.5 534.7 725.5Z"/></g></g></svg>`;
export const brand = () => `<span class="brand">${MARK}Evolvea</span>`;
/** child avatar: one cream child (from the app icon) on the icon blue, with the amber spark */
export const childAv = (cls = "") =>
  `<span class="av ${cls}"><svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true"><rect width="100" height="100" fill="#23649f"/><circle cx="50" cy="45" r="17" fill="#fbfaf6"/><path d="M22 104C22 80 35 69 50 69s28 11 28 35z" fill="#fbfaf6"/><circle cx="74" cy="24" r="6" fill="#f4c25a"/><path d="M74 12.5v-3M84.5 18l2.4-1.6M63.5 18l-2.4-1.6" stroke="#f4c25a" stroke-width="2.6" stroke-linecap="round"/></svg></span>`;

/* ---------------- content ---------------- */
export const AREAS = [
  { key: "stories", name: "Príbehy", desc: "Počúvať, rozumieť, prerozprávať", icon: "book", ids: [1, 6, 7, 9, 16] },
  { key: "logic", name: "Logika", desc: "Triediť, vyvodzovať, zdôvodniť", icon: "shapes", ids: [2, 8, 13, 14, 15, 19] },
  { key: "feelings", name: "Pocity", desc: "Pomenovať pocity a vcítiť sa", icon: "heart", ids: [3, 10, 12, 17] },
  { key: "sounds", name: "Hlásky a slová", desc: "Počuť hlásky, skladať slová", icon: "sounds", ids: [4, 11, 18] },
  { key: "thinking", name: "Premýšľanie", desc: "Plánovať a overiť si vlastné myslenie", icon: "bulb", ids: [5, 20] },
];
export const AREA = Object.fromEntries(AREAS.map((a) => [a.key, a]));
export const EX = {
  1: ["Mačiatko na strome", "Príbeh", "6–8", "10–15", "stories"],
  2: ["Záhada zmiznutých keksíkov", "Detektívka", "8–10", "15–20", "logic"],
  3: ["Nové dievča v škole", "Príbeh", "7–9", "10–15", "feelings"],
  4: ["Slovná hra: rýmy a slabiky", "Slovná hra", "6–7", "8–12", "sounds"],
  5: ["Nakoľko si si istý?", "Reflexia", "8–12", "5–10", "thinking"],
  6: ["Stratený balón", "Obrázkový príbeh", "6–8", "10–15", "stories", "ex06-1"],
  7: ["Pokazený bicykel", "Príbeh", "7–9", "10–15", "stories"],
  8: ["Čí je dáždnik?", "Hádanka", "8–10", "15–20", "logic"],
  9: ["Záhada v záhrade", "Obrázok", "7–9", "10–15", "stories", "ex09-1"],
  10: ["Problém so spravodlivým delením", "Dilema", "8–10", "10–15", "feelings"],
  11: ["Hláskoví detektívi", "Slovná hra", "6–7", "8–12", "sounds"],
  12: ["Dve kamarátky, ktoré sa nezhodli", "Príbeh", "9–11", "10–15", "feelings"],
  13: ["Sušienky, ktoré sa nepodarili", "Postupnosť", "7–9", "10–15", "logic", "ex13-5"],
  14: ["Hádanka o počasí", "Predpoveď", "8–10", "10–15", "logic"],
  15: ["Čo sem nepatrí?", "Triedenie", "6–8", "8–12", "logic", "ex15-1"],
  16: ["Časová schránka", "Predstavivosť", "9–12", "10–15", "stories"],
  17: ["Rozbitý hrnček", "Príbeh", "9–11", "10–15", "feelings"],
  18: ["Stavitelia slov", "Slovná hra", "7–9", "8–12", "sounds", "ex18-1.sk"],
  19: ["Mapa k pokladu", "Orientácia", "8–10", "10–15", "logic", "ex19-1.sk"],
  20: ["Naplánuj, urob, zhodnoť", "Plánovanie", "10–12", "15–20", "thinking"],
};
export const TRIED = new Set([1, 2, 3, 4, 6, 9, 11, 13]);
export const IN_PROGRESS = 15;
// therapist domains fold into the five colour families, each keeps its own icon
export const DOMAIN = {
  articulation: { name: "Výslovnosť", icon: "lips", fam: "sounds" },
  phonemic_awareness: { name: "Hlásky", icon: "wave", fam: "sounds" },
  vocabulary: { name: "Slovná zásoba", icon: "letters", fam: "sounds" },
  narrative: { name: "Rozprávanie", icon: "book", fam: "stories" },
  attention: { name: "Pozornosť", icon: "target", fam: "logic" },
  working_memory: { name: "Pamäť", icon: "cards", fam: "logic" },
  guided: { name: "Sprevádzané", icon: "route", fam: "thinking" },
};

/* ======================================================================
   v2 additions
   ====================================================================== */

/* Cover marks: one monoline drawing per conversation (48 grid, 1.5 stroke,
   round caps). Exactly one soft "fill touch" (class f) in the area mark. */
const F = (el) => el.replace(/^<(\w+)/, '<$1 class="f"');
export const GLYPHS = {
  1: `${F('<circle cx="19" cy="17" r="11"/>')}<circle cx="19" cy="17" r="11"/><path d="M19 44V28M19 33l9-6M7 44h34"/><path d="M28 27.5c.4-2.6 2.2-4.2 4.6-4.2s4.2 1.6 4.6 4.2z"/><circle cx="36.4" cy="20" r="3.2"/><path d="M34 17.8l.3-3.2 2.1 1.7M38.8 17.8l-.3-3.2-2.1 1.7M28 27.5c-2.2.2-3.2 2.2-2.2 4.4"/>`,
  2: `${F('<rect x="10" y="22" width="20" height="18" rx="4"/>')}<rect x="9" y="15" width="22" height="26" rx="5"/><path d="M12 15v-3h16v3"/><circle cx="16" cy="31" r="2.6"/><circle cx="23" cy="27" r="2.2"/><circle cx="34" cy="31" r="7"/><path d="M39 36l5.4 5.4"/><path d="M5 43h1.5M10 43.5h1" stroke-width="2.4"/>`,
  3: `${F('<rect x="18" y="28" width="12" height="9" rx="2.5"/>')}<rect x="13" y="14" width="22" height="28" rx="7"/><path d="M13 24c4 2.4 18 2.4 22 0M19 14v-2.5a5 5 0 0 1 10 0V14"/><rect x="18" y="28" width="12" height="9" rx="2.5"/><path d="M40 8l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z"/>`,
  4: `${F('<rect x="26" y="22" width="16" height="15" rx="4"/>')}<rect x="6" y="22" width="16" height="15" rx="4"/><rect x="26" y="22" width="16" height="15" rx="4"/><path d="M14 17c0-6.5 20-6.5 20 0M10.5 29.5h7M30.5 29.5h7M14 42h0.01M34 42h0.01" /><path d="M31 15.5l3 1.6 1.4-3"/>`,
  5: `${F('<path d="M24 34L8 34A16 16 0 0 1 14.6 21z"/>')}<path d="M8 34a16 16 0 0 1 32 0"/><path d="M8 34h32M14.6 21l2 2.4M24 18v3M33.4 21l-2 2.4"/><path d="M24 34l8.5-8"/><circle cx="24" cy="34" r="2.4"/><path d="M21 9.5a3 3 0 1 1 4.2 2.8c-.8.4-1.2 1-1.2 1.8"/>`,
  7: `${F('<circle cx="35" cy="32" r="8"/>')}<circle cx="13" cy="32" r="8"/><circle cx="35" cy="32" r="8"/><path d="M13 32l7-12h11l4 12M20 20l5 12h-12M17.5 16.5h6M31 20l-1.5-4.5h4"/><path d="M25 32h10" stroke-dasharray="1.6 2.6"/><path d="M40 10l-4 4M36 10l4 4"/>`,
  8: `${F('<path d="M6 25a18 18 0 0 1 36 0z"/>')}<path d="M6 25a18 18 0 0 1 36 0"/><path d="M6 25c3-3 6-3 9 0 3-3 6-3 9 0 3-3 6-3 9 0 3-3 6-3 9 0M24 7V4.5M24 25v13a4 4 0 0 1-8 0"/><path d="M38 33a3 3 0 1 1 4.2 2.8c-.8.4-1.2 1-1.2 1.8M41 41.5v.1"/>`,
  10: `${F('<path d="M22 25V11a14 14 0 0 1 12.1 21z"/>')}<circle cx="22" cy="25" r="14"/><path d="M22 25V11M22 25l12.1 7M22 25 9.9 32"/><path d="M39 8l4.5 7.5h-9z"/>`,
  11: `${F('<circle cx="33" cy="31" r="7"/>')}<path d="M7 12a4 4 0 0 1 4-4h19a4 4 0 0 1 4 4v8M23 28H16l-6 5v-5a4 4 0 0 1-3-4V12"/><path d="M14 14.5v6M18.5 12.5v10M23 14.5v6M27.5 16v3"/><circle cx="33" cy="31" r="7"/><path d="M38 36l5.4 5.4"/>`,
  12: `${F('<path d="M24 22h16a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-2v5l-6-5h-8a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3z"/>')}<path d="M8 8h16a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-8l-6 5v-5H8a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3z"/><path d="M24 22h16a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-2v5l-6-5h-8a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3z"/><path d="M11 14h10M29 29h9"/>`,
  14: `${F('<circle cx="18" cy="17" r="7"/>')}<circle cx="18" cy="17" r="7"/><path d="M18 4.5v2.5M5.5 17H8M9.2 8.2l1.8 1.8M26.8 8.2 25 10"/><path d="M15 38h21a7 7 0 0 0 0-14 9.5 9.5 0 0 0-18 3.2A5.4 5.4 0 0 0 15 38z"/><path d="M20 42.5l-1 2M28 42.5l-1 2"/>`,
  16: `${F('<circle cx="35" cy="13" r="8"/>')}<rect x="7" y="21" width="27" height="20" rx="3"/><path d="M5 21l3-6h17M7 28h27M18.5 28v4"/><circle cx="35" cy="13" r="8"/><path d="M35 9v4l2.8 2"/>`,
  17: `${F('<path d="M10 16h22v15a9 9 0 0 1-9 9h-4a9 9 0 0 1-9-9z"/>')}<path d="M10 16h22v15a9 9 0 0 1-9 9h-4a9 9 0 0 1-9-9z"/><path d="M32 20h3a5 5 0 0 1 0 10h-3M21.5 16l-2.5 6 4 3-3 6"/><path d="M36 43l4.5-3.4 1.8 4.2zM8 44h22"/>`,
  20: `${F('<rect x="18" y="5" width="12" height="6" rx="2"/>')}<rect x="10" y="8" width="28" height="35" rx="4"/><rect x="18" y="5" width="12" height="6" rx="2"/><path d="M15.5 20l2 2 3.5-4M15.5 28l2 2 3.5-4M24.5 20h8M24.5 28h8M24.5 36h5"/><circle cx="18" cy="36" r="2.4"/>`,
};
/* sliver of the sphere: varies per conversation so no two covers are alike */
const SLIVERS = [
  "right:-26%;bottom:-48%;width:92%",
  "right:-34%;top:-44%;width:96%",
  "left:-30%;bottom:-52%;width:96%",
  "right:-42%;top:6%;width:84%",
  "left:-36%;top:-40%;width:90%",
];
export function coverMark(n) {
  return `<svg class="cmark" viewBox="0 0 48 48" aria-hidden="true">${GLYPHS[n] || ""}</svg>`;
}
export function sliverStyle(n) {
  return SLIVERS[n % SLIVERS.length];
}

/* Brand panel: the app icon's two cream children + amber bulb inside the
   static white dot-sphere on the icon blue. One asset (onboarding, wrap-up). */
export function brandPanel() {
  const sph = sphereInner({ N: 520, rotY: 0.9, tilt: -0.34, rScale: 1.7, seed: 3 });
  // amber synapse cluster above the bulb (the idea lights the network)
  const nodes = [[496, 286], [396, 318], [598, 318], [446, 214], [552, 196], [646, 244], [352, 236], [612, 140], [484, 128]];
  const edges = [[0, 3], [0, 4], [1, 3], [2, 4], [2, 5], [3, 4], [3, 6], [1, 6], [4, 7], [5, 7], [4, 8], [3, 8], [7, 8]];
  const syn =
    edges.map(([a, b]) => `<path d="M${nodes[a][0]} ${nodes[a][1]}L${nodes[b][0]} ${nodes[b][1]}"/>`).join("") ;
  const dots = nodes.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i < 3 ? 9 : 7}" fill="#f4c25a"/>`).join("");
  return `<svg class="bpanel-art" viewBox="0 0 1024 1024" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <g transform="translate(92 72) scale(4.2)" fill="#ffffff">${sph}</g>
  <g stroke="#f4c25a" stroke-width="3.4" stroke-opacity=".75" fill="none" stroke-linecap="round">${syn}</g>${dots}
  <ellipse cx="512" cy="846" rx="230" ry="24" fill="#0f3c66" fill-opacity=".35"/>
  <g transform="translate(512 600) scale(.92) translate(-530 -470)">
    <g fill="#f4c25a"><path d="M480.9 371.1Q480.9 360.4 464.4 346.6A74 74 0 1 1 559.6 346.6Q543.1 360.4 543.1 371.1Q543.1 378.7 535.5 378.7H488.5Q480.9 378.7 480.9 371.1Z"/><rect x="480.9" y="387.2" width="62.2" height="22.8" rx="11.4"/><path d="M437.9 227.7L421.9 214.3M512 193.1L512 172.3M586.1 227.7L602.1 214.3" fill="none" stroke="#f4c25a" stroke-width="28.5" stroke-linecap="round"/></g>
    <g fill="#fbfaf6"><path d="M635.8 448.2 C681.7 422.7 734.4 454.1 731.9 512.8 C731.9 536.6 722.5 551.9 711.5 550.2 C702.1 548.5 701.3 540 703.8 531.5 C708 514.5 705.5 492.4 684.3 479.6 L637.5 480.5 Z"/><circle cx="411" cy="518" r="90"/><circle cx="612" cy="523" r="85"/><path d="M329.2 695.3V694.5A81.8 69.5 0 0 1 492.8 694.5V725.7Q492.8 741.7 476.8 740.9A560 560 0 0 1 344.4 716.3Q329.2 711.3 329.2 695.3Z"/><path d="M534.7 725.5V690.7A77.3 65.7 0 0 1 689.3 690.7V697.2Q689.3 713.2 674 718A560 560 0 0 1 550.7 740.7Q534.7 741.5 534.7 725.5Z"/></g>
  </g></svg>`;
}
