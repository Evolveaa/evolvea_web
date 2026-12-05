"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button, ConfirmDialog, Note } from "@/components/ds";
import { hasDraftProgress, useConversationDraft } from "@/lib/conversation/draft";

/**
 * Detail dock (DS §8.3, REDESIGN §1.3): "Začať", or — with a local draft of this
 * exercise — "Pokračovať" with the plain link "Začať odznova" above it. Without
 * access (only possible when billing is enabled) the one primary action is the activation. Reads the draft after mount.
 */
export function DetailActions({ slug, childId, locked }: { slug: string; childId: string; locked: boolean }) {
  const t = useTranslations("ev");
  const tp = useTranslations("evParent.detail");
  const router = useRouter();
  const draft = useConversationDraft(childId);
  const [restartOpen, setRestartOpen] = useState(false);
  const play = `/app/play/${slug}`;

  if (locked)
    return (
      <Button href="/app/checkout?from=home" prefetch={false}>
        {tp("activate")}
      </Button>
    );
  if (draft?.slug === slug && hasDraftProgress(draft))
    return (
      <>
        <Button variant="text" onClick={() => setRestartOpen(true)} className="detail-restart">
          {t("detail.restart")}
        </Button>
        <Button href={play}>{t("detail.continue")}</Button>
        <ConfirmDialog
          open={restartOpen}
          title={t("home.restart.title")}
          body={t("home.restart.body")}
          confirmLabel={t("home.restart.confirm")}
          cancelLabel={t("common.cancel")}
          onCancel={() => setRestartOpen(false)}
          onConfirm={() => {
            setRestartOpen(false);
            router.push(`${play}?restart=1`);
          }}
        />
      </>
    );
  return <Button href={play}>{t("detail.start")}</Button>;
}

/** "Máte rozpracované „…“." when a different exercise is unfinished (the player asks before replacing it). */
export function DetailOtherDraft({ slug, childId, titles }: { slug: string; childId: string; titles: Record<string, string> }) {
  const t = useTranslations("ev");
  const draft = useConversationDraft(childId);
  if (!draft || draft.slug === slug || !hasDraftProgress(draft) || !titles[draft.slug]) return null;
  return <Note className="detail-other">{t("detail.activeOther", { title: titles[draft.slug] })}</Note>;
}
