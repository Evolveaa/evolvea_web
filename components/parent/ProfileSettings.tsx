"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState, useSyncExternalStore, useTransition, type ReactNode } from "react";
import { showToast } from "@/components/ds/Toasts";
import { useTextScale } from "@/components/ds/TextScale";
import { ApSheet } from "@/components/ios/Overlays";
import { Chevron, Ic } from "@/components/ios/ui";
import { setSpeechConsentAction } from "@/lib/parent/actions";
import { TEXT_SCALES, TEXT_SCALE_NAMES, textScaleIndex } from "@/lib/ui/textScale";
import { applyTheme, readThemeSetting, type ThemeSetting } from "@/lib/ui/theme";

const THEMES: readonly ThemeSetting[] = ["light", "dark", "system"];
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

/** A settings row that pushes a list of options (a sheet) with a check on the current one. */
function ChoiceRow<T extends string | number>({
  label,
  value,
  valueLang,
  options,
  current,
  onChoose,
  header,
  busy,
  keepOpen,
}: {
  label: string;
  value: string;
  valueLang?: string;
  options: { value: T; label: string; lang?: string; hint?: string }[];
  current: T;
  onChoose: (v: T) => void;
  header?: ReactNode;
  busy?: boolean;
  /** keep the sheet open after a choice (the text-size preview must be seen) */
  keepOpen?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="ap-row" aria-haspopup="dialog" onClick={() => setOpen(true)} aria-busy={busy || undefined}>
        <span className="ap-grow">{label}</span>
        <span className="ap-val" lang={valueLang}>
          {value}
        </span>
        {busy ? <span className="ap-spin ap-spin--row" aria-hidden="true" /> : <Chevron />}
      </button>
      <ApSheet open={open} onClose={() => setOpen(false)} title={label}>
        {header}
        <div className="ap-group" role="radiogroup" aria-label={label}>
          {options.map((o) => (
            <button
              key={String(o.value)}
              type="button"
              role="radio"
              aria-checked={o.value === current}
              className="ap-row"
              lang={o.lang}
              onClick={() => {
                if (!keepOpen) setOpen(false);
                onChoose(o.value);
              }}
            >
              <span className="ap-grow">
                {o.label}
                {o.hint && (
                  <span className="ap-foot ap-sec" style={{ display: "block" }}>
                    {o.hint}
                  </span>
                )}
              </span>
              {o.value === current && (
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

/**
 * Nastavenia: three rows (Jazyk, Vzhľad, Veľkosť textu), each pushing a short list with a check, plus, only when it is
 * relevant (the consent is already on and must be withdrawable), "Nahrávať odpovede" as a switch. The text size scales
 * only what the parent reads aloud, with a live preview line in its list.
 */
export function ProfileSettings({ childId, voice }: { childId: string; voice: { show: boolean; on: boolean } }) {
  const t = useTranslations("evParent.profile.set");
  const te = useTranslations("ev");
  const ti = useTranslations("evV2.ios");
  const theme = useSyncExternalStore(subscribeTheme, readThemeSetting, () => "system" as ThemeSetting);
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const { scale, setScale } = useTextScale();
  const sizeIndex = textScaleIndex(scale);

  const themeLabel = (v: ThemeSetting) => (v === "system" ? t("themeAuto") : te(`settings.theme.${v}`));
  const sizeLabel = (i: number) => ti(`textSize.${TEXT_SCALE_NAMES[i]}`);

  return (
    <>
      <ChoiceRow<Locale>
        label={t("language")}
        value={te(`settings.language.${locale}`)}
        valueLang={locale}
        current={locale}
        busy={pending}
        options={LOCALES.map((l) => ({ value: l, label: te(`settings.language.${l}`), lang: l, hint: l === "de" ? te("settings.language.deHint") : undefined }))}
        onChoose={(next) => {
          if (next === locale) return;
          document.cookie = `NEXT_LOCALE=${next};path=/;max-age=${ONE_YEAR};samesite=lax`;
          startTransition(() => router.refresh());
        }}
      />
      <ChoiceRow<ThemeSetting>
        label={t("theme")}
        value={themeLabel(theme)}
        current={theme}
        options={THEMES.map((v) => ({ value: v, label: themeLabel(v) }))}
        onChoose={(v) => {
          applyTheme(v, true);
          themeListeners.forEach((l) => l());
        }}
      />
      <ChoiceRow<number>
        label={t("textSize")}
        value={sizeLabel(sizeIndex)}
        current={sizeIndex}
        options={TEXT_SCALES.map((_, i) => ({ value: i, label: sizeLabel(i) }))}
        onChoose={(i) => setScale(TEXT_SCALES[i])}
        keepOpen
        header={
          <>
            <div className="ap-group">
              <p className="ap-prev">{te("settings.textSize.preview")}</p>
            </div>
            <div className="ap-sp-s" />
          </>
        }
      />
      {voice.show && <VoiceRow childId={childId} initial={voice.on} />}
    </>
  );
}

/** "Nahrávať odpovede": consent switch, saved at once (`setSpeechConsentAction`), off by default. */
function VoiceRow({ childId, initial }: { childId: string; initial: boolean }) {
  const t = useTranslations("evParent.profile");
  const router = useRouter();
  const [on, setOn] = useState(initial);
  const [pending, startTransition] = useTransition();
  const change = (next: boolean) => {
    setOn(next);
    startTransition(async () => {
      const fd = new FormData();
      fd.set("child_id", childId);
      if (next) fd.set("consent", "on");
      try {
        await setSpeechConsentAction(fd);
        showToast(next ? t("voiceOn") : t("voiceOff"));
        router.refresh();
      } catch {
        setOn(!next);
        showToast(t("voiceError"));
      }
    });
  };
  return (
    <button type="button" role="switch" aria-checked={on} className="ap-row" disabled={pending} onClick={() => change(!on)}>
      <span className="ap-grow">{t("set.voice")}</span>
      <span className="ap-switch" aria-hidden="true" data-on={on} />
    </button>
  );
}
