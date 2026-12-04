import type { ContentLang } from "./types";

/**
 * Content language for a UI locale (REDESIGN D6): `sk → sk`, `en → en`,
 * everything else (`de`) → `sk`. The exercise text exists only in sk and en;
 * when the result differs from the UI locale, wrap spoken content in
 * `lang={exercise.lang}` and show the "content is in Slovak" note.
 */
export function contentLangFor(locale: string | null | undefined): ContentLang {
  return locale === "en" ? "en" : "sk";
}

/** UI locales that have their own about text. */
export type AboutLocale = "sk" | "en" | "de";
export function aboutLocaleFor(locale: string | null | undefined): AboutLocale {
  return locale === "en" || locale === "de" ? locale : "sk";
}
