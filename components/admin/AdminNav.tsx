"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const svg = (d: ReactNode) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);

const ITEMS = [
  {
    href: "/admin",
    label: "Prehľad",
    icon: svg(
      <>
        <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
        <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
      </>,
    ),
  },
  {
    href: "/admin/cakacia-listina",
    label: "Čakacia listina",
    icon: svg(
      <>
        <path d="M9 6.5h11M9 12h11M9 17.5h11" />
        <circle cx="4.6" cy="6.5" r=".9" fill="currentColor" />
        <circle cx="4.6" cy="12" r=".9" fill="currentColor" />
        <circle cx="4.6" cy="17.5" r=".9" fill="currentColor" />
      </>,
    ),
  },
  {
    href: "/admin/pouzivatelia",
    label: "Účty",
    icon: svg(
      <>
        <circle cx="9" cy="8" r="3.2" />
        <path d="M3 19.5c.6-3.3 2.9-5 6-5s5.4 1.7 6 5" />
        <circle cx="17" cy="8.8" r="2.6" />
        <path d="M17.2 14.3c2.2.1 3.6 1.5 4 4" />
      </>,
    ),
  },
];

export function AdminNav() {
  const path = usePathname() ?? "";
  return (
    <nav className="ap-adm-nav" aria-label="Konzola">
      {ITEMS.map((it) => {
        const on = it.href === "/admin" ? path === "/admin" : path.startsWith(it.href);
        return (
          <Link key={it.href} href={it.href} className={on ? "ap-adm-nav__a is-on" : "ap-adm-nav__a"} aria-current={on ? "page" : undefined}>
            {it.icon}
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
