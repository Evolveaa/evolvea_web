"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import type { MouseEvent, ReactNode } from "react";
import { ChildSheet, type KidOption } from "@/components/parent/ChildSheet";
import { BrandMark } from "@/components/v2/BrandMark";
import { ChildAvatar } from "@/components/v2/Avatars";
import { V2Icon } from "@/components/v2/V2Icon";
import { V2Screen } from "@/components/v2/Screen";
import { SphereRef } from "@/components/v2/Sphere";
import type { V2IconName } from "@/lib/v2/art";
import { activeTabIndex, isUnder } from "@/lib/ui/nav";
import { childAvatarVariant } from "@/lib/parent/avatar";
import { METHOD_HREF, METHOD_SOURCE_COUNT } from "@/lib/v2/routes";

/** Sub-screens without navigation (exercise detail, checkout). */
const BARE = ["/app/conversation", "/app/checkout"];
/** "Ako to funguje" (the method page): the rail card, under Profil. Lives in lib/v2/routes.ts (server + client). */
export { METHOD_HREF } from "@/lib/v2/routes";

export interface NavChild {
  id: string;
  name: string;
  /** "7 rokov" (second line of the rail chip); omitted when the age is unknown */
  meta?: string;
  /** stored `children.avatar` ("a1".."a6", or an old emoji); without it the avatar is derived from the id */
  avatar?: string | null;
}

export interface ParentNavProps {
  /**
   * Profil shows an unread dot: the linked therapist has unread messages for this family. Always false when the
   * active child has no therapist (the messages entry points are hidden then).
   */
  unread: number;
  /** no linked child yet: no navigation at all (first login, invite-code screen) */
  bare?: boolean;
  /** the active child (chip in the top bar and the rail foot) */
  child?: NavChild | null;
  /** more than one child: the chip opens the switch sheet */
  kids?: KidOption[];
  children: ReactNode;
}

interface Tab {
  href: string;
  label: string;
  icon: V2IconName;
  activeFor?: string[];
  dot?: boolean;
}

/** Move focus to <main> without touching the URL hash. */
function skipToMain(e: MouseEvent<HTMLAnchorElement>) {
  e.preventDefault();
  const main = document.getElementById("main");
  main?.focus();
  main?.scrollIntoView({ block: "start" });
}

function ChildChip({ child, kids, variant }: { child: NavChild; kids?: KidOption[]; variant: "chip" | "rail" }) {
  const t = useTranslations("evV2.nav");
  if (kids && kids.length > 1) return <ChildSheet kids={kids} activeId={child.id} variant={variant} chipMeta={child.meta} />;
  return (
    <Link href="/app/profile" className={variant === "rail" ? "v2-who v2-who--flat" : "v2-who"} aria-label={t("childLink", { name: child.name })}>
      <ChildAvatar variant={childAvatarVariant(child.avatar, child.id)} />
      <span className="v2-who__txt">
        <b>{child.name}</b>
        {child.meta && <i>{child.meta}</i>}
      </span>
    </Link>
  );
}

/**
 * Parent shell (Design v2 SPEC §3, owner decision 2026-12-05): THREE tabs Cvičenia · Pokrok · Profil.
 * Mobile (container < 900): top bar 56 (brand mark + child chip), content, sticky tab bar (90 % paper, 14 px blur).
 * Desktop (container ≥ 900): a full-height sticky 256 px rail with the brand mark, the 3 tabs, a foot with the
 * "Ako to funguje" card and the child chip. There is no Správy tab: the therapist is optional and her messages live
 * inside Profil (`/app/profile/messages`); Profil carries an accent dot while they are unread.
 * `bare` (no linked child) hides the navigation everywhere. Also the container for the v2 container query.
 */
export function ParentNav({ unread, bare, child, kids, children }: ParentNavProps) {
  const t = useTranslations("ev");
  const tv = useTranslations("evV2.nav");
  const tp = useTranslations("evParent");
  const pathname = usePathname() ?? "/app";

  const skip = (
    <a className="skip-link" href="#main" onClick={skipToMain}>
      {t("common.skipToContent")}
    </a>
  );

  if (bare || BARE.some((p) => isUnder(pathname, p))) {
    return (
      <V2Screen>
        <div className="shell shell--bare v2-bare">
          {skip}
          <main id="main" className="shell-bare" tabIndex={-1}>
            {children}
          </main>
        </div>
      </V2Screen>
    );
  }

  const tabs: Tab[] = [
    { href: "/app", label: t("tabs.exercises"), icon: "grid", activeFor: ["/app/plan", "/app/conversation"] },
    { href: "/app/progress", label: t("tabs.progress"), icon: "path" },
    { href: "/app/profile", label: t("tabs.profile"), icon: "user", activeFor: ["/app/checkout"], dot: unread > 0 },
  ];
  const active = activeTabIndex(tabs, pathname);
  const methodActive = isUnder(pathname, METHOD_HREF);
  const railActive = methodActive ? -1 : active;
  const unreadLabel = unread > 0 ? t("nav.unread", { n: unread }) : undefined;

  const items = (current: number) =>
    tabs.map((tab, i) => (
      <Link key={tab.href} href={tab.href} aria-current={i === current ? "page" : undefined}>
        <span className="v2-tabbar__ic">
          <V2Icon name={tab.icon} />
          {tab.dot && <i className="v2-dot" aria-hidden="true" />}
        </span>
        {tab.label}
        {tab.dot && unreadLabel && <span className="visually-hidden">, {unreadLabel}</span>}
      </Link>
    ));

  const brand = (
    <Link href="/app" aria-label={tv("home")}>
      <BrandMark name={t("app.name")} />
    </Link>
  );

  return (
    <V2Screen>
      <div className="v2-shell">
        {skip}
        <aside className="v2-rail">
          {brand}
          <nav className="v2-rail__nav" aria-label={tp("nav.label")}>
            {tabs.map((tab, i) => (
              <Link key={tab.href} href={tab.href} aria-current={i === railActive ? "page" : undefined}>
                <V2Icon name={tab.icon} />
                {tab.label}
                {tab.dot && <i className="v2-rail__dot" aria-hidden="true" />}
                {tab.dot && unreadLabel && <span className="visually-hidden">, {unreadLabel}</span>}
              </Link>
            ))}
          </nav>
          <div className="v2-rail__foot">
            <Link href={METHOD_HREF} className="v2-railcard" aria-current={methodActive ? "page" : undefined}>
              <SphereRef symbol="s" className="v2-railcard__orb" />
              <span className="v2-kicker v2-kicker--plain">{tv("method")}</span>
              <span className="v2-railcard__t">{tv("methodSources", { n: METHOD_SOURCE_COUNT })}</span>
              <span className="v2-railcard__l">
                {tv("methodLink")}
                <V2Icon name="chevR" size="xs" />
              </span>
            </Link>
            {child && <ChildChip child={child} kids={kids} variant="rail" />}
          </div>
        </aside>
        <div className="v2-col">
          <main id="main" className="v2-main" tabIndex={-1}>
            <div className="v2-mtop">
              {brand}
              {child && <ChildChip child={child} kids={kids} variant="chip" />}
            </div>
            {children}
          </main>
          <nav className="v2-tabbar" aria-label={tp("nav.label")}>
            {items(active)}
          </nav>
        </div>
      </div>
    </V2Screen>
  );
}
