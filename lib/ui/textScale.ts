/**
 * In-app text size (Profil → Veľkosť textu): Štandardná 1 · Väčšia 1.12 · Najväčšia 1.24.
 * Only the text the parent reads aloud (the player and the story) scales with it, through `--ts` on the `.ap`
 * root (the legacy DS root keeps `--text-scale`). Stored in a cookie so the server renders the right size
 * on the first paint (no hydration flash). Pure + isomorphic (unit-tested).
 */
export const TEXT_SCALES = [1, 1.12, 1.24] as const;
export type TextScale = (typeof TEXT_SCALES)[number];
export const TEXT_SCALE_NAMES = ["normal", "large", "xlarge"] as const;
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
