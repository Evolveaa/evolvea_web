/**
 * In-app text size (DESIGN.md §3): small / normal / large / xlarge.
 * Only the Fraunces (spoken) roles scale with it, through `--text-scale` on
 * the `.ev` root. Stored in a cookie so the server renders the right size
 * on the first paint (no hydration flash). Pure + isomorphic (unit-tested).
 */
export const TEXT_SCALES = [0.9, 1, 1.15, 1.3] as const;
export type TextScale = (typeof TEXT_SCALES)[number];
export const TEXT_SCALE_NAMES = ["small", "normal", "large", "xlarge"] as const;
export type TextScaleName = (typeof TEXT_SCALE_NAMES)[number];

export const TEXT_SCALE_COOKIE = "ev_text_scale";
export const DEFAULT_TEXT_SCALE: TextScale = 1;

/** index of the step closest to a stored scale */
export function textScaleIndex(scale: number): number {
  let best = 0;
  TEXT_SCALES.forEach((s, i) => {
    if (Math.abs(s - scale) < Math.abs(TEXT_SCALES[best] - scale)) best = i;
  });
  return best;
}

/** Cookie value → one of the four steps (anything unknown → 1). */
export function parseTextScale(value: string | undefined | null): TextScale {
  if (value == null || value.trim() === "") return DEFAULT_TEXT_SCALE;
  const n = Number(value);
  if (!Number.isFinite(n)) return DEFAULT_TEXT_SCALE;
  const exact = TEXT_SCALES.find((s) => Math.abs(s - n) < 0.001);
  return exact ?? DEFAULT_TEXT_SCALE;
}

/** `document.cookie` assignment for a step (one year, whole site, lax). */
export function textScaleCookie(scale: TextScale): string {
  return `${TEXT_SCALE_COOKIE}=${scale};path=/;max-age=${60 * 60 * 24 * 365};samesite=lax`;
}

export function textScaleName(scale: number): TextScaleName {
  return TEXT_SCALE_NAMES[textScaleIndex(scale)];
}
