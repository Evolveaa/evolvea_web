import type { Viewport } from "next";

/**
 * Viewport for layouts that render DsRoot (REDESIGN §4.1): browser chrome
 * colour = the DS page background, and `viewport-fit=cover` so the safe-area
 * insets (notch, home indicator) reach the CSS env() values. Zoom stays enabled.
 *   export const viewport = dsViewport;
 * The root layout keeps its own value for the landing.
 */
export const dsViewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f2ec" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1322" },
  ],
};

/** Same for the Design v2 areas (`<DsRoot className="ev-v2">`): the browser chrome matches the v2 `--paper` ground. */
export const dsViewportV2: Viewport = {
  ...dsViewport,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf8" },
    { media: "(prefers-color-scheme: dark)", color: "#0e131d" },
  ],
};
