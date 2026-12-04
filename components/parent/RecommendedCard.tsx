"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useSyncExternalStore } from "react";
import { Button, ConfirmDialog } from "@/components/ds";
import { hasDraftProgress, useConversationDraft } from "@/lib/conversation/draft";
import type { DraftHint } from "@/lib/conversation/draftHint";

/** What the server picked for the card (REDESIGN §1.2 priority 2–4, DESIGN-WEB §3.1). */
export type CardData =
  | {
      kind: "start";
      overline: string;
      title: string;
      /** meta lines under the title (body --soft); join values with a non-breaking " · " so it never starts or ends a line */
      meta: string[];
      action: string;
      /** the button: player or checkout */
      href: string;
      /** tapping the card body (title link) opens the detail; omitted for plan items */
      detailHref?: string;
      /** lang of the title when it differs from the UI (de → sk content) */
      lang?: string;
    }
  | { kind: "info"; title: string; body: string };

export interface DraftTitle {
  title: string;
  questions: number;
  lang?: string;
}

/**
 * DS §6.8 recommended card. A local draft of an unfinished conversation
 * (priority 1) replaces the server's choice. The server and the first client
 * render use `hint` (the draft's cookie mirror, draftHint.ts), so the right card
 * is there from the first paint with no hydration mismatch; after mount the
 * live localStorage draft takes over. `locked` (no access) keeps the
 * activation card even when a draft exists.
 */
export function RecommendedCard({
  card,
  childId,
  drafts,
  locked,
  hint,
}: {
  card: CardData | null;
  childId: string;
  drafts: Record<string, DraftTitle>;
  locked: boolean;
  hint: DraftHint | null;
}) {
  const t = useTranslations("ev");
  const router = useRouter();
  const live = useConversationDraft(childId);
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [restartOpen, setRestartOpen] = useState(false);
  const source: DraftHint | null = hydrated ? (live && hasDraftProgress(live) ? { slug: live.slug, step: live.step } : null) : hint;
  const resume = !locked && source && drafts[source.slug] ? { slug: source.slug, step: source.step, ...drafts[source.slug] } : null;

  if (resume) {
    const n = Math.min(Math.max(resume.step - 1, 1), resume.questions);
    return (
      <section className="home-card home-card--resume" aria-labelledby="home-card-title">
        <div className="home-card__text">
          <p className="t-over t-accent">{t("home.continue.label")}</p>
          <h2 id="home-card-title" className="t-title home-card__title">
            <Link className="home-card__link" href={`/app/conversation/${resume.slug}`} lang={resume.lang}>
              {resume.title}
            </Link>
          </h2>
          <p className="t-body t-soft home-card__meta">{t("home.continue.progress", { n, total: resume.questions })}</p>
        </div>
        <div className="home-card__actions">
          <Button size="card" href={`/app/play/${resume.slug}`}>
            {t("home.continue.action")}
          </Button>
          <Button variant="text" onClick={() => setRestartOpen(true)} className="home-card__restart">
            {t("home.continue.restart")}
          </Button>
        </div>
        <ConfirmDialog
          open={restartOpen}
          title={t("home.restart.title")}
          body={t("home.restart.body")}
          confirmLabel={t("home.restart.confirm")}
          cancelLabel={t("common.cancel")}
          onCancel={() => setRestartOpen(false)}
          onConfirm={() => {
            setRestartOpen(false);
            router.push(`/app/play/${resume.slug}?restart=1`);
          }}
        />
      </section>
    );
  }

  if (!card) return null;
  if (card.kind === "info") {
    return (
      <section className="home-card home-card--info" aria-labelledby="home-card-title">
        <h2 id="home-card-title" className="t-title home-card__title">
          {card.title}
        </h2>
        <p className="t-body t-soft home-card__meta">{card.body}</p>
      </section>
    );
  }
  return (
    <section className="home-card" aria-labelledby="home-card-title">
      <div className="home-card__text">
        <p className="t-over t-accent">{card.overline}</p>
        <h2 id="home-card-title" className="t-title home-card__title" lang={card.lang}>
          {card.detailHref ? (
            <Link className="home-card__link" href={card.detailHref}>
              {card.title}
            </Link>
          ) : (
            card.title
          )}
        </h2>
        {card.meta.map((m, i) => (
          <p key={i} className="t-body t-soft home-card__meta">
            {m}
          </p>
        ))}
      </div>
      <div className="home-card__actions">
        <Button size="card" href={card.href}>
          {card.action}
        </Button>
      </div>
    </section>
  );
}
