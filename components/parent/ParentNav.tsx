"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { AppNav, type AppNavTab } from "@/components/ds";
import { isUnder } from "@/lib/ui/nav";

/** Sub-screens without navigation (DESIGN-WEB §3: exercise detail, checkout). */
const BARE = ["/app/conversation", "/app/checkout"];
/** Screens with a context column at ≥ 1280 (DESIGN-WEB §5.1). */
const SPLIT = ["/app", "/app/progress"];

/**
 * Parent shell (REDESIGN §1.1): 4 tabs Cvičenia · Pokrok · Správy · Profil,
 * unread dot on Správy. `bare` hides the navigation everywhere (first login
 * without a linked child, DESIGN-WEB §3.5).
 */
export function ParentNav({ unread, bare, children }: { unread: number; bare?: boolean; children: ReactNode }) {
  const t = useTranslations("ev");
  const tp = useTranslations("evParent");
  const pathname = usePathname() ?? "/app";
  const tabs: AppNavTab[] = [
    { href: "/app", label: t("tabs.exercises"), icon: "book-open", activeFor: ["/app/plan", "/app/conversation"] },
    { href: "/app/progress", label: t("tabs.progress"), icon: "bars" },
    {
      href: "/app/messages",
      label: t("tabs.messages"),
      icon: "chat",
      badge: unread > 0 ? unread : undefined,
      badgeLabel: unread > 0 ? t("nav.unread", { n: unread }) : undefined,
    },
    { href: "/app/profile", label: t("tabs.profile"), icon: "user", activeFor: ["/app/checkout"] },
  ];
  const split = SPLIT.some((p) => pathname === p);
  return (
    <AppNav
      tabs={tabs}
      homeHref="/app"
      navLabel={tp("nav.label")}
      width={split ? "split" : "column"}
      bareOn={bare ? ["/app"] : BARE.filter((p) => isUnder(pathname, p))}
    >
      {children}
    </AppNav>
  );
}
