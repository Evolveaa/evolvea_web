"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, type MouseEvent, type ReactNode } from "react";
import { ChildProvider, type KidOption, type NavChild } from "@/components/parent/ChildSwitch";
import { Ic } from "@/components/ios/ui";
import { activeTabIndex, isUnder } from "@/lib/ui/nav";

/** Sub-screens without the tab bar (conversation detail, checkout). */
const BARE = ["/app/conversation", "/app/checkout"];
/** "Ako to funguje" (the method page), under Profil. Lives in lib/v2/routes.ts (server + client). */
export { METHOD_HREF } from "@/lib/v2/routes";
export type { NavChild } from "@/components/parent/ChildSwitch";

export interface ParentNavProps {
  /** no linked child yet: no navigation at all (first login, onboarding) */
  bare?: boolean;
  /** the active child (the initial at the right of the large titles) */
  child?: NavChild | null;
  kids?: KidOption[];
  children: ReactNode;
}

/** Move focus to <main> without touching the URL hash. */
function skipToMain(e: MouseEvent<HTMLAnchorElement>) {
  e.preventDefault();
  const main = document.getElementById("main");
  main?.focus();
  main?.scrollIntoView({ block: "start" });
}

/**
 * Parent shell: the content and ONE floating tab bar with three tabs, Cvičenia · Pokrok · Profil (a translucent
 * capsule: line icons, the active one filled on a grey pill). Sub-screens without it: the conversation detail.
 * Without a linked child (`bare`, the onboarding) there is no navigation at all.
 */
export function ParentNav({ bare, child, kids, children }: ParentNavProps) {
  const t = useTranslations("ev");
  const tp = useTranslations("evParent");
  const pathname = usePathname() ?? "/app";
  // the tapped tab lights up at once; the server answer (and the new pathname) only confirms it
  const [tapped, setTapped] = useState<{ from: string; i: number } | null>(null);

  const skip = (
    <a className="ap-skip skip-link" href="#main" onClick={skipToMain}>
      {t("common.skipToContent")}
    </a>
  );

  if (bare) {
    return (
      <>
        {skip}
        {children}
      </>
    );
  }

  const tabs = [
    { href: "/app", label: t("tabs.exercises"), icon: Ic.tabTalk, activeFor: ["/app/plan", "/app/conversation"] },
    { href: "/app/progress", label: t("tabs.progress"), icon: Ic.tabChart },
    { href: "/app/profile", label: t("tabs.profile"), icon: Ic.tabPerson, activeFor: ["/app/checkout"] },
  ];
  const routeActive = activeTabIndex(tabs, pathname);
  const active = tapped && tapped.from === pathname ? tapped.i : routeActive;
  const showTabs = !BARE.some((p) => isUnder(pathname, p));

  return (
    <ChildProvider value={{ child: child ?? null, kids: kids ?? [] }}>
      {skip}
      <main id="main" tabIndex={-1} style={{ outline: "none" }}>
        {children}
      </main>
      {showTabs && (
        <>
          <div className="ap-tabfade" aria-hidden="true" />
          <nav className="ap-tabbar" aria-label={tp("nav.label")}>
            {tabs.map((tab, i) => (
              <Link key={tab.href} href={tab.href} className="ap-tab" aria-current={i === active ? "page" : undefined} onClick={() => i !== routeActive && setTapped({ from: pathname, i })}>
                <tab.icon on={i === active} />
                {tab.label}
              </Link>
            ))}
          </nav>
        </>
      )}
    </ChildProvider>
  );
}
