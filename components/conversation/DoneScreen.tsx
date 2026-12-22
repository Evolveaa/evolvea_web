"use client";

import "@/styles/ios.css";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { Ic } from "@/components/ios/ui";
import { haptic } from "@/lib/native/bridge";
import { quote } from "./text";

/**
 * The screen after the conversation was saved: a 96 pt green disc with a check, "Hotovo" as a large title, the
 * conversation's title, one short question about thinking to ask the child (metacognition in every evening), ONE primary "Späť na cvičenia" and the plain link "Pozrieť odpovede" (the record in Pokrok).
 * No counts, no score, no streak. The optional five-minute reflection is a quiet link, offered only here.
 */
export function DoneScreen({
  title,
  lang,
  n,
  closeHref,
  answersHref,
  reflectionHref,
}: {
  title: string;
  lang?: string;
  /** exercise number: picks one of the closing questions */
  n: number;
  closeHref: string;
  answersHref: string;
  reflectionHref?: string | null;
}) {
  const t = useTranslations("evPlayer.done");
  const te = useTranslations("ev");
  const locale = useLocale();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
    haptic();
  }, []);

  return (
    <div className="ap">
      <main id="main" className="ap-done" tabIndex={-1} style={{ outline: "none" }}>
        <span className="ap-done__disc" aria-hidden="true">
          <Ic.check size={50} strokeWidth={2.6} />
        </span>
        <h1 ref={heading} tabIndex={-1} className="ap-large" style={{ outline: "none" }}>
          {t("title")}
        </h1>
        <p className="ap-body ap-sec" style={{ marginTop: 4 }} lang={lang}>
          {title}
        </p>
        <p className="ap-saved" role="status">
          <Ic.check size={15} strokeWidth={2.6} />
          {te("summary.saved")}
        </p>
        <section className="ap-say ap-done__ask" aria-label={t("askLabel")}>
          <p className="ap-say__k">
            <Ic.quote size={14} />
            {t("askLabel")}
          </p>
          <p className="ap-say__t ap-say__t--m">{quote(locale === "en" ? "en" : "sk", t(`ask.a${((n - 1) % 5) + 1}`))}</p>
        </section>
      </main>
      <div className="ap-toolbar ap-toolbar--clear">
        <div className="ap-toolbar__in">
          <Link href={closeHref} className="ap-btn ap-btn--wide">
            {t("back")}
          </Link>
          {reflectionHref && (
            <Link href={reflectionHref} className="ap-btn ap-btn--plain ap-btn--wide" style={{ marginTop: 4 }}>
              {t("reflectTitle")}
            </Link>
          )}
          <Link href={answersHref} className="ap-btn ap-btn--plain ap-btn--wide" style={{ marginTop: reflectionHref ? 0 : 4 }}>
            {t("answers")}
          </Link>
        </div>
      </div>
    </div>
  );
}
