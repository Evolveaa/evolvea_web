import type { Viewport } from "next";

/** Viewport of the app (parent area, player): `viewport-fit=cover` for the safe areas, the browser chrome follows the system grey. */
export const iosViewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f2f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};
