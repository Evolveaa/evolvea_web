"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { useTranslations } from "next-intl";
import type { TryTiers } from "@/lib/home/data";
import type { Tier } from "@/lib/conversation/types";
import { md, q } from "./rich";

const TIERS: Tier[] = ["strong", "partial", "needs"];

/**
 * "Skúste si to": one real question (cv-15, "Čo sem nepatrí?") with its three
 * example answers. The visitor taps how the child answered and sees the line the
 * parent would say next — all text from the conversation content.
 */
export default function TryCard({
  card,
  age,
  lang,
  areaName,
}: {
  card: TryTiers;
  age: number | null;
  lang: string;
  areaName: string;
}) {
  const t = useTranslations("evHome");
  const [tier, setTier] = useState<Tier>("partial");
  const [tapped, setTapped] = useState(false);
  const [anim, setAnim] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const cur = card.tiers[tier];
  const label = { strong: t("common.strong"), partial: t("common.partial"), needs: t("common.needs") };
  const small = { strong: t("try.smallStrong"), partial: t("try.smallPartial"), needs: t("try.smallNeeds") };
  const why = { strong: t("try.whyStrong"), partial: t("try.whyPartial"), needs: t("try.whyNeeds") };

  function pick(k: Tier) {
    setTier(k);
    setTapped(true);
    setAnim((n) => n + 1);
  }
  function onKey(e: KeyboardEvent, i: number) {
    const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const n = (i + dir + TIERS.length) % TIERS.length;
    refs.current[n]?.focus();
    pick(TIERS[n]);
  }

  return (
    <div>
      <div className="hm-demo" id="demo" aria-label={t("try.aria", { title: card.title })}>
        <div className="hm-demo-top">
          <span className="hm-prof" title={t("hero.profileTitle")}>
            <span className="hm-av">
              <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="10" r="4.2" fill="#fbfaf6" />
                <path d="M4.8 21.5c.6-4 3.5-6 7.2-6s6.6 2 7.2 6Z" fill="#fbfaf6" />
              </svg>
            </span>
            <b>{t("common.profile")}</b>
            {age ? <span className="hm-age">· {t("common.ageShort", { age })}</span> : null}
          </span>
          <span className="hm-demo-ex" lang={lang}>
            {card.title}
          </span>
          <span className="hm-demo-n">{t("try.progress", { n: card.progress.n, total: card.progress.total })}</span>
        </div>
        <div className="hm-demo-body">
          <div className="hm-qrow" style={card.picture ? undefined : { gridTemplateColumns: "1fr" }}>
            {card.picture ? (
              <div className="hm-pic">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={card.picture.src} alt={card.picture.alt} width={800} height={600} />
              </div>
            ) : null}
            <div>
              <p className="hm-lk" style={{ margin: 0 }}>
                {t("common.askLabel")}
              </p>
              <p className="hm-q hm-serif" lang={lang}>
                {card.question}
              </p>
            </div>
          </div>
          <p className="hm-dlbl">
            {t("try.rate")}
            {tapped ? null : <span className="hm-tapme">{t("try.tap")}</span>}
          </p>
          <div className="hm-tiers" role="radiogroup" aria-label={t("try.rateAria")}>
            {TIERS.map((k, i) => (
              <button
                key={k}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                type="button"
                className={`hm-tier hm-${k}`}
                role="radio"
                aria-checked={tier === k}
                tabIndex={tier === k ? 0 : -1}
                onClick={() => pick(k)}
                onKeyDown={(e) => onKey(e, i)}
              >
                <span className={`hm-glyph hm-${k}`} />
                {label[k]}
                <small>{small[k]}</small>
              </button>
            ))}
          </div>
          <p className="hm-dlbl">{t("try.said")}</p>
          <p className="hm-ans hm-serif" lang={lang} aria-live="polite">
            {q(lang, cur.a)}
          </p>
          <div className="hm-say-box" data-t={tier}>
            <p className="hm-lk">{t("common.sayLabel")}</p>
            <p key={anim} className={`hm-say hm-serif${anim ? " hm-in" : ""}`} lang={lang} aria-live="polite">
              {q(lang, cur.say)}
            </p>
            <p className="hm-why">{why[tier]}</p>
          </div>
        </div>
      </div>
      <p className="hm-demo-cap">
        {md(t("try.caption", { title: card.title, area: areaName, lo: card.ageMin, hi: card.ageMax }))}
      </p>
    </div>
  );
}
