/** Pure helpers for AppNav (unit-tested). */

export interface NavMatchable {
  href: string;
  /** extra path prefixes that keep the tab active */
  activeFor?: string[];
}

/** `path` equals `prefix` or lies under it ("/app/plan" is under "/app", "/application" is not). */
export function isUnder(path: string, prefix: string): boolean {
  if (path === prefix) return true;
  return path.startsWith(prefix.endsWith("/") ? prefix : `${prefix}/`);
}

/** Index of the tab whose href / activeFor prefix is the longest match of `path` (−1 if none). */
export function activeTabIndex(tabs: readonly NavMatchable[], path: string): number {
  let best = -1;
  let bestLen = -1;
  tabs.forEach((tab, i) => {
    for (const p of [tab.href, ...(tab.activeFor ?? [])]) {
      if (isUnder(path, p) && p.length > bestLen) {
        best = i;
        bestLen = p.length;
      }
    }
  });
  return best;
}
