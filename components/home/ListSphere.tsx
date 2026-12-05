/**
 * The small globe in the corner of the waiting-list card: the hero sphere's
 * dots (same Fibonacci layout and angle as HomeOrb), drawn once as SVG. One
 * place near the front is an empty amber ring while the form waits; when the
 * visitor joins it fills with light, two rings run out and the globe warms a
 * little. Decorative only (aria-hidden): no numbers, no position, no meaning
 * beyond "your light is on". Animation is CSS, so reduced motion simply shows
 * the end state.
 */

import { useId } from "react";

type Dot = { x: number; y: number; r: number; o: number };

const N = 220;
const ROT_Y = 0.8;
const TILT = -0.3;
/** where "your" place should sit, in sphere units (x right, y down): left of and below the centre, towards the form */
const TARGET = { x: -0.32, y: 0.26 };

function build(): { dots: Dot[]; me: Dot } {
  const ga = Math.PI * (3 - Math.sqrt(5));
  const cy = Math.cos(ROT_Y);
  const sy = Math.sin(ROT_Y);
  const ct = Math.cos(TILT);
  const st = Math.sin(TILT);
  const dots: Dot[] = [];
  let me: Dot | null = null;
  let best = Infinity;
  for (let i = 0; i < N; i++) {
    const y0 = 1 - (i / (N - 1)) * 2;
    const r0 = Math.sqrt(Math.max(0, 1 - y0 * y0));
    const th = ga * i;
    const x0 = Math.cos(th) * r0;
    const z0 = Math.sin(th) * r0;
    // turn around y, then tilt around x
    const x1 = x0 * cy + z0 * sy;
    const z1 = -x0 * sy + z0 * cy;
    const y2 = y0 * ct - z1 * st;
    const z2 = y0 * st + z1 * ct;
    const d = (z2 + 1) / 2; // 0 back … 1 front
    const dot: Dot = {
      x: round(x1),
      y: round(-y2),
      r: round(0.012 + 0.018 * d),
      // quiet: the back half nearly vanishes, so the dots read as one round globe, not as snow
      o: round(0.05 + 0.5 * d * d * d),
    };
    dots.push(dot);
    if (z2 > 0.35) {
      const dist = (dot.x - TARGET.x) ** 2 + (dot.y - TARGET.y) ** 2;
      if (dist < best) {
        best = dist;
        me = dot;
      }
    }
  }
  return { dots: dots.filter((d) => d !== me), me: me ?? dots[0] };
}

const round = (n: number) => Math.round(n * 1000) / 1000;
const { dots: DOTS, me: ME } = build();

export default function ListSphere({ lit }: { lit: boolean }) {
  const gid = `hm-lsph${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg className={`hm-lsph${lit ? " hm-lit" : ""}`} viewBox="-1.12 -1.12 2.24 2.24" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={gid}>
          <stop offset="0" stopColor="#FFE3A3" stopOpacity=".9" />
          <stop offset=".3" stopColor="#F4C25A" stopOpacity=".34" />
          <stop offset="1" stopColor="#F4C25A" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${gid}b`} cx=".4" cy=".36" r=".62">
          <stop offset="0" stopColor="#A9C0F0" stopOpacity=".2" />
          <stop offset=".75" stopColor="#A9C0F0" stopOpacity=".06" />
          <stop offset="1" stopColor="#A9C0F0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${gid}w`} cx={(ME.x + 1.12) / 2.24} cy={(ME.y + 1.12) / 2.24} r=".7">
          <stop offset="0" stopColor="#F4C25A" stopOpacity=".26" />
          <stop offset="1" stopColor="#F4C25A" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* the globe's body and its edge, so it reads as one round thing */}
      <circle r="1.04" fill={`url(#${gid}b)`} />
      <circle className="hm-lsph-warm" r="1.04" fill={`url(#${gid}w)`} />
      <circle className="hm-lsph-rim" r="1.02" />
      <g className="hm-lsph-dots">
        {DOTS.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} fillOpacity={d.o} />
        ))}
      </g>
      <g className="hm-lsph-me" transform={`translate(${ME.x} ${ME.y})`}>
        <circle className="hm-lsph-halo" r=".42" fill={`url(#${gid})`} />
        <circle className="hm-lsph-ring" r=".08" />
        <circle className="hm-lsph-ring hm-lsph-ring2" r=".08" />
        <circle className="hm-lsph-slot" r=".075" />
        <circle className="hm-lsph-core" r=".072" />
      </g>
    </svg>
  );
}
