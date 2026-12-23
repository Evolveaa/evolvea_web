/**
 * Bridge to the Evolvea native shell (Capacitor, repo evolvea_app). The iOS/Android app opens this very site in a
 * WebView; Capacitor injects `window.Capacitor` into the page, so no npm package is needed here. Everything below is
 * client-only and a no-op in a normal browser.
 */

type Listener = { remove: () => Promise<void> | void };
type Plugin = Record<string, (...args: unknown[]) => Promise<unknown>> & {
  addListener?: (event: string, cb: (e: { canGoBack?: boolean; url?: string }) => void) => Promise<Listener>;
};
type CapacitorGlobal = {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  registerPlugin?: (name: string) => Plugin;
  Plugins?: Record<string, Plugin | undefined>;
};

const UA_MARK = "EvolveaApp";
const cache = new Map<string, Plugin | null>();

function capacitor(): CapacitorGlobal | undefined {
  return typeof window === "undefined" ? undefined : (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
}

/** true only inside the Evolvea iOS/Android shell */
export function isNativeApp(): boolean {
  if (typeof window === "undefined") return false;
  if (capacitor()?.isNativePlatform?.()) return true;
  return typeof navigator !== "undefined" && navigator.userAgent.includes(UA_MARK);
}

export function nativePlatform(): "ios" | "android" | "web" {
  const p = capacitor()?.getPlatform?.();
  return p === "ios" || p === "android" ? p : "web";
}

function plugin(name: string): Plugin | null {
  if (!isNativeApp()) return null;
  if (cache.has(name)) return cache.get(name) ?? null;
  const cap = capacitor();
  let p: Plugin | null = null;
  try {
    p = cap?.Plugins?.[name] ?? cap?.registerPlugin?.(name) ?? null;
  } catch {
    p = null;
  }
  cache.set(name, p);
  return p;
}

async function call(name: string, method: string, arg?: unknown): Promise<boolean> {
  const p = plugin(name);
  if (!p || typeof p[method] !== "function") return false;
  try {
    await p[method](arg);
    return true;
  } catch {
    return false;
  }
}

/** Keep the screen awake. Resolves false when not native or the plugin failed: the caller falls back to Wake Lock. */
export function keepAwake(on: boolean): Promise<boolean> {
  return call("KeepAwake", on ? "keepAwake" : "allowSleep");
}

/** Light tap, e.g. when an answer level is chosen. */
export function haptic(): void {
  void call("Haptics", "impact", { style: "LIGHT" });
}

/** Status bar text colour follows the theme: light theme = dark text. */
export function setStatusBar(theme: "light" | "dark"): void {
  void call("StatusBar", "setStyle", { style: theme === "dark" ? "DARK" : "LIGHT" });
}

/** Hide the launch splash (the shell keeps it up until the page has painted; a long native timer is only the safety cap). */
export function hideSplash(): void {
  void call("SplashScreen", "hide", { fadeOutDuration: 250 });
}

/**
 * iOS: the system bar above the keyboard ("‹ › Done"). Capacitor hides it by default, which left parents with no visible
 * way to close the keyboard; tapping outside or dragging the page works too (lib/ui/keyboard.ts).
 */
export function showKeyboardAccessoryBar(): void {
  if (nativePlatform() === "ios") void call("Keyboard", "setAccessoryBarVisible", { isVisible: true });
}

/** Close the on-screen keyboard natively too (a blur alone is ignored by some Android web views). */
export function hideKeyboard(): void {
  void call("Keyboard", "hide");
}

/** Open a URL in the system browser (or mail app). Falls back to window.open outside the shell. */
export function openExternal(url: string): void {
  void (async () => {
    if (await call("AppLauncher", "openUrl", { url })) return;
    window.open(url, "_blank", "noopener,noreferrer");
  })();
}

/* ---------------------------------------------------------------- navigation rules */

/** Paths that belong to the app itself; every other path of this site is marketing and opens in the system browser. */
const IN_APP = [/^\/app(\/|$)/, /^\/login(\/|$)/, /^\/forgot-password(\/|$)/, /^\/register(\/|$)/, /^\/reset-password(\/|$)/, /^\/auth(\/|$)/, /^\/therapist(\/|$)/];

/** URL to hand to the system browser, or null when the link stays inside the app. */
export function externalTarget(href: string, base: string = typeof location === "undefined" ? "http://localhost" : location.href): string | null {
  let u: URL;
  try {
    u = new URL(href, base);
  } catch {
    return null;
  }
  if (u.protocol === "mailto:" || u.protocol === "tel:" || u.protocol === "sms:") return u.href;
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  if (u.origin !== new URL(base).origin) return u.href;
  return IN_APP.some((re) => re.test(u.pathname)) ? null : u.href;
}

/** A plain link to the site root (404 "Domov", wordmark): in the app that means the app home, never Safari. */
export function isBareRoot(href: string, base: string = typeof location === "undefined" ? "http://localhost" : location.href): boolean {
  try {
    const u = new URL(href, base);
    return (u.protocol === "http:" || u.protocol === "https:") && u.origin === new URL(base).origin && u.pathname === "/" && !u.search && !u.hash;
  } catch {
    return false;
  }
}

/** Where to go instead of the marketing homepage (sign-out, deleted account, wordmark). */
export function appHome(): string {
  return isNativeApp() ? "/login" : "/";
}

/**
 * Android hardware back, in this order: let the page handle a cancelable Escape (open sheet /
 * dialog, the conversation player's own leave-confirmation), else history back, else — on a deep page that is the
 * first history entry — go to the app home, else exit on the app root.
 */
export function handleBack(canGoBack: boolean | undefined, exitApp: () => void, goHome: () => void = () => location.replace("/app")): void {
  const esc = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
  document.dispatchEvent(esc);
  if (esc.defaultPrevented) return;
  const path = location.pathname.replace(/\/$/, "");
  const root = path === "/app" || path === "/login" || path === "";
  if (root) exitApp();
  else if (canGoBack ?? history.length > 1) history.back();
  else goHome();
}

/**
 * One-time wiring, called from <NativeBridge/>: html.native class, status bar sync with the theme, Android back
 * button, and system-browser routing for external / marketing links. Returns a cleanup.
 */
export function installNativeBridge(): () => void {
  if (!isNativeApp()) return () => {};
  const html = document.documentElement;
  html.classList.add("native", `native-${nativePlatform()}`);
  // pinch zoom is switched off natively (WKWebView pinch recogniser, Android WebSettings); touch-action in native.css stops double-tap zoom
  showKeyboardAccessoryBar();
  // WKWebView only applies :active (press feedback) when the page has a touch listener
  document.addEventListener("touchstart", () => {}, { passive: true });
  // the page has mounted: lift the splash after the first paint
  const raf = requestAnimationFrame(() => requestAnimationFrame(hideSplash));

  const syncBar = () => setStatusBar(html.getAttribute("data-theme") === "dark" ? "dark" : "light");
  syncBar();
  const mo = new MutationObserver(syncBar);
  mo.observe(html, { attributes: true, attributeFilter: ["data-theme"] });

  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (!a) return;
    const href = a.getAttribute("href") ?? "";
    if (isBareRoot(href)) {
      e.preventDefault();
      e.stopPropagation();
      location.assign("/app");
      return;
    }
    const target = externalTarget(href);
    if (!target) return;
    e.preventDefault();
    e.stopPropagation();
    openExternal(target);
  };
  document.addEventListener("click", onClick, true);

  let backHandle: Listener | undefined;
  let disposed = false;
  const app = plugin("App");
  if (app?.addListener) {
    // the plugin proxy may return the listener handle or a promise of it
    try {
      void Promise.resolve(
        app.addListener("backButton", (ev) =>
          handleBack(ev?.canGoBack, () => {
            void app.exitApp?.();
          }),
        ),
      )
        .then((h) => {
          if (disposed) void h?.remove?.();
          else backHandle = h;
        })
        .catch(() => {});
    } catch {
      /* no back button on this platform */
    }
  }

  return () => {
    disposed = true;
    mo.disconnect();
    document.removeEventListener("click", onClick, true);
    void backHandle?.remove();
    cancelAnimationFrame(raf);
    // the `native` class belongs to the inline script in app/layout.tsx; only the platform class is ours
    html.classList.remove("native-ios", "native-android", "native-web");
  };
}
