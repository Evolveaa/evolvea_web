import localFont from "next/font/local";

/**
 * Design-system fonts (docs/REDESIGN.md §4.6, DESIGN.md §1): variable Inter
 * (wght — the DS needs 650) and variable Fraunces (wght + opsz 9–144 — the
 * spoken roles set opsz 18…40). Self-hosted from the same Fontsource files the
 * new app and the mockups use (styles/ds/fonts, SIL OFL 1.1).
 *
 * Why next/font/local and not next/font/google: the root layout already loads
 * *static* Inter and Fraunces from next/font/google under the plain family
 * names "Inter" / "Fraunces" (dev and production). A second Google instance
 * shares those names, and the browser then picks the static faces — no opsz,
 * no 650. Local fonts get their own family names, so the DS faces never mix
 * with the landing's.
 *
 * `preload: false`: the root layout carries these faces for the legacy CSS (--font-inter / --font-fraunces), but the parent
 * app (styles/ios.css) uses the system font and must not download any web font. Pages that really use them preload
 * the copies in app/fontsPreload.ts (imported by DsRoot); the files are fetched on use only.
 *
 * Each font is split like Google/Fontsource into a `latin` and a `latin-ext`
 * file; they are two families listed one after the other in the tokens
 * (`--font-ui`, `--font-read`), so the browser takes Slovak letters (č, ď, ľ,
 * ň, š, ť, ž) from the latin-ext file — the same per-file run split a
 * `unicode-range` would give. No metric fallback faces (they would catch the
 * latin-ext letters first). DsRoot applies all four `.variable` classes.
 */
export const evInterLatin = localFont({
  src: "../styles/ds/fonts/inter-latin-wght-normal.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  fallback: [],
  variable: "--ev-font-ui-latin",
});

export const evInterExt = localFont({
  src: "../styles/ds/fonts/inter-latin-ext-wght-normal.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  fallback: [],
  variable: "--ev-font-ui-ext",
});

export const evFrauncesLatin = localFont({
  src: "../styles/ds/fonts/fraunces-latin-opsz-normal.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  fallback: [],
  variable: "--ev-font-read-latin",
});

export const evFrauncesExt = localFont({
  src: "../styles/ds/fonts/fraunces-latin-ext-opsz-normal.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  fallback: [],
  variable: "--ev-font-read-ext",
});

/** class names that define the four CSS variables (put them on the `.ev` root) */
export const dsFontVariables = [evInterLatin, evInterExt, evFrauncesLatin, evFrauncesExt].map((f) => f.variable).join(" ");
