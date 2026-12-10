"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ApAlert } from "@/components/ios/Overlays";
import { draftActions, hasDraftProgress, useConversationDraft } from "@/lib/conversation/draft";
import { draftQuestionNumber } from "@/lib/conversation/session";

/**
 * The detail's one primary button, in the clear toolbar at the bottom:
 * - nothing in progress: "Začať" (done before: "Zopakovať rozhovor");
 * - this conversation in progress: "Pokračovať" with a plain "Začať odznova" above it (asks first);
 * - ANOTHER conversation in progress: the start asks before it replaces it (continue that one / discard and start / back).
 * Reads the draft after mount (null on the server, so the first paint is always "Začať").
 */
export function DetailActions({
  slug,
  childId,
  titles,
  title,
  done = false,
  total,
}: {
  slug: string;
  childId: string;
  titles: Record<string, string>;
  title: string;
  done?: boolean;
  total: number;
}) {
  const t = useTranslations("evV2.detail");
  const ti = useTranslations("evV2.ios");
  const router = useRouter();
  const draft = useConversationDraft(childId);
  const [restartOpen, setRestartOpen] = useState(false);
  const [otherOpen, setOtherOpen] = useState(false);
  const play = `/app/play/${slug}`;
  const mine = draft?.slug === slug && hasDraftProgress(draft);
  const other = draft && draft.slug !== slug && hasDraftProgress(draft) ? draft : null;
  const otherTitle = other ? titles[other.slug] : undefined;

  return (
    <div className="ap-toolbar ap-toolbar--clear">
      <div className="ap-toolbar__in">
        {mine ? (
          <>
            <p className="ap-foot ap-sec ap-center" style={{ paddingBottom: 8 }}>
              {t("progress", { n: draftQuestionNumber(draft?.step ?? 0, total), total })}
            </p>
            <Link href={play} className="ap-btn ap-btn--wide">
              {t("continue")}
            </Link>
            <button type="button" className="ap-btn ap-btn--plain ap-btn--wide" style={{ height: 44, fontSize: 15, marginTop: 2 }} onClick={() => setRestartOpen(true)}>
              {t("restart")}
            </button>
          </>
        ) : (
          <Link
            href={play}
            className="ap-btn ap-btn--wide"
            onClick={(e) => {
              if (!other) return;
              e.preventDefault();
              setOtherOpen(true);
            }}
          >
            {done ? t("repeat") : ti("start")}
          </Link>
        )}
      </div>

      <ApAlert
        variant="alert"
        open={restartOpen}
        title={t("restartTitle")}
        body={t("restartBody")}
        confirmLabel={t("restartConfirm")}
        cancelLabel={t("cancel")}
        destructive
        onCancel={() => setRestartOpen(false)}
        onConfirm={() => {
          setRestartOpen(false);
          router.push(`${play}?restart=1`);
        }}
      />
      <ApAlert
        open={otherOpen && !!other}
        title={t("dialog.title")}
        body={otherTitle ? t("dialog.body", { title: otherTitle }) : t("dialog.bodyNoTitle")}
        confirmLabel={t("dialog.keep")}
        cancelLabel={t("dialog.back")}
        onCancel={() => setOtherOpen(false)}
        onConfirm={() => {
          setOtherOpen(false);
          if (other) router.push(`/app/play/${other.slug}`);
        }}
        extra={{
          label: t("dialog.discard"),
          onClick: () => {
            setOtherOpen(false);
            draftActions(childId).discard();
            router.push(play);
          },
        }}
      />
    </div>
  );
}
