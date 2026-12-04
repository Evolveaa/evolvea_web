"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { TEXT_SCALES, TEXT_SCALE_NAMES, textScaleIndex } from "@/lib/ui/textScale";
import { useTextScale } from "./TextScale";

/** localized name of the current text size ("Bežný", "Väčší", …) */
export function useTextSizeName(): string {
  const t = useTranslations("ev");
  const { scale } = useTextScale();
  return t(`settings.textSize.${TEXT_SCALE_NAMES[textScaleIndex(scale)]}`);
}

export interface TextSizeControlProps {
  /** background: 'surface' (player top bar, default) or 'raised' (inside a settings group) */
  tone?: "surface" | "raised";
  /** id of an external label (settings row); default label = "Veľkosť textu" */
  labelledBy?: string;
  className?: string;
}

/**
 * DESIGN.md §6.15: 88 × 36 (44 hit), radius 10, two halves "A" 13/600 | "A" 17/600.
 * Steps 0.9 / 1 / 1.15 / 1.3 scale only the Fraunces (spoken) roles. Ends are
 * aria-disabled; the new size is announced politely. Persists in a cookie.
 */
export function TextSizeControl({ tone = "surface", labelledBy, className }: TextSizeControlProps) {
  const t = useTranslations("ev");
  const { scale, setScale } = useTextScale();
  const i = textScaleIndex(scale);
  const [announce, setAnnounce] = useState("");
  const go = (next: number) => {
    if (next < 0 || next >= TEXT_SCALES.length || next === i) return;
    setScale(TEXT_SCALES[next]);
    setAnnounce(t("common.textSizeNow", { size: t(`settings.textSize.${TEXT_SCALE_NAMES[next]}`) }));
  };
  const atMin = i === 0;
  const atMax = i === TEXT_SCALES.length - 1;
  return (
    <div
      className={["text-size", tone === "raised" && "text-size--raised", className].filter(Boolean).join(" ")}
      role="group"
      aria-label={labelledBy ? undefined : t("player.textSize")}
      aria-labelledby={labelledBy}
    >
      <button
        type="button"
        className="text-size__btn text-size__btn--minus"
        aria-label={t("player.textSmaller")}
        aria-disabled={atMin || undefined}
        onClick={() => go(i - 1)}
      >
        A
      </button>
      <button
        type="button"
        className="text-size__btn text-size__btn--plus"
        aria-label={t("player.textLarger")}
        aria-disabled={atMax || undefined}
        onClick={() => go(i + 1)}
      >
        A
      </button>
      <span className="visually-hidden" aria-live="polite">
        {announce}
      </span>
    </div>
  );
}

/** One-line Fraunces preview under the settings group ("Takto bude vyzerať text, ktorý čítate nahlas."). */
export function TextSizePreview({ className }: { className?: string }) {
  const t = useTranslations("ev");
  return <p className={["t-quote text-size-preview", className].filter(Boolean).join(" ")}>{t("settings.textSize.preview")}</p>;
}
