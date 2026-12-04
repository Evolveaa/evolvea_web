"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Icon, OptionList, Sheet } from "@/components/ds";

const LOCALES = ["sk", "en", "de"] as const;
type Locale = (typeof LOCALES)[number];
const ONE_YEAR = 60 * 60 * 24 * 365;

/**
 * Language pill of the auth chrome (DESIGN-WEB §3.6): globe + code + chevron,
 * opens a sheet with Slovenčina / English / Deutsch. Writes the NEXT_LOCALE
 * cookie and refreshes, like the landing's switcher. The theme toggle is gone
 * from this chrome (the system theme applies before sign-in, §9.9).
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
    document.cookie = `NEXT_LOCALE=${next};path=/;max-age=${ONE_YEAR};samesite=lax`;
    startTransition(() => router.refresh());
  };

  return (
    <>
      <button
        type="button"
        className="au-lang"
        aria-haspopup="dialog"
        aria-label={`${t("language.label")}: ${te(`settings.language.${locale}`)}`}
        aria-busy={pending || undefined}
        onClick={() => setOpen(true)}
      >
        <Icon name="globe" size={16} />
        <span aria-hidden="true">{locale.toUpperCase()}</span>
        <Icon name="chevron-down" size={16} />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t("language.label")} padding="flush">
        <OptionList<Locale>
          label={t("language.label")}
          value={locale}
          onChange={choose}
          options={LOCALES.map((l) => ({
            value: l,
            label: te(`settings.language.${l}`),
            lang: l,
          }))}
        />
      </Sheet>
    </>
  );
}
