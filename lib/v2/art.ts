/**
 * Design v2 art (design/v2/SPEC.md §5–6, ASSETS.md). Pure string builders, isomorphic and
 * deterministic: the same options always give the same SVG, so server and client agree.
 * Ported from design/v2/src/parts.mjs. Icons are 24-grid, 1.6 stroke, currentColor;
 * the sphere is the landing Orb's Fibonacci dot sphere, pre-rendered and STATIC.
 */

const P = (d: string) => `<path d="${d}"/>`;
const ICON_SOURCES = {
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

export type V2IconName = keyof typeof ICON_SOURCES;
/**
 * `public/illustrations/v2/icon/<file>.svg` → the ICONS entry it is generated from (area keys and legacy domains).
 * The files are an export of ICONS (scripts/gen-v2-art.mjs), never edited by hand.
 */
export const ICON_FILES = {
  stories: "book",
  logic: "shapes",
  feelings: "heart",
  sounds: "sounds",
  thinking: "bulb",
  articulation: "lips",
  phonemic_awareness: "wave",
  vocabulary: "letters",
  narrative: "book",
  attention: "target",
  working_memory: "cards",
  guided: "route",
} as const satisfies Record<string, keyof typeof ICON_SOURCES>;
export const ICONS: Record<V2IconName, string> = ICON_SOURCES;
export const V2_ICON_NAMES = Object.keys(ICON_SOURCES) as V2IconName[];

/** Sphere sliver positions on a generated cover; varies per conversation (n % 5). */
export const SLIVERS = [
  "right:-26%;bottom:-48%;width:92%",
  "right:-34%;top:-44%;width:96%",
  "left:-30%;bottom:-52%;width:96%",
  "right:-42%;top:6%;width:84%",
  "left:-36%;top:-40%;width:90%",
];

export function sliverStyle(n: number): string {
  return SLIVERS[n % SLIVERS.length];
}

/* ---------------- sphere ("guľa") ---------------- */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
interface Projected {
  i: number;
  sx: number;
  sy: number;
  z: number;
  raw: { x: number; y: number; z: number };
}
function project(N: number, rotY: number, tilt: number): Projected[] {
  const ga = Math.PI * (3 - Math.sqrt(5));
  const pts: { x: number; y: number; z: number }[] = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r0 = Math.sqrt(Math.max(0, 1 - y * y));
    const th = ga * i;
    pts.push({ x: Math.cos(th) * r0, y, z: Math.sin(th) * r0 });
  }
  const cR = Math.cos(rotY);
  const sR = Math.sin(rotY);
  const cT = Math.cos(tilt);
  const sT = Math.sin(tilt);
  return pts.map((p, i) => {
    const x = p.x * cR + p.z * sR;
    const z = -p.x * sR + p.z * cR;
    const y2 = p.y * cT - z * sT;
    const z2 = p.y * sT + z * cT;
    return { i, sx: 100 + x * 92, sy: 100 + y2 * 92, z: z2, raw: p };
  });
}
const f = (n: number) => Math.round(n * 100) / 100;

export interface SphereOptions {
  /** number of dots (default 380) */
  N?: number;
  rotY?: number;
  tilt?: number;
  /** synapse clusters drawn over the sphere (Ako to funguje hero); 0 = none */
  arcs?: number;
  /** one lit dot per finished conversation, in that area's mark colour */
  lit?: readonly string[];
  /** a single amber seed (empty Pokrok): `--spark` dot with two halo rings */
  seed?: boolean;
  /** rng seed for synapses */
  rngSeed?: number;
  /** opacity multiplier of the dots */
  dim?: number;
  rScale?: number;
}

/** Inner SVG content of a sphere in a 0 0 200 200 box. Dots use `currentColor`. */
export function sphereInner({
  N = 380,
  rotY = 0.8,
  tilt = -0.3,
  arcs = 0,
  lit = [],
  seed = false,
  rngSeed = 7,
  dim = 1,
  rScale = 1,
}: SphereOptions = {}): string {
  const pr = project(N, rotY, tilt);
  const rand = rng(rngSeed);
  let out = "";
  const sorted = [...pr].sort((a, b) => a.z - b.z);
  for (const q of sorted) {
    const d = (q.z + 1) / 2;
    const r = (0.38 + d * 0.92) * rScale;
    const o = (0.08 + Math.pow(d, 1.6) * 0.62) * dim;
    out += `<circle cx="${f(q.sx)}" cy="${f(q.sy)}" r="${f(r)}" fill-opacity="${f(o)}"/>`;
  }
  if (arcs) {
    const front = pr.filter((p) => p.z > 0.35);
    const near = (p: Projected) =>
      pr
        .filter((q) => q !== p && q.z > 0.1)
        .map((q): [number, Projected] => [
          (q.raw.x - p.raw.x) ** 2 + (q.raw.y - p.raw.y) ** 2 + (q.raw.z - p.raw.z) ** 2,
          q,
        ])
        .sort((a, b) => a[0] - b[0])
        .slice(0, 6)
        .map((x) => x[1]);
    for (let k = 0; k < arcs; k++) {
      const o = front[Math.floor(rand() * front.length)];
      for (let b = 0; b < 3; b++) {
        let cur = o;
        const used = new Set<number>([o.i]);
        let d = `M${f(o.sx)} ${f(o.sy)}`;
        const len = 2 + Math.floor(rand() * 2);
        for (let s = 0; s < len; s++) {
          const cand = near(cur).filter((q) => !used.has(q.i));
          if (!cand.length) break;
          const nx = cand[Math.floor(rand() * cand.length)];
          used.add(nx.i);
          const mx = (cur.sx + nx.sx) / 2;
          const my = (cur.sy + nx.sy) / 2;
          const ox = mx - 100;
          const oy = my - 100;
          const ol = Math.hypot(ox, oy) || 1;
          const bow = 0.14 * Math.hypot(nx.sx - cur.sx, nx.sy - cur.sy);
          d += ` Q${f(mx + (ox / ol) * bow)} ${f(my + (oy / ol) * bow)} ${f(nx.sx)} ${f(nx.sy)}`;
          out += `<circle cx="${f(nx.sx)}" cy="${f(nx.sy)}" r="1.5" fill-opacity=".55"/>`;
          cur = nx;
        }
        out += `<path d="${d}" fill="none" stroke="currentColor" stroke-width=".55" stroke-opacity=".42" stroke-linecap="round"/>`;
      }
      out += `<circle cx="${f(o.sx)}" cy="${f(o.sy)}" r="6.5" fill-opacity=".07"/><circle cx="${f(o.sx)}" cy="${f(o.sy)}" r="3.4" fill-opacity=".16"/><circle cx="${f(o.sx)}" cy="${f(o.sy)}" r="1.9" fill-opacity=".8"/>`;
    }
  }
  if (lit.length) {
    const front = pr.filter((p) => p.z > 0.25).sort((a, b) => a.i - b.i);
    const step = Math.floor(front.length / (lit.length + 1));
    lit.forEach((area, k) => {
      const p = front[(k + 1) * step];
      if (!p) return;
      out += `<circle cx="${f(p.sx)}" cy="${f(p.sy)}" r="7" style="fill:var(--${area}-mark)" fill-opacity=".16"/><circle cx="${f(p.sx)}" cy="${f(p.sy)}" r="3.6" style="fill:var(--${area}-mark)"/>`;
    });
  }
  if (seed) {
    // one amber seed at the centre of the visible face; decoration only
    out += `<circle cx="100" cy="100" r="15" style="fill:var(--spark)" fill-opacity=".09"/><circle cx="100" cy="100" r="9.5" style="fill:var(--spark)" fill-opacity=".22"/><circle cx="100" cy="100" r="4.6" style="fill:var(--spark)"/>`;
  }
  return out;
}

const sphereCache = new Map<string, string>();
/** Memoised `sphereInner` (a sphere is ~400 circles; render it once per option set). */
export function sphereMarkup(opts: SphereOptions = {}): string {
  const key = JSON.stringify(opts);
  let v = sphereCache.get(key);
  if (v === undefined) {
    v = sphereInner(opts);
    sphereCache.set(key, v);
  }
  return v;
}

/* ---------------- brand mark (the app icon, 1024 grid) ---------------- */
const MARK_INNER = `<rect width="1024" height="1024" fill="#23649f"/><g transform="translate(504 566) scale(1.26) translate(-512 -512)"><g fill="#f4c25a"><path d="M480.9 371.1Q480.9 360.4 464.4 346.6A74 74 0 1 1 559.6 346.6Q543.1 360.4 543.1 371.1Q543.1 378.7 535.5 378.7H488.5Q480.9 378.7 480.9 371.1Z"/><rect x="480.9" y="387.2" width="62.2" height="22.8" rx="11.4"/><path d="M437.9 227.7L421.9 214.3M512 193.1L512 172.3M586.1 227.7L602.1 214.3" fill="none" stroke="#f4c25a" stroke-width="28.5" stroke-linecap="round"/></g><g fill="#fbfaf6"><path d="M635.8 448.2 C681.7 422.7 734.4 454.1 731.9 512.8 C731.9 536.6 722.5 551.9 711.5 550.2 C702.1 548.5 701.3 540 703.8 531.5 C708 514.5 705.5 492.4 684.3 479.6 L637.5 480.5 Z"/><circle cx="411" cy="518" r="90"/><circle cx="612" cy="523" r="85"/><path d="M329.2 695.3V694.5A81.8 69.5 0 0 1 492.8 694.5V725.7Q492.8 741.7 476.8 740.9A560 560 0 0 1 344.4 716.3Q329.2 711.3 329.2 695.3Z"/><path d="M534.7 725.5V690.7A77.3 65.7 0 0 1 689.3 690.7V697.2Q689.3 713.2 674 718A560 560 0 0 1 550.7 740.7Q534.7 741.5 534.7 725.5Z"/></g></g>`;
export const MARK_SVG_INNER = MARK_INNER;

/* ---------------- brand panel art ---------------- */
const BULB =
  '<g fill="#f4c25a"><path d="M480.9 371.1Q480.9 360.4 464.4 346.6A74 74 0 1 1 559.6 346.6Q543.1 360.4 543.1 371.1Q543.1 378.7 535.5 378.7H488.5Q480.9 378.7 480.9 371.1Z"/><rect x="480.9" y="387.2" width="62.2" height="22.8" rx="11.4"/><path d="M437.9 227.7L421.9 214.3M512 193.1L512 172.3M586.1 227.7L602.1 214.3" fill="none" stroke="#f4c25a" stroke-width="28.5" stroke-linecap="round"/></g>';
const CHILDREN =
  '<g fill="#fbfaf6"><path d="M635.8 448.2 C681.7 422.7 734.4 454.1 731.9 512.8 C731.9 536.6 722.5 551.9 711.5 550.2 C702.1 548.5 701.3 540 703.8 531.5 C708 514.5 705.5 492.4 684.3 479.6 L637.5 480.5 Z"/><circle cx="411" cy="518" r="90"/><circle cx="612" cy="523" r="85"/><path d="M329.2 695.3V694.5A81.8 69.5 0 0 1 492.8 694.5V725.7Q492.8 741.7 476.8 740.9A560 560 0 0 1 344.4 716.3Q329.2 711.3 329.2 695.3Z"/><path d="M534.7 725.5V690.7A77.3 65.7 0 0 1 689.3 690.7V697.2Q689.3 713.2 674 718A560 560 0 0 1 550.7 740.7Q534.7 741.5 534.7 725.5Z"/></g>';

/**
 * Brand composition (ASSETS family C1): the static white dot sphere, the icon's two cream
 * children, the amber bulb and an amber synapse cluster rising from the bulb's rays.
 * 1024 × 1024 viewBox. Pass `figures: false` for the sphere + bulb only (sign-in, splash).
 */
export function brandPanelInner({ figures = true }: { figures?: boolean } = {}): string {
  const sph = sphereMarkup({ N: 520, rotY: 0.9, tilt: -0.34, rScale: 1.7, rngSeed: 3 });
  const nodes: [number, number][] = [[496, 286], [396, 318], [598, 318], [446, 214], [552, 196], [646, 244], [352, 236], [612, 140], [484, 128]];
  const edges: [number, number][] = [[0, 3], [0, 4], [1, 3], [2, 4], [2, 5], [3, 4], [3, 6], [1, 6], [4, 7], [5, 7], [4, 8], [3, 8], [7, 8]];
  const syn = edges.map(([a, b]) => `<path d="M${nodes[a][0]} ${nodes[a][1]}L${nodes[b][0]} ${nodes[b][1]}"/>`).join("");
  const dots = nodes.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i < 3 ? 9 : 7}" fill="#f4c25a"/>`).join("");
  return (
    `<g transform="translate(92 72) scale(4.2)" fill="#ffffff">${sph}</g>` +
    `<g stroke="#f4c25a" stroke-width="3.4" stroke-opacity=".75" fill="none" stroke-linecap="round">${syn}</g>${dots}` +
    (figures
      ? `<ellipse cx="512" cy="846" rx="230" ry="24" fill="#0f3c66" fill-opacity=".35"/><g transform="translate(512 600) scale(.92) translate(-530 -470)">${BULB}${CHILDREN}</g>`
      : "")
  );
}

/* ---------------- child avatar (ASSETS family D) ---------------- */
/** Field colours of the 6 child avatar variants: the icon blue, then the 5 area inks. */
export const AVATAR_FIELDS = ["#23649F", "#874127", "#1F5F5A", "#893A50", "#2B5586", "#4F591D"] as const;
export const AVATAR_VARIANTS = AVATAR_FIELDS.length;
/** Spark centre per variant. Always top-right; only the exact spot varies (ASSETS §5). */
const AVATAR_SPARKS: readonly (readonly [number, number])[] = [[71, 28], [74, 24], [72, 30], [73, 26], [71, 26], [74, 28]];

/**
 * Inner markup of avatar variant `v` (100 × 100, unclipped): field, one cream child (head circle + rounded body,
 * NO face, NO hair), amber spark top-right. The one source of the avatar: `ChildAvatar` renders it and
 * `scripts/gen-v2-art.mjs` writes `public/illustrations/v2/avatar/a<v+1>.svg` from it.
 */
export function avatarInner(v: number): string {
  const i = ((v % AVATAR_VARIANTS) + AVATAR_VARIANTS) % AVATAR_VARIANTS;
  const [x, y] = AVATAR_SPARKS[i];
  const ray = `M${x} ${y - 11.5}v-3M${x + 10.5} ${y - 6}l2.4-1.6M${x - 10.5} ${y - 6}l-2.4-1.6`;
  return (
    `<rect width="100" height="100" fill="${AVATAR_FIELDS[i]}"/>` +
    `<circle cx="50" cy="45" r="17" fill="#FBFAF6"/>` +
    `<path d="M22 104C22 80 35 69 50 69s28 11 28 35z" fill="#FBFAF6"/>` +
    `<circle cx="${x}" cy="${y}" r="6" fill="#F4C25A"/>` +
    `<path d="${ray}" stroke="#F4C25A" stroke-width="2.6" stroke-linecap="round"/>`
  );
}

/** Stable variant (0–5) for a child, from any string (the child's id). */
export function avatarVariant(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return h % AVATAR_VARIANTS;
}
