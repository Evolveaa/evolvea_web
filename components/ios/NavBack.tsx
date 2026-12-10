"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useScrolled } from "./useScrolled";
import { Ic } from "./ui";

/**
 * Sticky bar of a pushed screen: chevron + name of the screen it returns to, always in reach. It gets the material when
 * content scrolls under it and, once the large title has left the screen, shows the compact centred title (as every iOS bar).
 */
export function NavBack({ href, label, title, children }: { href: string; label: string; title?: string; children?: ReactNode }) {
  const scrolled = useScrolled();
  const titled = useScrolled(56);
  return (
    <nav className="ap-nav ap-nav--bar" aria-label={label} data-scrolled={scrolled}>
      <Link href={href} className="ap-back">
        <Ic.chevL />
        {children ?? label}
      </Link>
      {title && (
        <span className="ap-nav__title" data-on={titled} aria-hidden="true">
          {title}
        </span>
      )}
    </nav>
  );
}
