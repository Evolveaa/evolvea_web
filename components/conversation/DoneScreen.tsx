"use client";

import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ds";
import { TierTally, V2Icon, V2Screen, areaClass, type AreaKey } from "@/components/v2";
import type { Tier } from "@/lib/conversation/types";

/**
 * The screen after "Hotovo" has saved the conversation: a large check in a solid circle, "Hotovo", the conversation's
 * title and day, a quiet tally of the answers (one dot per question, no numbers), ONE primary "Späť na cvičenia" and
 * the text link "Pozrieť odpovede" (opens the record in Pokrok). The optional five-minute reflection is offered here,
 * afterwards, as a quiet secondary card; never on the wrap-up itself.
 */
export function DoneScreen({
  title,
  lang,
  area,
  answers,
  at,
  closeHref,
  answersHref,
  reflectionHref,
}: {
  title: string;
  lang?: string;
  area: AreaKey;
  answers: readonly (Tier | null)[];
  at: number;
  closeHref: string;
  answersHref: string;
  reflectionHref?: string | null;
}) {
  const t = useTranslations("evPlayer.done");
  const te = useTranslations("ev");
  const format = useFormatter();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, []);
  const date = format.dateTime(new Date(at), { day: "numeric", month: "long", timeZone: "Europe/Bratislava" });
  const count = (tier: Tier) => answers.filter((a) => a === tier).length;
  const label = te("summary.tiers", { strong: count("strong"), partial: count("partial"), needs: count("needs") });

  return (
    <V2Screen className="cvp-screen">
      <div className={`cvp cvp--done ${areaClass(area)}`}>
        <main id="main" className="cvp-done" tabIndex={-1}>
          <span className="cvp-done__check" aria-hidden="true">
            <V2Icon name="check" size="xl" />
          </span>
          <h1 ref={heading} tabIndex={-1} className="v2-d-l cvp-done__title">
            {t("title")}
          </h1>
          <p className="cvp-done__what">
            <span lang={lang}>{title}</span>
            <span aria-hidden="true"> · </span>
            <span className="visually-hidden">, </span>
            {date}
          </p>
          <TierTally answers={answers} label={label} />
          <p className="v2-cap" role="status">
            {te("summary.saved")}
          </p>
          <div className="cvp-done__actions">
            <Button href={closeHref}>{t("back")}</Button>
            <Link href={answersHref} className="v2-link">
              {t("answers")}
            </Link>
          </div>
          {reflectionHref && (
            <Link href={reflectionHref} className="cvp-done__reflect">
              <span>
                <b>{t("reflectTitle")}</b>
                <span className="v2-cap">{t("reflectBody")}</span>
              </span>
              <V2Icon name="chevR" size="s" />
            </Link>
          )}
        </main>
      </div>
    </V2Screen>
  );
}
