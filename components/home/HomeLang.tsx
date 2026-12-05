"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";

const OPTIONS = [
  { locale: "sk", label: "SK", full: "Slovenčina" },
  { locale: "en", label: "EN", full: "English" },
  { locale: "de", label: "DE", full: "Deutsch" },
] as const;
const ONE_YEAR = 60 * 60 * 24 * 365;

/** SK / EN / DE in the footer: writes the NEXT_LOCALE cookie and refreshes (same mechanism as the app's switchers). */
export default function HomeLang() {
  const active = useLocale();
  const t = useTranslations("lang");
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <span className="hm-langs" role="group" aria-label={t("label")} aria-busy={pending || undefined}>
      {OPTIONS.map((o) => (
        <button
          key={o.locale}
          type="button"
          lang={o.locale}
          aria-pressed={o.locale === active}
          aria-label={o.full}
          onClick={() => {
            if (o.locale === active) return;
            document.cookie = `NEXT_LOCALE=${o.locale};path=/;max-age=${ONE_YEAR};samesite=lax`;
            start(() => router.refresh());
          }}
        >
          {o.label}
        </button>
      ))}
    </span>
  );
}
