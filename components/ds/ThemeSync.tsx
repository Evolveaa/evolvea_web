"use client";

import { useEffect } from "react";
import { applyTheme, readThemeSetting } from "@/lib/ui/theme";

/**
 * While the theme setting is "Podľa systému", follow OS light/dark changes
 * live (the pre-paint script in app/layout.tsx only resolves it on load).
 */
export function ThemeSync() {
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!mq) return;
    const onChange = () => {
      if (readThemeSetting() === "system") applyTheme("system");
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return null;
}
