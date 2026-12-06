"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button, ConfirmDialog } from "@/components/ds";
import { draftActions, hasDraftProgress, useConversationDraft } from "@/lib/conversation/draft";

/**
 * Detail dock (Design v2 SPEC §4 "Detail"): the screen's one `.btn`, the pause caption and the guards.
 * - nothing in progress: "Začať rozhovor" (done before: "Zopakovať rozhovor");
 * - this conversation in progress: "Pokračovať" with the quiet "Začať odznova" above it (asks first);
 * - ANOTHER conversation in progress: the start asks before it replaces it (the app's start guard, same
 *   three choices as the player's dialog: continue the one in progress / discard and start / back).
 * Reads the draft after mount (null on the server, so the first paint is always "Začať rozhovor").
 */
export function DetailActions({
  slug,
  childId,
  titles,
  title,
  done = false,
}: {
  slug: string;
  childId: string;
  titles: Record<string, string>;
  title: string;
  /** the child already did this conversation: the one button says "Zopakovať rozhovor" */
  done?: boolean;
}) {
  const t = useTranslations("evV2.detail");
  const router = useRouter();
  const draft = useConversationDraft(childId);
  const [restartOpen, setRestartOpen] = useState(false);
  const [otherOpen, setOtherOpen] = useState(false);
  const play = `/app/play/${slug}`;
  const mine = draft?.slug === slug && hasDraftProgress(draft);
  const other = draft && draft.slug !== slug && hasDraftProgress(draft) ? draft : null;
  const otherTitle = other ? titles[other.slug] : undefined;

  return (
    <div className="v2d-dock">
      <div className="v2d-dock__inner">
        {mine ? (
          <>
            <button type="button" className="v2d-restart" onClick={() => setRestartOpen(true)}>
              {t("restart")}
            </button>
            <Button href={play}>{t("continue")}</Button>
          </>
        ) : (
          <Button
            href={play}
            onClick={(e) => {
              if (!other) return;
              e.preventDefault();
              setOtherOpen(true);
            }}
          >
            {done ? t("repeat") : t("start")}
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={restartOpen}
        title={t("restartTitle")}
        body={t("restartBody")}
        confirmLabel={t("restartConfirm")}
        cancelLabel={t("cancel")}
        onCancel={() => setRestartOpen(false)}
        onConfirm={() => {
          setRestartOpen(false);
          router.push(`${play}?restart=1`);
        }}
      />
      <ConfirmDialog
        open={otherOpen && !!other}
        title={t("dialog.title")}
        body={otherTitle ? t("dialog.body", { title: otherTitle, next: title }) : t("dialog.bodyNoTitle", { next: title })}
        primary="confirm"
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
