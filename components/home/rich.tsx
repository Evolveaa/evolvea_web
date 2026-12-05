import { Fragment, type ReactNode } from "react";

/**
 * Tiny inline markup for the evHome messages. next-intl's rich-text tags are not
 * used there (the namespace test formats every message without tag handlers), so:
 *   **bold**              → <b>
 *   info@evolvea.sk       → mailto link (withMail)
 */
export function md(text: string): ReactNode[] {
  return text.split("**").map((part, i) => (i % 2 ? <b key={i}>{part}</b> : <Fragment key={i}>{part}</Fragment>));
}

/** Typographic quotes by content language: „…“ for sk/de, “…” for en. */
export function quoteMarks(lang: string): [string, string] {
  return lang === "en" ? ["\u201c", "\u201d"] : ["\u201e", "\u201c"];
}

export function q(lang: string, text: string): string {
  const [o, c] = quoteMarks(lang);
  return `${o}${text}${c}`;
}

export const MAIL = "info@evolvea.sk";

export function withMail(text: string): ReactNode[] {
  return text.split(MAIL).flatMap((part, i, all) =>
    i < all.length - 1
      ? [<Fragment key={`t${i}`}>{part}</Fragment>, <a key={`m${i}`} href={`mailto:${MAIL}`}>{MAIL}</a>]
      : [<Fragment key={`t${i}`}>{part}</Fragment>],
  );
}
