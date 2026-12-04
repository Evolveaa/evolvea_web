"use client";

import { useTranslations } from "next-intl";
import { Group, Row, SectionHeader } from "@/components/ds";
import { hasDraftProgress, useConversationDraft } from "@/lib/conversation/draft";

export interface ConversationItem {
  slug: string;
  n: number;
  title: string;
  href: string;
  /** "{format} · {min}–{max} rokov · {time}" as separate parts */
  parts: string[];
  /** short format label (first part), reused for the draft / done meta */
  format: string;
  /** "Hotové 28. 11." when done */
  doneLabel?: string;
  lang?: string;
}

export interface AreaGroup {
  area: string;
  title: string;
  done: number;
  items: ConversationItem[];
}

/**
 * DS §8.2 area sections: section header "done z visible" + one group of
 * exercise rows (§6.6). The row of an unfinished conversation (local draft)
 * reads "{format} · Rozpracované" after mount.
 */
export function ConversationAreas({ groups, childId }: { groups: AreaGroup[]; childId: string }) {
  const t = useTranslations("ev");
  const draft = useConversationDraft(childId);
  const draftSlug = hasDraftProgress(draft) ? draft?.slug : undefined;
  const sep = t("common.separator");
  const meta = (parts: string[]) =>
    parts.map((p, i) => (
      <span key={i} className="row__meta-item">
        {p}
        {i < parts.length - 1 && <span aria-hidden="true">{sep}</span>}
        {i < parts.length - 1 && <span className="visually-hidden">, </span>}
      </span>
    ));
  return (
    <>
      {groups.map((g) => (
        <section key={g.area} className="home-area">
          <SectionHeader id={`home-area-${g.area}`} level={3} title={g.title} done={g.done} total={g.items.length} />
          <Group list labelledBy={`home-area-${g.area}`}>
            {g.items.map((it) => {
              const inProgress = it.slug === draftSlug;
              const done = !inProgress && it.doneLabel != null;
              const parts = inProgress ? [it.format, t("exercise.inProgress")] : done ? [it.format, it.doneLabel!] : it.parts;
              return (
                <Row
                  key={it.slug}
                  href={it.href}
                  lead={it.n}
                  title={<span lang={it.lang}>{it.title}</span>}
                  meta={meta(parts)}
                  wrap
                  trailing={done ? "check" : "chevron"}
                  trailingLabel={done ? t("exercise.done") : undefined}
                />
              );
            })}
          </Group>
        </section>
      ))}
    </>
  );
}
