import localFont from "next/font/local";

/**
 * Instrument Sans (variable, wght 400–700, SIL OFL 1.1), self-hosted.
 *
 * Not next/font/google: Google Fonts now answers Instrument Sans requests with
 * "/l/font?kit=…&skey=…" URLs, which next/font/google cannot map, and the build
 * fails ("next/font/google queries have exactly one entry"). Self-hosting also
 * removes a network dependency from every build.
 *
 * Like Fraunces in components/home/fonts.ts, latin and latin-ext are two
 * families listed one after the other; the browser takes Slovak letters
 * (č, ď, ľ, ň, š, ť, ž) from the latin-ext file.
 */
const latin = localFont({
  src: "./instrument-sans-latin.woff2",
  weight: "400 700",
  style: "normal",
  display: "swap",
  adjustFontFallback: false,
  fallback: [],
  variable: "--inst-latin",
});

const ext = localFont({
  src: "./instrument-sans-latin-ext.woff2",
  weight: "400 700",
  style: "normal",
  display: "swap",
  adjustFontFallback: false,
  fallback: [],
  variable: "--inst-ext",
});

/** class names defining --inst-latin and --inst-ext (put them on the page root) */
export const instrumentVariables = `${latin.variable} ${ext.variable}`;

/** the font-family stack built from those two variables */
export const INSTRUMENT_STACK = "var(--inst-latin), var(--inst-ext)";
