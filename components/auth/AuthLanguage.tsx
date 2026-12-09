"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { ApSheet } from "@/components/ios/Overlays";
import { Ic } from "@/components/ios/ui";

const LOCALES = ["sk", "en", "de"] as const;
type Locale = (typeof LOCALES)[number];
const ONE_YEAR = 60 * 60 * 24 * 365;
const saveLocale = (l: Locale) => {
  document.cookie = `NEXT_LOCALE=${l};path=/;max-age=${ONE_YEAR};samesite=lax`;
};

/**
 * Language control of the auth screens: the current code in secondary text, opens a sheet with Slovenčina / English /
 * Deutsch (a check on the current one). Writes the NEXT_LOCALE cookie and refreshes, like the landing's switcher.
 */
export default function AuthLanguage() {
  const t = useTranslations("evAuth");
  const te = useTranslations("ev");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const choose = (next: Locale) => {
    setOpen(false);
    if (next === locale) return;
    saveLocale(next);
    startTransition(() => router.refresh());
  };

  return (
    <>
      <button
        type="button"
        className="ap-lang"
        aria-haspopup="dialog"
        aria-label={`${t("language.label")}: ${te(`settings.language.${locale}`)}`}
        aria-busy={pending || undefined}
        onClick={() => setOpen(true)}
      >
        <span aria-hidden="true">{locale.toUpperCase()}</span>
      </button>
      <ApSheet open={open} onClose={() => setOpen(false)} title={t("language.label")}>
        <div className="ap-group" role="radiogroup" aria-label={t("language.label")}>
          {LOCALES.map((l) => (
            <button key={l} type="button" role="radio" aria-checked={l === locale} className="ap-row" lang={l} onClick={() => choose(l)}>
              <span className="ap-grow">{te(`settings.language.${l}`)}</span>
              {l === locale && (
                <span className="ap-check" aria-hidden="true">
                  <Ic.check size={18} strokeWidth={2.6} />
                </span>
              )}
            </button>
          ))}
        </div>
      </ApSheet>
    </>
  );
}
