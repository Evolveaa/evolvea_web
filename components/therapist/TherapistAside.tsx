"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState, useSyncExternalStore, useTransition } from "react";
import { NavAction, NavIdentity, OptionList, Sheet } from "@/components/ds";
import { signOutAction } from "@/lib/auth/actions";
import { THEME_SETTINGS, applyTheme, readThemeSetting, type ThemeSetting } from "@/lib/ui/theme";

const LOCALES = ["sk", "en", "de"] as const;
type Locale = (typeof LOCALES)[number];
const ONE_YEAR = 60 * 60 * 24 * 365;

const themeListeners = new Set<() => void>();
const subscribeTheme = (l: () => void) => {
  themeListeners.add(l);
  window.addEventListener("storage", l);
  return () => {
    themeListeners.delete(l);
    window.removeEventListener("storage", l);
  };
};

/**
 * Rail footer / tablet header end / end of the phone content (DESIGN-WEB §2.13):
 * identity (avatar 32 + name + role), one row for language and appearance
 * (opens a sheet with both lists), and "Odhlásiť sa".
 */
export default function TherapistAside({ name, role }: { name: string; role: string }) {
  const t = useTranslations("ev");
  const tt = useTranslations("evTherapist");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [, startTransition] = useTransition();
  const theme = useSyncExternalStore(subscribeTheme, readThemeSetting, () => "system" as ThemeSetting);

  const chooseLocale = (next: Locale) => {
    if (next === locale) return;
    document.cookie = `NEXT_LOCALE=${next};path=/;max-age=${ONE_YEAR};samesite=lax`;
    startTransition(() => router.refresh());
  };
  const chooseTheme = (next: ThemeSetting) => {
    applyTheme(next, true);
    themeListeners.forEach((l) => l());
  };

  return (
    <>
      <NavIdentity name={name} role={role} />
      <NavAction icon="globe" label={t(`settings.language.${locale}`)} onClick={() => setOpen(true)} />
      <form action={signOutAction}>
        <NavAction icon="logout" label={t("common.signOut")} type="submit" />
      </form>
      <Sheet open={open} onClose={() => setOpen(false)} title={tt("aside.sheetTitle")} padding="flush">
        <div className="tp-sheet-list">
          <h3 className="tp-sheet-list__h t-over">{t("settings.languageLabel")}</h3>
          <OptionList<Locale>
            label={t("settings.languageLabel")}
            value={locale}
            onChange={chooseLocale}
            options={LOCALES.map((l) => ({ value: l, label: t(`settings.language.${l}`), lang: l }))}
          />
          <h3 className="tp-sheet-list__h t-over">{t("settings.themeLabel")}</h3>
          <OptionList<ThemeSetting>
            label={t("settings.themeLabel")}
            value={theme}
            onChange={chooseTheme}
            options={THEME_SETTINGS.map((v) => ({ value: v, label: t(`settings.theme.${v}`) }))}
          />
        </div>
      </Sheet>
    </>
  );
}
