"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Prehľad" },
  { href: "/admin/cakacia-listina", label: "Čakacia listina" },
  { href: "/admin/pouzivatelia", label: "Účty" },
];

export function AdminNav() {
  const path = usePathname() ?? "";
  return (
    <nav className="adm-nav" aria-label="Konzola">
      {ITEMS.map((it) => {
        const on = it.href === "/admin" ? path === "/admin" : path.startsWith(it.href);
        return (
          <Link key={it.href} href={it.href} className={on ? "adm-nav__a is-on" : "adm-nav__a"} aria-current={on ? "page" : undefined}>
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
