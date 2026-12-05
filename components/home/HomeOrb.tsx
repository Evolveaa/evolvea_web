"use client";

import { useEffect, useRef } from "react";

/**
 * The sphere of dots with synapses ("a child's mind") for the parents' homepage.
 * Same mechanics as components/landing/Orb.tsx, which has no props and a fixed
 * blue palette — the design needs an amber impulse, amber dots at the bottom
 * front, other question words and a pale variant for the dark closing section,
 * so this is a parameterised sibling (Orb.tsx itself is untouched).
 *
 *  - words only fire from front-facing dots near the middle and are drawn
 *    above the dot, so they never hang outside the sphere;
 *  - drag turns it, a tap fires a synapse, moving the pointer lights up dots;
 *  - `burstKey` (a counter) fires a few synapses when it changes (sign-up success);
 *  - pauses off-screen and in a hidden tab; reduced motion draws one still frame.
 */
export interface HomeOrbProps {
  ink: string;
  warm: string;
  wordColor: string;
  base: number;
  depth: number;
  vel: number;
  warmDots?: boolean;
  words?: string[];
  /** drag / tap / hover interaction (the closing echo is ambient only) */
  interactive?: boolean;
  burstKey?: number;
}

type Pt = { x: number; y: number; z: number };
type Proj = { sx: number; sy: number; z: number };
type Link = { o: number; br: number[][]; t0: number; dur: number; word: string | null };

export default function HomeOrb(props: HomeOrbProps) {
  const cvRef = useRef<HTMLCanvasElement>(null);
  const burstRef = useRef<() => void>(() => {});
  const { burstKey } = props;
  const first = useRef(true);

  useEffect(() => {
    const cv = cvRef.current;
    const wrap = cv?.parentElement;
    if (!cv || !wrap || !cv.getContext) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const o = props;
    const INK = o.ink;
    const WORDS = o.words ?? [];
    const interactive = o.interactive !== false;
    const reduced =
      new URLSearchParams(location.search).has("static") || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sans = getComputedStyle(cv).getPropertyValue("--hm-sans").trim() || '"Instrument Sans"';
    const WORD_FONT = `500 13.5px ${sans}, ui-sans-serif, system-ui, sans-serif`;

    const N = 440;
    const pts: Pt[] = [];
    const ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r0 = Math.sqrt(Math.max(0, 1 - y * y));
      const th = ga * i;
      pts.push({ x: Math.cos(th) * r0, y, z: Math.sin(th) * r0 });
    }
    const nbr: number[][] = pts.map((p, i) =>
      pts
        .map((q, j): [number, number] => [j === i ? 9 : (q.x - p.x) ** 2 + (q.y - p.y) ** 2 + (q.z - p.z) ** 2, j])
        .sort((a, b) => a[0] - b[0])
        .slice(0, 6)
        .map((b) => b[1]),
    );

    let W = 0;
    let H = 0;
    let DPR = 1;
    const proj: Proj[] = new Array(N);
    let rotY = 0.8;
    const tilt = -0.3;
    let rotVel = 0.0001;
    let dragging = false;
    let px = 0;
    let moveVel = 0;
    let last = performance.now();
    let running = true;
    let mx = -1e4;
    let my = -1e4;
    let mouseIn = false;
    let travel = 0;
    let nextFire = 0;
    const links: Link[] = [];
    let nextLink = performance.now() + 700;
    let wi = 0;
    const small = () => Math.min(W, H) < 380;

    function spawnFrom(start: number, withWord: boolean) {
      const used: Record<number, 1> = { [start]: 1 };
      const br: number[][] = [];
      const nB = 2 + (Math.random() < 0.6 ? 1 : 0);
      for (let b = 0; b < nB; b++) {
        const path = [start];
        const len = 2 + ((Math.random() * 2) | 0);
        for (let s = 0; s < len; s++) {
          const nb = nbr[path[path.length - 1]];
          let pick = -1;
          for (let m = 0; m < nb.length; m++) {
            const c = nb[(Math.random() * nb.length) | 0];
            if (!used[c]) {
              pick = c;
              break;
            }
          }
          if (pick < 0) break;
          used[pick] = 1;
          path.push(pick);
        }
        if (path.length >= 2) br.push(path);
      }
      if (!br.length) return;
      const word =
        withWord && WORDS.length && !small() && !links.some((l) => l.word) ? WORDS[wi++ % WORDS.length] : null;
      links.push({ o: start, br, t0: performance.now(), dur: 5200 + Math.random() * 1800, word });
    }
    function spawn(w: boolean) {
      for (let t = 0; t < 30; t++) {
        const c = (Math.random() * N) | 0;
        const q = proj[c];
        if (q && q.z > 0.25 && Math.hypot(q.sx - W / 2, q.sy - H / 2) < Math.min(W, H) * 0.3) {
          spawnFrom(c, w);
          return;
        }
      }
    }
    function nearest(maxD: number) {
      let best = -1;
      let bd = maxD * maxD;
      for (let i = 0; i < N; i++) {
        const q = proj[i];
        if (!q || q.z < 0.05) continue;
        const d = (q.sx - mx) ** 2 + (q.sy - my) ** 2;
        if (d < bd) {
          bd = d;
          best = i;
        }
      }
      return best;
    }

    function frame(now: number) {
      if (!W || !ctx) return;
      const cx = W / 2;
      const cy = H / 2 + Math.sin(now / 2200) * H * 0.011;
      const R = Math.min(W, H) * 0.46 * (1 + Math.sin(now / 3400) * 0.012);
      const tE = tilt + Math.sin(now / 5200) * 0.05;
      const cR = Math.cos(rotY);
      const sR = Math.sin(rotY);
      const cT = Math.cos(tE);
      const sT = Math.sin(tE);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < N; i++) {
        const p = pts[i];
        const x = p.x * cR + p.z * sR;
        const z = -p.x * sR + p.z * cR;
        const y2 = p.y * cT - z * sT;
        const z2 = p.y * sT + z * cT;
        proj[i] = { sx: cx + x * R, sy: cy + y2 * R, z: z2 };
      }
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = 0.8;
      for (let m = links.length - 1; m >= 0; m--) {
        const L = links[m];
        const k = (now - L.t0) / L.dur;
        if (k >= 1) {
          links.splice(m, 1);
          continue;
        }
        const s3 = (t: number) => t * t * (3 - 2 * t);
        const env = k < 0.3 ? s3(k / 0.3) : k > 0.6 ? 1 - s3((k - 0.6) / 0.4) : 1;
        const O = proj[L.o];
        const dO = (O.z + 1) / 2;
        ctx.strokeStyle = INK;
        ctx.fillStyle = INK;
        for (let b = 0; b < L.br.length; b++) {
          const P = L.br[b];
          const draw = Math.min(1, Math.max(0, (k - b * 0.05) / 0.5));
          const dE = draw < 0.5 ? 2 * draw * draw : 1 - Math.pow(-2 * draw + 2, 2) / 2;
          const segs = P.length - 1;
          const total = dE * segs;
          let depth = 0;
          for (let s = 0; s <= segs; s++) depth += (proj[P[s]].z + 1) / 2;
          const dz = depth / (segs + 1);
          ctx.globalAlpha = env * (0.07 + dz * 0.3);
          ctx.beginPath();
          ctx.moveTo(proj[P[0]].sx, proj[P[0]].sy);
          let hx = proj[P[0]].sx;
          let hy = proj[P[0]].sy;
          for (let s = 0; s < segs; s++) {
            const seg = Math.min(1, Math.max(0, total - s));
            if (seg <= 0) break;
            const A = proj[P[s]];
            const B = proj[P[s + 1]];
            const mxx = (A.sx + B.sx) / 2;
            const myy = (A.sy + B.sy) / 2;
            const ox = mxx - cx;
            const oy = myy - cy;
            const ol = Math.hypot(ox, oy) || 1;
            const bow = 0.12 * Math.hypot(B.sx - A.sx, B.sy - A.sy);
            const cpx = mxx + (ox / ol) * bow;
            const cpy = myy + (oy / ol) * bow;
            if (seg >= 1) {
              ctx.quadraticCurveTo(cpx, cpy, B.sx, B.sy);
              hx = B.sx;
              hy = B.sy;
            } else {
              const u = seg;
              hx = (1 - u) ** 2 * A.sx + 2 * (1 - u) * u * cpx + u * u * B.sx;
              hy = (1 - u) ** 2 * A.sy + 2 * (1 - u) * u * cpy + u * u * B.sy;
              ctx.quadraticCurveTo(A.sx + u * (cpx - A.sx), A.sy + u * (cpy - A.sy), hx, hy);
            }
          }
          ctx.stroke();
          if (total > 0.05 && total < segs - 0.02) {
            ctx.fillStyle = o.warm;
            ctx.globalAlpha = env * 0.22;
            ctx.beginPath();
            ctx.arc(hx, hy, 5, 0, 6.2832);
            ctx.fill();
            ctx.globalAlpha = env * 0.9;
            ctx.beginPath();
            ctx.arc(hx, hy, 1.8, 0, 6.2832);
            ctx.fill();
            ctx.fillStyle = INK;
          }
          for (let s = 1; s < P.length; s++) {
            const reach = Math.min(1, Math.max(0, total - (s - 1)));
            if (reach <= 0) break;
            const q = proj[P[s]];
            const dq = (q.z + 1) / 2;
            ctx.globalAlpha = env * reach * (0.1 + dq * 0.3);
            ctx.beginPath();
            ctx.arc(q.sx, q.sy, 1 + dq * 1.05, 0, 6.2832);
            ctx.fill();
          }
        }
        ctx.fillStyle = o.warm;
        ctx.globalAlpha = env * (0.1 + dO * 0.16);
        ctx.beginPath();
        ctx.arc(O.sx, O.sy, 7 + dO * 3.2, 0, 6.2832);
        ctx.fill();
        ctx.globalAlpha = env * (0.2 + dO * 0.3);
        ctx.beginPath();
        ctx.arc(O.sx, O.sy, 3.2 + dO * 1.6, 0, 6.2832);
        ctx.fill();
        ctx.globalAlpha = env * (0.45 + dO * 0.5);
        ctx.beginPath();
        ctx.arc(O.sx, O.sy, 1.5 + dO * 1.1, 0, 6.2832);
        ctx.fill();
        if (L.word) {
          const wx = O.sx;
          const wy = O.sy - 16 - k * 8;
          ctx.font = WORD_FONT;
          ctx.textBaseline = "middle";
          ctx.textAlign = "center";
          const ww = ctx.measureText(L.word).width;
          ctx.globalAlpha = env * 0.92;
          ctx.fillStyle = o.wordColor;
          ctx.fillText(
            L.word,
            Math.max(8 + ww / 2, Math.min(W - 8 - ww / 2, wx)),
            Math.max(12, Math.min(H - 12, wy)),
          );
        }
        ctx.fillStyle = INK;
      }
      const proxR = Math.min(W, H) * 0.17;
      for (let i = 0; i < N; i++) {
        const q = proj[i];
        const dd = (q.z + 1) / 2;
        let sx = q.sx;
        let sy = q.sy;
        let boost = 0;
        if (mouseIn && q.z > -0.2) {
          const dx = mx - sx;
          const dy = my - sy;
          const d = Math.hypot(dx, dy);
          if (d < proxR) {
            boost = 1 - d / proxR;
            const pull = boost * boost * 6;
            sx += (dx / (d || 1)) * pull;
            sy += (dy / (d || 1)) * pull;
          }
        }
        const warmth = o.warmDots ? Math.max(0, (q.sy - cy) / R) * Math.max(0, q.z) : 0;
        ctx.fillStyle = warmth > 0.5 ? o.warm : INK;
        ctx.globalAlpha = Math.min(1, o.base + dd * o.depth + boost * 0.45);
        ctx.beginPath();
        ctx.arc(sx, sy, 0.6 + dd * 1.28 + boost * 1.5, 0, 6.2832);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (!reduced && now > nextLink && links.length < 3) {
        spawn(Math.random() < 0.55);
        nextLink = now + 1600 + Math.random() * 1400;
      }
    }

    function resize() {
      if (!wrap || !cv) return;
      DPR = Math.min(2, devicePixelRatio || 1);
      const b = wrap.getBoundingClientRect();
      W = b.width;
      H = b.height;
      cv.width = Math.max(1, Math.round(W * DPR));
      cv.height = Math.max(1, Math.round(H * DPR));
      frame(performance.now());
    }

    const cleanups: (() => void)[] = [];
    const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement, ev: K, fn: (e: HTMLElementEventMap[K]) => void) => {
      el.addEventListener(ev, fn as EventListener);
      cleanups.push(() => el.removeEventListener(ev, fn as EventListener));
    };
    if (interactive) {
      const loc = (e: PointerEvent) => {
        const r = cv.getBoundingClientRect();
        mx = e.clientX - r.left;
        my = e.clientY - r.top;
      };
      let dX = 0;
      let dY = 0;
      on(cv, "pointerdown", (e) => {
        dragging = true;
        moveVel = 0;
        px = e.clientX;
        dX = e.clientX;
        dY = e.clientY;
        cv.style.cursor = "grabbing";
        try {
          cv.setPointerCapture(e.pointerId);
        } catch {
          /* not capturable */
        }
      });
      on(cv, "pointermove", (e) => {
        loc(e);
        mouseIn = true;
        if (!dragging) {
          travel += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0);
          const now = performance.now();
          if (!reduced && travel > 34 && now > nextFire && links.length < 4) {
            const i = nearest(Math.min(W, H) * 0.2);
            if (i >= 0) {
              spawnFrom(i, Math.random() < 0.6);
              nextFire = now + 420;
            }
            travel = 0;
          }
          return;
        }
        const dx = e.clientX - px;
        px = e.clientX;
        rotY += dx * 0.006;
        moveVel = 0.85 * moveVel + 0.15 * ((dx * 0.006) / 16);
        if (reduced) frame(performance.now());
      });
      const up = (e: PointerEvent) => {
        if (!dragging) return;
        dragging = false;
        if (!reduced && Math.abs(e.clientX - dX) + Math.abs(e.clientY - dY) < 6) {
          loc(e);
          const i = nearest(Math.min(W, H) * 0.32);
          if (i >= 0) {
            spawnFrom(i, true);
            spawnFrom(nbr[i][(Math.random() * 6) | 0], false);
          }
        }
        rotVel = Math.max(-0.006, Math.min(0.006, moveVel));
        cv.style.cursor = "grab";
      };
      on(cv, "pointerup", up);
      on(cv, "pointercancel", up);
      on(cv, "pointerleave", () => {
        mouseIn = false;
        mx = my = -1e4;
      });
    }
    resize();
    window.addEventListener("resize", resize);
    cleanups.push(() => window.removeEventListener("resize", resize));

    let raf = 0;
    if (!reduced) {
      const io = new IntersectionObserver(
        (es) => {
          running = es[es.length - 1].isIntersecting;
        },
        { threshold: 0 },
      );
      io.observe(wrap);
      cleanups.push(() => io.disconnect());
      const loop = (now: number) => {
        raf = requestAnimationFrame(loop);
        if (!running || document.hidden) {
          last = now;
          return;
        }
        const dt = Math.min(50, now - last);
        last = now;
        if (!dragging) {
          rotVel += (o.vel - rotVel) * 0.01;
          rotY += rotVel * dt;
        }
        frame(now);
      };
      raf = requestAnimationFrame(loop);
    }
    burstRef.current = () => {
      if (reduced) return;
      for (let i = 0; i < 3; i++) spawn(i === 0);
    };
    return () => {
      cancelAnimationFrame(raf);
      cleanups.forEach((f) => f());
    };
    // The palette and words are fixed for the life of the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    burstRef.current();
  }, [burstKey]);

  return <canvas ref={cvRef} />;
}
