"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState, useSyncExternalStore, useTransition } from "react";
import { OptionList, Sheet, Switch, showToast } from "@/components/ds";
import { ProfileRow } from "@/components/parent/ProfileRow";
import { Card } from "@/components/v2/Card";
import { Segmented } from "@/components/v2/Segmented";
import { TextSizeSegmented } from "@/components/v2/TextSizeSegmented";
import { setSpeechConsentAction } from "@/lib/parent/actions";
import { applyTheme, readThemeSetting, type ThemeSetting } from "@/lib/ui/theme";

/* mockup order: Svetlý · Tmavý · Auto */
const THEME_ORDER: readonly ThemeSetting[] = ["light", "dark", "system"];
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
 * The settings card of Profil (SPEC §4): Vzhľad and Veľkosť textu as segmented controls, Jazyk opening a sheet, and
 * "Nahrávať odpovede" as a switch (off by default) — shown only when it is relevant: a therapist is connected, or
 * the consent is already on and must be withdrawable.
 */
export function ProfileSettings({ childId, voice }: { childId: string; voice: { show: boolean; on: boolean } }) {
  const t = useTranslations("evParent.profile.set");
  const te = useTranslations("ev");
  const theme = useSyncExternalStore(subscribeTheme, readThemeSetting, () => "system" as ThemeSetting);

  const themeLabel = (v: ThemeSetting) => (v === "system" ? t("themeAuto") : te(`settings.theme.${v}`));

  return (
    <Card as="section" tone="default" className="v2-pf-card v2-pf-card--set" aria-labelledby="pf-set-h">
      <h2 className="v2-pf-card__h" id="pf-set-h">
        {t("title")}
      </h2>
      <ProfileRow
        icon="contrast"
        label={t("theme")}
        control={() => (
          <Segmented<ThemeSetting>
            variant="compact"
            label={t("theme")}
            value={theme}
            options={THEME_ORDER.map((v) => ({ value: v, label: themeLabel(v) }))}
            onChange={(v) => {
              applyTheme(v, true);
              themeListeners.forEach((l) => l());
            }}
            className="v2-pf-seg"
          />
        )}
      />
      <ProfileRow
        icon="textsize"
        label={t("textSize")}
        control={() => <TextSizeSegmented className="v2-pf-seg" />}
      />
      <LanguageRow />
      {voice.show && <VoiceRow childId={childId} initial={voice.on} />}
    </Card>
  );
}

function LanguageRow() {
  const t = useTranslations("evParent.profile.set");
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
      <ProfileRow icon="globe" label={t("language")} value={<span lang={locale}>{te(`settings.language.${locale}`)}</span>} onClick={() => setOpen(true)} busy={pending} />
      <Sheet open={open} onClose={() => setOpen(false)} title={t("language")}>
        <OptionList<Locale>
          label={t("language")}
          value={locale}
          onChange={choose}
          options={LOCALES.map((l) => ({
            value: l,
            label: te(`settings.language.${l}`),
            lang: l,
            hint: l === "de" ? te("settings.language.deHint") : undefined,
          }))}
        />
      </Sheet>
    </>
  );
}

/** "Nahrávať odpovede": consent switch, saved at once (`setSpeechConsentAction`), off by default. */
function VoiceRow({ childId, initial }: { childId: string; initial: boolean }) {
  const t = useTranslations("evParent.profile");
  const router = useRouter();
  const [on, setOn] = useState(initial);
  const [info, setInfo] = useState(false);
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
    <>
      <ProfileRow
        icon="mic"
        label={t("set.voice")}
        caption={
          <>
            {t("set.voiceCaption")}{" "}
            <button type="button" className="v2-pf-more" onClick={() => setInfo(true)}>
              {t("set.voiceMore")}
            </button>
          </>
        }
        labelId="pf-voice-l"
        control={(id) => <Switch labelledBy={id} checked={on} disabled={pending} onChange={(e) => change(e.target.checked)} />}
      />
      <Sheet open={info} onClose={() => setInfo(false)} title={t("voice")}>
        <p className="v2-pf-sheet-text">{t("voiceHint")}</p>
      </Sheet>
    </>
  );
}
