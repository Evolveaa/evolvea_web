import type { CSSProperties } from "react";
import { sphereMarkup, type SphereOptions } from "@/lib/v2/art";
import type { AreaKey } from "@/lib/v2/areas";

export interface SphereProps {
  /** CSS width (number = px). The sphere is square; default fills its container. */
  size?: number | string;
  /** one lit dot per finished conversation, in that conversation's area colour (Pokrok header) */
  lit?: readonly AreaKey[];
  /** one amber seed (`--spark` with two halo rings): empty states */
  seed?: boolean;
  /** synapse clusters (Ako to funguje hero) */
  arcs?: number;
  /** dot count, rotation and tilt: pick a different face; the output is deterministic */
  N?: number;
  rotY?: number;
  tilt?: number;
  rScale?: number;
  /** seed of the (deterministic) synapse layout */
  rngSeed?: number;
  /** opacity multiplier of the dots; `faint` = 0.5 (empty Pokrok) */
  dim?: number;
  faint?: boolean;
  className?: string;
  style?: CSSProperties;
}

/**
 * The static dot sphere ("guľa", SPEC §6): Fibonacci points from the landing Orb, pre-rendered, never
 * animated and never in the player. Colour = `--brand` (override with `color`). Server-safe, deterministic.
 */
export function Sphere({ size, lit, seed, arcs, N, rotY, tilt, rScale, rngSeed, dim, faint, className, style }: SphereProps) {
  const opts: SphereOptions = { N, rotY, tilt, rScale, rngSeed, arcs, lit, seed, dim: dim ?? (faint ? 0.5 : 1) };
  for (const k of Object.keys(opts) as (keyof SphereOptions)[]) if (opts[k] === undefined) delete opts[k];
  return (
    <svg
      className={["v2-sphere", className].filter(Boolean).join(" ")}
      viewBox="0 0 200 200"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      style={size !== undefined ? { width: size, ...style } : style}
      dangerouslySetInnerHTML={{ __html: sphereMarkup(opts) }}
    />
  );
}

/** Shared symbols for the two sphere crops used all over (cover slivers, rail card). Rendered by V2Screen. */
export function V2Sprite() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      <symbol id="v2-sph-s" viewBox="0 0 200 200" dangerouslySetInnerHTML={{ __html: sphereMarkup({ N: 240, rotY: 1.6, tilt: -0.5, rScale: 1.5 }) }} />
      <symbol id="v2-sph-m" viewBox="0 0 200 200" dangerouslySetInnerHTML={{ __html: sphereMarkup({ N: 300, rotY: 0.4, tilt: -0.25 }) }} />
    </svg>
  );
}

/** A sphere drawn from the shared sprite (cheap: no extra circles in the DOM). Needs V2Screen above it. */
export function SphereRef({ symbol = "m", className, style }: { symbol?: "s" | "m"; className?: string; style?: CSSProperties }) {
  return (
    <svg className={["v2-sphere", className].filter(Boolean).join(" ")} viewBox="0 0 200 200" fill="currentColor" aria-hidden="true" focusable="false" style={style}>
      <use href={`#v2-sph-${symbol}`} />
    </svg>
  );
}
