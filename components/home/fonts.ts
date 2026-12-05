import { instrumentVariables } from "@/lib/fonts/instrument";
import localFont from "next/font/local";

/**
 * Fonts for the parents' homepage "/" (design/home-b2c). Instrument Sans is the
 * same family the speech-therapist page uses. Fraunces (variable, with the opsz
 * axis, self-hosted — no Google CDN call) sets the "spoken" sentences, exactly as
 * in the app. The two Fraunces files are copies of the Fontsource latin /
 * latin-ext builds (SIL OFL 1.1) kept next to this file, so this page does not
 * depend on the design system's font directory. As in app/fonts.ts, the latin
 * and latin-ext faces are two families listed one after the other: the browser
 * takes Slovak letters (č, ď, ľ, ň, š, ť, ž) from the latin-ext file.
 */

const serifLatin = localFont({
  src: "./fonts/fraunces-latin-opsz-normal.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  adjustFontFallback: false,
  fallback: [],
  variable: "--hm-serif-latin",
});

const serifExt = localFont({
  src: "./fonts/fraunces-latin-ext-opsz-normal.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  adjustFontFallback: false,
  fallback: [],
  variable: "--hm-serif-ext",
});

/** class names that define the three CSS variables (put them on the `.hm` root) */
export const homeFontVariables = [instrumentVariables, serifLatin.variable, serifExt.variable].join(" ");
