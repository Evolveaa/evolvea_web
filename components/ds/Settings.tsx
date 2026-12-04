"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState, useSyncExternalStore, useTransition } from "react";
import { THEME_SETTINGS, applyTheme, readThemeSetting, type ThemeSetting as Theme } from "@/lib/ui/theme";
import { OptionList } from "./OptionList";
import { SettingsRow } from "./SettingsRow";
import { Sheet } from "./Sheet";

/* --------------------------------------------------------------------------- theme */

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
 * Profil → Nastavenia → "Vzhľad": settings row (value = current choice) that
 * opens a sheet with Podľa systému / Svetlý / Tmavý. Writes localStorage.theme
 * and sets data-theme on <html> immediately. Use inside <Group list>.
 */
export function ThemeSetting() {
  const t = useTranslations("ev");
  const [open, setOpen] = useState(false);
  // server snapshot "system": the stored value is only known on the client
  const value = useSyncExternalStore(subscribeTheme, readThemeSetting, () => "system" as Theme);
  const choose = (next: Theme) => {
    applyTheme(next, true);
    themeListeners.forEach((l) => l());
    setOpen(false);
  };
  return (
    <>
      <SettingsRow label={t("settings.themeLabel")} value={t(`settings.theme.${value}`)} onClick={() => setOpen(true)} />
      <Sheet open={open} onClose={() => setOpen(false)} title={t("settings.themeLabel")}>
        <OptionList<Theme>
          label={t("settings.themeLabel")}
          value={value}
          onChange={choose}
          options={THEME_SETTINGS.map((v) => ({ value: v, label: t(`settings.theme.${v}`) }))}
        />
      </Sheet>
    </>
  );
}

/* --------------------------------------------------------------------------- language */

const LOCALES = ["sk", "en", "de"] as const;
type Locale = (typeof LOCALES)[number];
const LANG_TAG: Record<Locale, string> = { sk: "sk", en: "en", de: "de" };
const ONE_YEAR = 60 * 60 * 24 * 365;

/**
 * Profil → Nastavenia → "Jazyk": settings row that opens a sheet with
 * Slovenčina / English / Deutsch (each in its own language). Writes the
 * NEXT_LOCALE cookie and refreshes, so the server re-renders in that language.
 * Use inside <Group list>.
 */
export function LanguageSetting() {
  const t = useTranslations("ev");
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
      <SettingsRow
        label={t("settings.languageLabel")}
        value={<span lang={LANG_TAG[locale]}>{t(`settings.language.${locale}`)}</span>}
        onClick={() => setOpen(true)}
        className={pending ? "is-pending" : undefined}
      />
      <Sheet open={open} onClose={() => setOpen(false)} title={t("settings.languageLabel")}>
        <OptionList<Locale>
          label={t("settings.languageLabel")}
          value={locale}
          onChange={choose}
          options={LOCALES.map((l) => ({
            value: l,
            label: t(`settings.language.${l}`),
            lang: LANG_TAG[l],
            hint: l === "de" ? t("settings.language.deHint") : undefined,
          }))}
        />
      </Sheet>
    </>
  );
}
