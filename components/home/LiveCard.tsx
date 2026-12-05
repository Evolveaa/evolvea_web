"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { LiveExchange } from "@/lib/home/data";
import type { Tier } from "@/lib/conversation/types";
import { q, quoteMarks } from "./rich";

const TIERS: Tier[] = ["strong", "partial", "needs"];

interface S {
  idx: number;
  n: number;
  tier: boolean;
  say: boolean;
}

/**
 * The live card in the hero: real questions from the app, a child's answer being
 * typed, the level lighting up and the line the parent says next, then the next
 * exchange. It pauses on hover/focus (WCAG 2.2.2), only runs while on screen, and
 * with reduced motion shows the first exchange complete and never cycles.
 */
export default function LiveCard({
  exchanges,
  age,
  lang,
}: {
  exchanges: LiveExchange[];
  age: number | null;
  lang: string;
}) {
  const t = useTranslations("evHome");
  const [s, setS] = useState<S>({ idx: 0, n: 0, tier: false, say: false });
  const [full, setFull] = useState(false);
  const cardRef = useRef<HTMLElement>(null);
  const paused = useRef(false);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const reduced = new URLSearchParams(location.search).has("static") || matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      const id = window.setTimeout(() => setFull(true), 0);
      return () => clearTimeout(id);
    }
    let timers: number[] = [];
    let running = false;
    let playing = false;
    let idx = 0;
    const later = (f: () => void, ms: number) => timers.push(window.setTimeout(f, ms));
    const clear = () => {
      timers.forEach(clearTimeout);
      timers = [];
    };
    function play() {
      if (playing) return;
      playing = true;
      clear();
      const E = exchanges[idx];
      setS({ idx, n: 0, tier: false, say: false });
      let n = 0;
      const type = () => {
        if (paused.current) return later(type, 200);
        n++;
        setS((p) => ({ ...p, n }));
        if (n < E.a.length) return later(type, E.a[n - 1] === " " ? 46 : 30);
        later(() => {
          setS((p) => ({ ...p, tier: true }));
          later(() => {
            setS((p) => ({ ...p, say: true }));
            later(() => {
              playing = false;
              if (!running) return;
              const go = () => {
                if (paused.current) return later(go, 300);
                idx = (idx + 1) % exchanges.length;
                play();
              };
              go();
            }, 4200);
          }, 650);
        }, 500);
      };
      later(type, 1100);
    }
    const io = new IntersectionObserver(
      (es) => {
        running = es.some((e) => e.isIntersecting);
        if (running && !playing) play();
      },
      { threshold: 0.25 },
    );
    io.observe(card);
    return () => {
      io.disconnect();
      clear();
    };
  }, [exchanges]);

  const E = exchanges[full ? 0 : s.idx];
  const typed = full ? E.a : E.a.slice(0, s.n);
  const tierOn = full || s.tier;
  const sayOn = full || s.say;
  const done = full || s.n >= E.a.length;
  const label = { strong: t("common.strong"), partial: t("common.partial"), needs: t("common.needs") };

  return (
    <aside
      className="hm-live"
      id="live"
      ref={cardRef}
      aria-label={t("hero.liveLabel")}
      aria-roledescription={t("hero.liveRole")}
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
      onFocus={() => (paused.current = true)}
      onBlur={() => (paused.current = false)}
    >
      <div className="hm-live-head">
        <span className="hm-live-dot" aria-hidden="true" />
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
        <span className="hm-live-ex" lang={lang}>
          {E.title}
        </span>
        <span className="hm-live-min">{E.time}</span>
      </div>
      <p className="hm-lk">{t("common.askLabel")}</p>
      <p className="hm-live-q hm-serif" lang={lang}>
        {q(lang, E.q)}
      </p>
      <p className="hm-lk">{t("hero.childAnswers")}</p>
      <p className="hm-live-a hm-serif" lang={lang} aria-live="off">
        <span>{typed ? `${quoteMarks(lang)[0]}${typed}${typed.length >= E.a.length ? quoteMarks(lang)[1] : ""}` : ""}</span>
        <span className="hm-caret" aria-hidden="true" style={{ display: done ? "none" : undefined }} />
      </p>
      <div className="hm-mt" aria-hidden="true">
        {TIERS.map((k) => (
          <span key={k} className={`hm-${k}${tierOn && E.tier === k ? " hm-on" : ""}`}>
            <i className={`hm-glyph hm-${k}`} />
            {label[k]}
          </span>
        ))}
      </div>
      <div className={`hm-live-say${sayOn ? " hm-on" : ""}`} data-t={tierOn ? E.tier : ""}>
        <p className="hm-lk">{t("common.sayLabel")}</p>
        <p className="hm-s hm-serif" lang={lang}>
          {q(lang, E.say)}
        </p>
      </div>
      <div className="hm-live-foot">
        <span>{t("hero.liveNote")}</span>
        <span className="hm-dots" aria-hidden="true">
          {exchanges.map((_, i) => (
            <i key={i} className={i === (full ? 0 : s.idx) ? "hm-on" : undefined} />
          ))}
        </span>
      </div>
    </aside>
  );
}
