import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { MESSAGE_NAMESPACES, mergeMessages, type Messages } from "@/lib/ui/messages";

export const locales = ["sk", "en", "de"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "sk";
export const LOCALE_COOKIE = "NEXT_LOCALE";

/** Dates and times are always shown in Slovak local time (server and client agree). */
export const TIME_ZONE = "Europe/Bratislava";

function isLocale(value: string | undefined): value is Locale {
  return !!value && (locales as readonly string[]).includes(value);
}

/**
 * One namespace file, e.g. messages/ev/sk.json. Bundled through a template
 * import (traced on Vercel). A package that has not landed its directory yet
 * simply contributes nothing.
 */
async function loadNamespace(ns: string, locale: Locale): Promise<Messages | undefined> {
  try {
    return (await import(`../messages/${ns}/${locale}.json`)).default as Messages;
  } catch {
    return undefined;
  }
}

export default getRequestConfig(async () => {
  const store = await cookies();
  const requested = store.get(LOCALE_COOKIE)?.value;
  const locale: Locale = isLocale(requested) ? requested : defaultLocale;

  const [base, ...files] = await Promise.all([
    import(`../messages/${locale}.json`).then((m) => m.default as Messages),
    ...MESSAGE_NAMESPACES.map((ns) => loadNamespace(ns, locale)),
  ]);

  return {
    locale,
    timeZone: TIME_ZONE,
    messages: mergeMessages(
      base,
      Object.fromEntries(MESSAGE_NAMESPACES.map((ns, i) => [ns, files[i]])),
    ),
  };
});
