"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { AreaSquare, Chevron, type AreaKind } from "@/components/ios/ui";
import { nbspShort } from "@/components/conversation/text";
import { useDraftSource } from "@/components/parent/progressDraft";
import { draftQuestionNumber } from "@/lib/conversation/session";
import type { DraftHint } from "@/lib/conversation/draftHint";

export interface TodayData {
  slug: string;
  title: string;
  area: AreaKind;
  questions: number;
  lang?: string;
}

/**
 * "Na dnes": ONE card on top of Cvičenia: an unfinished conversation first ("Rozpracované", "Otázka 3 z 8",
 * "Pokračovať"), else the one the server suggested (not done yet, fits the child's age) with ONE "Začať" that opens the
 * player directly. The title opens the detail. The server and the first client render use `hint` (the draft's cookie
 * mirror); after mount the live local draft takes over.
 */
export function TodayCard({
  childId,
  suggestion,
  drafts,
  hint,
}: {
  childId: string;
  suggestion: TodayData | null;
  drafts: Record<string, TodayData>;
  hint: DraftHint | null;
}) {
  const t = useTranslations("evV2.ios");
  const tv = useTranslations("evV2.home");
  const source = useDraftSource(childId, hint);
  const resume = source && drafts[source.slug] ? { ...drafts[source.slug], step: source.step } : null;
  const card = resume ?? suggestion;
  if (!card) return null;
  const n = resume ? draftQuestionNumber(resume.step, resume.questions) : 0;
  return (
    <section className="ap-today" aria-labelledby="ap-today-t">
      <Link href={`/app/conversation/${card.slug}`} className="ap-today__head" aria-labelledby="ap-today-t">
        <AreaSquare area={card.area} size={44} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <p className="ap-kicker">{resume ? t("resumeKicker") : t("todayKicker")}</p>
          <h2 id="ap-today-t" className="ap-title3" style={{ marginTop: 1 }} lang={card.lang}>
            {nbspShort(card.title)}
          </h2>
          {resume && <p className="ap-sub ap-sec">{tv("position", { n, total: card.questions })}</p>}
        </div>
        <Chevron />
      </Link>
      <Link href={`/app/play/${card.slug}`} className="ap-btn ap-btn--wide">
        {resume ? t("continue") : t("start")}
      </Link>
    </section>
  );
}
