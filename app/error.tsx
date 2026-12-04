"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import StateView from "@/components/StateView";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("evAuth");
  useEffect(() => {
    // Hook for error reporting (Sentry etc.) — see README "Monitoring".
    console.error(error);
  }, [error]);

  return (
    <StateView
      icon="info"
      title={t("state.error.title")}
      lead={t("state.error.body")}
      action={{ label: t("state.error.retry"), onClick: () => reset() }}
      brandLabel={t("brandLabel")}
    />
  );
}
