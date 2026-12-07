"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ds";
import { draftQuestionNumber } from "@/lib/conversation/session";
import type { DraftHint } from "@/lib/conversation/draftHint";
import { useDraftSource } from "./progressDraft";

export interface DraftTitle {
  title: string;
  /** number of questions (for "otázka 2 z 6") */
  questions: number;
  lang?: string;
}

/**
 * "Rozpracované": the unfinished conversation as ONE neutral card at the top of Pokrok ("Rozpracované: Stratený
 * balón · otázka 2 z 6" + "Pokračovať"), never as a row of the history (where it looked like a duplicate of the
 * finished one). The draft itself lives on this device (REDESIGN D11). Nothing when there is no draft.
 */
export function ProgressDraftCard({
  childId,
  hint,
  drafts,
  forceHint,
}: {
  childId: string;
  hint: DraftHint | null;
  drafts: Record<string, DraftTitle>;
  forceHint?: boolean;
}) {
  const tv = useTranslations("evV2.progress.draftCard");
  const source = useDraftSource(childId, hint, forceHint);
  const d = source ? drafts[source.slug] : undefined;
  if (!source || !d) return null;
  const n = draftQuestionNumber(source.step, d.questions);
  return (
    <section className="v2-pg-draft" aria-label={tv("label")}>
      <div className="v2-pg-draft__txt">
        <p className="v2-cap">{tv("label")}</p>
        <b lang={d.lang}>{d.title}</b>
        <span className="v2-cap">{tv("step", { n, total: d.questions })}</span>
      </div>
      <Button href={`/app/play/${source.slug}`} variant="secondary" size="small" block={false}>
        {tv("action")}
      </Button>
    </section>
  );
}
