"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button, ConfirmDialog } from "@/components/ds";
import { AreaSpot, AreaTag, Card, Cover, PositionLine, PrintFrame, V2Icon } from "@/components/v2";
import { useDraftSource } from "@/components/parent/progressDraft";
import type { DraftHint } from "@/lib/conversation/draftHint";
import { areaFamily, isDomainKey, type AreaOrDomain } from "@/lib/v2/areas";

/** What the hero art needs: the conversation number (cover mark), its area or legacy domain, its own pictures. */
export interface HeroArtData {
  n: number;
  area: AreaOrDomain;
  /** public paths of the conversation's own pictures (the first three are used); empty = generated cover */
  pictures: string[];
}

/** What the server picked for the hero (priority 2-4; the local draft, priority 1, is the client's). */
export type CardData =
  | {
      kind: "start";
      art: HeroArtData;
      /** small caption next to the area tag ("Od logopéda", "Na dnes odporúčame") */
      caption: string;
      title: string;
      /** one line under the title: "Príbeh · 10–15 min" */
      meta: string;
      action: string;
      href: string;
      /** tapping the title opens the detail; omitted for legacy plan items */
      detailHref?: string;
      /** lang of the title when it differs from the UI (de → sk content) */
      lang?: string;
    }
  | { kind: "info"; title: string; body: string };

export interface DraftTitle {
  title: string;
  questions: number;
  art: HeroArtData;
  /** "10–15" (minutes of the conversation) */
  minutes: string;
  lang?: string;
}

/** The picture side of the hero (SPEC §4 "Hero Pokračovať"): print stack, else the generated cover, else the area spot. */
function HeroArt({ art }: { art: HeroArtData }) {
  if (isDomainKey(art.area)) {
    // a therapist's plan item (no pictures, no cover mark): the same anatomy as a generated cover, i.e. a dot
    // field fading from the corner and the area's monoline spot
    return (
      <div className="v2h-hero__legacy">
        <span className="v2-cover__dots" />
        <AreaSpot area={areaFamily(art.area)} className="v2h-hero__spot" />
      </div>
    );
  }
  if (art.pictures.length > 0) return <PrintFrame pictures={art.pictures.slice(0, 3)} area={art.area} />;
  return <Cover n={art.n} area={art.area} mode="gen" />;
}

/**
 * Hero of Cvičenia (SPEC §4): an unfinished local draft first, else the server's choice (next plan item with a
 * therapist, else a recommended conversation). The server and the first client render use `hint` (the draft's
 * cookie mirror, draftHint.ts), so the right card is there from the first paint with no hydration mismatch; after
 * mount the live localStorage draft takes over.
 */
export function RecommendedCard({
  card,
  childId,
  drafts,
  hint,
  pinned,
  alone,
}: {
  card: CardData | null;
  childId: string;
  drafts: Record<string, DraftTitle>;
  hint: DraftHint | null;
  /** dev preview only: keep the hint after hydration */
  pinned?: boolean;
  /** no therapist card beside it */
  alone?: boolean;
}) {
  const t = useTranslations("ev");
  const tv = useTranslations("evV2.home");
  const router = useRouter();
  const [restartOpen, setRestartOpen] = useState(false);
  const source = useDraftSource(childId, hint, pinned);
  const resume = source && drafts[source.slug] ? { slug: source.slug, step: source.step, ...drafts[source.slug] } : null;
  const cls = ["v2h-hero", alone && "v2h-hero--alone"].filter(Boolean).join(" ");

  if (resume) {
    const n = Math.min(Math.max(resume.step - 1, 1), resume.questions);
    const area = resume.art.area;
    return (
      <Card as="article" tone="hero" area={area} className={cls} aria-labelledby="home-card-title">
        <div className="v2h-hero__art">
          <HeroArt art={resume.art} />
        </div>
        <div className="v2h-hero__body">
          <div className="v2-row">
            <AreaTag area={area} />
            <span className="v2-cap">{tv("tagResume")}</span>
          </div>
          <h2 id="home-card-title" className="v2-d-l v2h-hero__title" lang={resume.lang}>
            <Link className="v2h-hero__link" href={`/app/conversation/${resume.slug}`}>
              {resume.title}
            </Link>
          </h2>
          <div className="v2h-hero__pos">
            <PositionLine total={resume.questions} current={n} area={area} />
            <span className="v2-cap">{tv("position", { n, total: resume.questions, time: resume.minutes })}</span>
          </div>
          <div className="v2h-hero__actions">
            <Button size="card" href={`/app/play/${resume.slug}`} block={false} className="v2h-hero__cta">
              {t("home.continue.action")}
              <V2Icon name="arrowR" size="s" />
            </Button>
            <Button variant="text" onClick={() => setRestartOpen(true)} className="v2h-hero__restart">
              {t("home.continue.restart")}
            </Button>
          </div>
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
      </Card>
    );
  }

  if (!card) return null;
  if (card.kind === "info") {
    return (
      <Card as="section" tone="hero" pad className={`${cls} v2h-hero--info`} aria-labelledby="home-card-title">
        <h2 id="home-card-title" className="v2-d-s">
          {card.title}
        </h2>
        <p className="v2-body">{card.body}</p>
      </Card>
    );
  }
  return (
    <Card as="article" tone="hero" area={card.art.area} className={cls} aria-labelledby="home-card-title">
      <div className="v2h-hero__art">
        <HeroArt art={card.art} />
      </div>
      <div className="v2h-hero__body">
        <div className="v2-row">
          <AreaTag area={card.art.area} />
          <span className="v2-cap">{card.caption}</span>
        </div>
        <h2 id="home-card-title" className="v2-d-l v2h-hero__title" lang={card.lang}>
          {card.detailHref ? (
            <Link className="v2h-hero__link" href={card.detailHref}>
              {card.title}
            </Link>
          ) : (
            card.title
          )}
        </h2>
        <p className="v2-cap">{card.meta}</p>
        <div className="v2h-hero__actions">
          <Button size="card" href={card.href} block={false} className="v2h-hero__cta">
            {card.action}
            <V2Icon name="arrowR" size="s" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
