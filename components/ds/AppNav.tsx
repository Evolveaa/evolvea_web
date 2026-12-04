"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { activeTabIndex, isUnder } from "@/lib/ui/nav";
import { Avatar } from "./Avatar";
import { Icon, type IconName } from "./Icon";

export { activeTabIndex };

export interface AppNavTab {
  href: string;
  label: string;
  icon: IconName;
  /** extra path prefixes that keep this tab active (e.g. "/app/plan" for Cvičenia) */
  activeFor?: string[];
  /**
   * Unread count: phone/tablet show an 8px accent dot, the desktop rail shows
   * the number in --accent (DESIGN-WEB §2.1, §2.13). 0/undefined = nothing.
   * `true` shows the dot everywhere without a number.
   */
  badge?: number | boolean;
  /** visually hidden text for the badge, e.g. "1 nová správa" */
  badgeLabel?: string;
}

export interface AppNavProps {
  tabs: AppNavTab[];
  children: ReactNode;
  /** wordmark link target (the first tab by default) */
  homeHref?: string;
  /** 12/16 --soft line under the rail wordmark ("Portál logopéda") */
  brandSub?: string;
  /**
   * content column: 'column' (DS: 640 tablet / 720 desktop, default),
   * 'split' (parent pages with a context column: 988 at ≥ 1280),
   * 'wide' (therapist: max 1120, padding 40 on desktop)
   */
  width?: "column" | "split" | "wide";
  /**
   * Rail footer on desktop, header end on tablet, end of the content on phones
   * (therapist: identity, language, sign-out — build it with NavIdentity / NavAction).
   */
  aside?: ReactNode;
  /**
   * Path prefixes rendered without navigation (sub-screens such as exercise
   * detail, checkout, redeem): only the children, inside <main id="main">.
   */
  bareOn?: string[];
  /** accessible name of the <nav> (default "Hlavná navigácia") */
  navLabel?: string;
}

/** Move focus to <main> without touching the URL hash. */
function skipToMain(e: MouseEvent<HTMLAnchorElement>) {
  e.preventDefault();
  const main = document.getElementById("main");
  main?.focus();
  main?.scrollIntoView({ block: "start" });
}

/**
 * App frame (DESIGN.md §6.5, §9; DESIGN-WEB §2.1, §2.13, §5):
 * phone  < 768     bottom tab bar (fixed, safe-area aware), N equal tabs, unread dot
 * tablet 768–1099  sticky top bar 56: wordmark left, text tabs centred, aside right
 * desktop ≥ 1100   left rail 232: wordmark (+ sublabel), rows with icon and count, footer aside
 * Children are placed in the content column. Renders the skip link and <main id="main">.
 */
export function AppNav({ tabs, children, homeHref, brandSub, width = "column", aside, bareOn, navLabel }: AppNavProps) {
  const t = useTranslations("ev");
  const pathname = usePathname() ?? "/";
  const bare = bareOn?.some((p) => isUnder(pathname, p)) ?? false;
  const skip = (
    <a className="skip-link" href="#main" onClick={skipToMain}>
      {t("common.skipToContent")}
    </a>
  );

  if (bare) {
    return (
      <div className="shell shell--bare">
        {skip}
        <main id="main" className="shell-bare" tabIndex={-1}>
          {children}
        </main>
      </div>
    );
  }

  const active = activeTabIndex(tabs, pathname);
  return (
    <div className="shell">
      {skip}
      <nav className="shell-nav" aria-label={navLabel ?? t("nav.main")} style={{ "--tab-count": tabs.length } as CSSProperties}>
        <Link href={homeHref ?? tabs[0]?.href ?? "/"} className="shell-nav__brand wordmark">
          {t("app.name")}
          {brandSub && <span className="shell-nav__brand-sub">{brandSub}</span>}
        </Link>
        <ul className="shell-nav__tabs">
          {tabs.map((tab, i) => {
            const on = i === active;
            const count = typeof tab.badge === "number" ? tab.badge : 0;
            const hasBadge = tab.badge === true || count > 0;
            return (
              <li key={tab.href}>
                <Link className="shell-tab" href={tab.href} aria-current={on ? "page" : undefined}>
                  <span className="shell-tab__icon-wrap">
                    <Icon name={tab.icon} size={24} className="shell-tab__icon" />
                    {hasBadge && <span className="shell-tab__dot" aria-hidden="true" />}
                  </span>
                  <span className="shell-tab__label">{tab.label}</span>
                  {hasBadge && <span className="shell-tab__dot shell-tab__dot--text" aria-hidden="true" />}
                  {hasBadge &&
                    (count > 0 ? (
                      <span className="shell-tab__count" aria-hidden="true">
                        {count}
                      </span>
                    ) : (
                      <span className="shell-tab__count shell-tab__count--dot" aria-hidden="true" />
                    ))}
                  {hasBadge && tab.badgeLabel && <span className="visually-hidden">, {tab.badgeLabel}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
        {aside != null && <div className="shell-nav__aside">{aside}</div>}
      </nav>
      <main id="main" className="shell-main" tabIndex={-1}>
        <div className={["shell-content", width !== "column" && `shell-content--${width}`].filter(Boolean).join(" ")}>
          {children}
          {aside != null && <div className="shell-aside-phone">{aside}</div>}
        </div>
      </main>
    </div>
  );
}

/** Rail footer identity: avatar 32 + name + role (DESIGN-WEB §2.13). */
export function NavIdentity({ name, role }: { name: string; role?: string }) {
  return (
    <div className="shell-who">
      <Avatar name={name} size={32} />
      <span className="shell-who__text">
        <span>{name}</span>
        {role && <span className="shell-who__role">{role}</span>}
      </span>
    </div>
  );
}

/**
 * Rail footer row (language, "Odhlásiť sa"): 44 high, 20px icon + 15/500 label.
 * Use `href` for a link, `onClick` for a button, `type="submit"` inside a <form>
 * (server action). On tablet the label is visually hidden behind the icon.
 */
export function NavAction({
  icon,
  label,
  href,
  onClick,
  type = "button",
}: {
  icon: IconName;
  label: string;
  href?: string;
  onClick?: () => void;
  type?: "button" | "submit";
}) {
  const inner = (
    <>
      <Icon name={icon} size={20} />
      <span className="shell-action__label">{label}</span>
    </>
  );
  return href != null ? (
    <Link href={href} className="shell-action">
      {inner}
    </Link>
  ) : (
    <button type={type} className="shell-action" onClick={onClick}>
      {inner}
    </button>
  );
}
