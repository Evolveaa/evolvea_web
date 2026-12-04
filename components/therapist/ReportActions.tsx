"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ds";

const PERIODS = [4, 8, 12] as const;

/**
 * Toolbar above the printable report: period switcher (server-rendered via
 * ?weeks=…) + the print/save-as-PDF button. Hidden entirely in print CSS.
 */
export default function ReportActions({ childId, weeks }: { childId: string; weeks: number }) {
  const t = useTranslations("therapist.report");

  return (
    <div className="report-actions">
      <nav className="report-actions-periods" aria-label={t("periodLabel")}>
        {PERIODS.map((w) => (
          <Link
            key={w}
            href={`/therapist/families/${childId}/report?weeks=${w}`}
            className="ds-chip report-period"
            aria-current={w === weeks ? "true" : undefined}
            replace
          >
            {t("weeksOption", { weeks: w })}
          </Link>
        ))}
      </nav>
      <Button size="compact" icon="print" block={false} onClick={() => window.print()}>
        {t("printButton")}
      </Button>
    </div>
  );
}
