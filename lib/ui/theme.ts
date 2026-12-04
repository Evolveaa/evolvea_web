/**
 * Theme setting (Profil → Vzhľad): system / light / dark. Stored in
 * localStorage.theme exactly like the landing's ThemeToggle ("system" is
 * stored as "system"; the pre-paint script in app/layout.tsx treats any value
 * other than light/dark as system) and applied as data-theme on <html>.
 * Client-only.
 */
export type ThemeSetting = "system" | "light" | "dark";
export const THEME_SETTINGS: readonly ThemeSetting[] = ["system", "light", "dark"];
export const THEME_STORAGE_KEY = "theme";

export function readThemeSetting(): ThemeSetting {
  try {
    const v = localStorage.getItem(THEME_STORAGE_KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

export function resolveTheme(setting: ThemeSetting): "light" | "dark" {
  if (setting !== "system") return setting;
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** Persist (optional) and apply on <html data-theme>. */
export function applyTheme(setting: ThemeSetting, persist = false) {
  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, setting);
    } catch {
      /* private mode — ignore */
    }
  }
  document.documentElement.setAttribute("data-theme", resolveTheme(setting));
}
