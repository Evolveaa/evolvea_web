"use client";

import { useEffect } from "react";
import { applyTheme, readThemeSetting } from "@/lib/ui/theme";

const PLAIN = ".ap-page--plain, .ap-ptop--plain, .ap-plain, .ap-auth--plain";

/** Keep <meta name="theme-color"> in step with the resolved theme and the screen background (grey, or white on plain screens). */
function syncThemeColor() {
  const dark = document.documentElement.getAttribute("data-theme") === "dark";
  const plain = !!document.querySelector(PLAIN);
  const color = dark ? "#000000" : plain ? "#ffffff" : "#f2f2f7";
  const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
  if (!metas.length) {
    const m = document.createElement("meta");
    m.name = "theme-color";
    m.content = color;
    document.head.appendChild(m);
    return;
  }
  metas.forEach((m) => {
    m.removeAttribute("media");
    m.content = color;
  });
}

/**
 * While the theme setting is "Podľa systému", follow OS light/dark changes
 * live (the pre-paint script in app/layout.tsx only resolves it on load).
 * Also keeps the browser / status-bar colour right for the chosen theme and screen.
 */
export function ThemeSync() {
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (readThemeSetting() === "system") applyTheme("system");
    };
    mq?.addEventListener("change", onChange);

    let raf = 0;
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(syncThemeColor);
    };
    schedule();
    const html = new MutationObserver(schedule);
    html.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const body = new MutationObserver(schedule);
    body.observe(document.body, { childList: true, subtree: true });
    return () => {
      mq?.removeEventListener("change", onChange);
      html.disconnect();
      body.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
