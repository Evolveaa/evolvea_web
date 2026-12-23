"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ApCover } from "@/components/ios/Cover";
import type { AreaKind } from "@/components/ios/ui";
import { nbspShort } from "@/components/conversation/text";
import { useDraftSource } from "@/components/parent/progressDraft";
import { draftQuestionNumber } from "@/lib/conversation/session";
import type { DraftHint } from "@/lib/conversation/draftHint";

export interface TodayData {
  slug: string;
  /** exercise number: names the drawing */
  n: number;
  title: string;
  area: AreaKind;
  /** the first skill the conversation builds */
  skill: string;
  questions: number;
  lang?: string;
}

/**
 * "Na dnes": ONE large card in the area colour on top of Cvičenia: an unfinished conversation first ("Rozpracované", "Otázka 3 z 8",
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
    <section className={`ap-today ap-today--${card.area}`} aria-labelledby="ap-today-t">
      <Link href={`/app/conversation/${card.slug}`} className="ap-today__head" aria-labelledby="ap-today-t">
        <ApCover area={card.area} n={card.n} priority />
        <span className="ap-today__k">{resume ? t("resumeKicker") : t("todayKicker")}</span>
        <h2 id="ap-today-t" className="ap-title1" lang={card.lang}>
          {nbspShort(card.title)}
        </h2>
        <span className="ap-today__s" lang={resume ? undefined : card.lang}>
          {resume ? tv("position", { n, total: card.questions }) : card.skill}
        </span>
      </Link>
      <Link href={`/app/play/${card.slug}`} className="ap-btn ap-btn--white ap-btn--wide">
        {resume ? t("continue") : t("start")}
      </Link>
    </section>
  );
}
