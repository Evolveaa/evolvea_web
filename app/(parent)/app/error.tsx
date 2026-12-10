"use client";

import { useTranslations } from "next-intl";
import { Ic } from "@/components/ios/ui";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("evAuth");
  return (
    <div className="ap-page ap-page--tabs">
      <div className="ap-empty">
        <Ic.search size={48} />
        <h2 className="ap-title3">{t("state.error.title")}</h2>
        <button type="button" className="ap-btn" onClick={reset}>
          {t("state.error.retry")}
        </button>
      </div>
    </div>
  );
}
