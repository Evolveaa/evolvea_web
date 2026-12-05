"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { AreaMark, V2Icon, type AreaKey } from "@/components/v2";
import type { DraftHint } from "@/lib/conversation/draftHint";
import { useDraftSource } from "./progressDraft";

export interface DraftTitle {
  title: string;
  area: AreaKey;
  lang?: string;
}

/**
 * "Rozpracované": the unfinished conversation as the first row of the history, linking to the player where it
 * resumes (app parity; the draft itself lives on this device, REDESIGN D11). Nothing when there is no draft.
 */
export function ProgressDraftRow({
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
  const tv = useTranslations("evV2.progress");
  const source = useDraftSource(childId, hint, forceHint);
  const d = source ? drafts[source.slug] : undefined;
  if (!source || !d) return null;
  return (
    <Link href={`/app/play/${source.slug}`} className={`v2-pg-row v2-pg-row--draft a-${d.area}`} aria-label={tv("draftOpen", { title: d.title })}>
      <AreaMark area={d.area} size="s" />
      <span className="v2-pg-row__txt">
        <b lang={d.lang}>{d.title}</b>
        <span>{tv("draftMeta")}</span>
      </span>
      <V2Icon name="chevR" size="s" />
    </Link>
  );
}
