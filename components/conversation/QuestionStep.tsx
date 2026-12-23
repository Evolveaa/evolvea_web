"use client";

import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import { flushSync } from "react-dom";
import { reducedMotion } from "@/components/ds/useModal";
import { showToast } from "@/components/ds/Toasts";
import { Ic, Mark } from "@/components/ios/ui";
import { pickableAnswers, type ExampleIndex } from "@/lib/conversation/session";
import { TIERS, type ContentLang, type ConversationQuestion, type Tier } from "@/lib/conversation/types";
import { quote } from "./text";
import { RichText } from "./RichText";

/** a "Povedzte" text longer than this is set as body text (ap-say--long) */
export const LONG_SAY = 180;
/** a question longer than this is set smaller, so the parent sees it whole, with its aid */
export const LONG_ASK = 120;

/** ask = only the question (read it, then wait) · listen = which answer was closest · the pick then shows what to say */
export type QuestionPhase = "ask" | "listen";

export interface QuestionStepProps {
  phase: QuestionPhase;
  question: ConversationQuestion;
  /** "Otázka 2 z 8" */
  position: string;
  /** language of the exercise text (quotation marks, `lang` attribute) */
  contentLang: ContentLang;
  /** `lang` attribute for content text when it differs from the UI language */
  lang?: string;
  /** the chosen model answer as (tier, index within the tier); null = nothing chosen */
  tier: Tier | null;
  example: ExampleIndex;
  /** tap a row: choose it, switch to it, or (the chosen row again) clear */
  onPick: (tier: Tier, example: ExampleIndex) => void;
  /** the child said something else: no tier is recorded, the question still counts as answered */
  other: boolean;
  /** tap "Niečo iné": choose it, or (already chosen) clear */
  onOther: () => void;
  headingRef: Ref<HTMLHeadingElement>;
  /** the picture of a picture conversation: it sits between the question and the answers, so nothing moves */
  picture?: ReactNode;
}

/** The recording placeholder (owner's wish: "možnosť spustiť nahrávanie a nálepka, že je to v príprave"): a small
 *  quiet pill next to "Čo povedalo dieťa?". Tapping it only shows a short toast: no microphone access, nothing is recorded. */
export function RecordingButton() {
  const tp = useTranslations("evPlayer.record");
  return (
    <div className="ap-recwrap">
      <button type="button" className="ap-recpill" aria-disabled="true" aria-label={tp("aria")} onClick={() => showToast(tp("toast"), { duration: 2500 })}>
        <Ic.mic size={14} />
        <span>{tp("label")}</span>
        <span className="ap-recpill__badge">{tp("soon")}</span>
      </button>
    </div>
  );
}

/**
 * Question step, one thing at a time. First ONLY the question, with whatever the parent needs to read for it: no answers
 * are visible, so the parent looks at the child, not at the phone, and waits. "Dieťa odpovedalo" (the player's button)
 * then shrinks the question and brings the six model answers, two under each tier name. The parent taps the answer closest to what the child said; the row tints for a moment, the other five
 * disappear and what is left is the chosen answer ("Dieťa povedalo" + "Zmeniť"), what it shows and the "Povedzte" card. "Zmeniť"
 * brings the six back; tapping the chosen row again clears the choice. Keyed per question by the player, so every
 * question starts with nothing chosen.
 */
export function QuestionStep({ phase, question, position, contentLang, lang, tier, example, onPick, other, onOther, headingRef, picture }: QuestionStepProps) {
  const t = useTranslations("ev");
  const ti = useTranslations("evV2.ios");
  const tp = useTranslations("evPlayer");
  const answers = useMemo(() => pickableAnswers(question), [question]);
  const chosen = tier ? (answers.find((a) => a.tier === tier && a.example === example) ?? null) : null;
  const isOther = other && !chosen;
  const selected = chosen ?? (isOther ? "other" : null);
  /* the list is open until a pick has been shown for 250 ms; "Zmeniť" opens it again */
  const [open, setOpen] = useState(!selected);
  const [prev, setPrev] = useState(selected);
  if (prev !== selected) {
    setPrev(selected);
    if (!selected) setOpen(true);
  }
  const moveFocus = useRef<"say" | "list" | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const pick = (a: (typeof answers)[number] | "other") => {
    window.clearTimeout(timer.current);
    if (a === "other") onOther();
    else onPick(a.tier, a.example);
    if (!(a === "other" ? isOther : chosen === a))
      timer.current = window.setTimeout(() => {
        /* the focused row is about to unmount: remember that focus was in the list, then move it (WCAG 2.4.3) */
        const el = document.activeElement;
        moveFocus.current = !el || el === document.body || !!el.closest(".ap-ans") ? "say" : null;
        const apply = () => flushSync(() => setOpen(false));
        const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
        // the other rows fade, the chosen one glides into place (View Transitions; a plain swap without them / with reduced motion)
        if (doc.startViewTransition && !reducedMotion()) doc.startViewTransition(apply);
        else setOpen(false);
      }, 250);
  };

  const sayRef = useRef<HTMLElement>(null);
  const key = chosen ? `${chosen.tier}-${chosen.example}` : isOther ? "other" : "";
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (key && !open) sayRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [key, open]);
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const m = moveFocus.current;
    if (!m) return;
    moveFocus.current = null;
    if (m === "say" && !open) sayRef.current?.focus({ preventScroll: true });
    if (m === "list" && open) listRef.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
  }, [open]);

  const collapsed = !!selected && !open;
  /* a question that already has an answer (going back, resuming) never hides it behind the first phase */
  const asking = phase === "ask" && !selected;
  const answerHead = useRef<HTMLHeadingElement>(null);
  const wasAsking = useRef(asking);
  useEffect(() => {
    if (wasAsking.current && !asking && !selected) answerHead.current?.focus({ preventScroll: true });
    wasAsking.current = asking;
  }, [asking, selected]);
  const aid = question.aid;
  const pickedName = { viewTransitionName: "ap-picked" } as CSSProperties;
  return (
    <div>
      <p className="ap-foot ap-sec" style={{ padding: "0 4px" }}>
        {position}
      </p>
      <h1 ref={headingRef} tabIndex={-1} className={asking ? (question.text.length > LONG_ASK ? "ap-q ap-q--ask ap-q--long" : "ap-q ap-q--ask") : "ap-q ap-q--small"} lang={lang}>
        {question.text}
      </h1>
      {asking && (
        <p className="ap-sub ap-sec ap-goal" lang={lang}>
          {tp("goal", { what: question.purpose.charAt(0).toLocaleLowerCase() + question.purpose.slice(1) })}
        </p>
      )}
      {picture && <div style={{ marginTop: 16 }}>{picture}</div>}
      {aid &&
        (asking ? (
          <section className={`ap-aid ap-aid--${aid.kind}`} aria-label={t(aid.kind === "read" ? "player.readAloud" : "player.forParent")}>
            <p className="ap-aid__k">
              {aid.kind === "read" ? <Ic.speaker size={14} /> : <Ic.eye size={14} />}
              {t(aid.kind === "read" ? "player.readAloud" : "player.forParent")}
            </p>
            <RichText text={aid.text} className="ap-aid__t" lang={lang} />
          </section>
        ) : (
          <details className="ap-aid ap-aid--closed">
            <summary>
              {tp(aid.kind === "read" ? "aidAgain" : "aidParentAgain")}
              <Ic.chevR />
            </summary>
            <RichText text={aid.text} className="ap-aid__t" lang={lang} />
          </details>
        ))}

      {asking ? null : collapsed && selected ? (
        <>
          <div className="ap-gh-row">
            <h2 className="ap-gh">{ti("childSaid")}</h2>
            <button
              type="button"
              className="ap-gh-btn"
              onClick={() => {
                moveFocus.current = "list";
                setOpen(true);
              }}
            >
              {ti("change")}
            </button>
          </div>
          <div className="ap-group">
            <div className="ap-answer ap-answer--picked" style={pickedName}>
              {chosen ? <Mark tier={chosen.tier} /> : <span className="ap-mark ap-mark--other" aria-hidden="true" />}
              <span className="ap-answer__q" lang={chosen ? lang : undefined}>
                {chosen ? (
                  <>
                    <span className="ap-vh">{t(`tier.${chosen.tier}.name`)}: </span>
                    {quote(contentLang, chosen.answer.quote)}
                  </>
                ) : (
                  t("player.skipQuestion")
                )}
              </span>
            </div>
          </div>
          {chosen && (
            <p className="ap-gf ap-fade" lang={lang}>
              {chosen.answer.why}
            </p>
          )}
          <section ref={sayRef} tabIndex={-1} className={`ap-say ap-fade${chosen && chosen.answer.next.length > LONG_SAY ? " ap-say--long" : ""}`} style={{ marginTop: 24, outline: "none" }} aria-label={t("player.sayNext")}>
            <p className="ap-say__k" aria-hidden="true">
              <Ic.quote size={14} />
              {t("player.sayNext")}
            </p>
            <p key={key} className={`ap-say__t ap-fade`} lang={chosen ? lang : undefined}>
              {chosen ? quote(contentLang, chosen.answer.next) : t("player.otherFollowUp")}
            </p>
          </section>
        </>
      ) : (
        <>
          <div className="ap-ans-head">
            <h2 className="ap-title2" id="ap-ans-label" ref={answerHead} tabIndex={-1} style={{ outline: "none" }}>
              {ti("answerHeader")}
            </h2>
            <RecordingButton />
          </div>
          <div
            ref={listRef}
            className="ap-ans"
            role="radiogroup"
            aria-labelledby="ap-ans-label"
            onKeyDown={(e) => {
              if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
              const rows = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(".ap-answer"));
              const at = rows.indexOf(document.activeElement as HTMLElement);
              if (at < 0) return;
              e.preventDefault();
              rows[(at + (e.key === "ArrowDown" ? 1 : rows.length - 1)) % rows.length]?.focus();
            }}
          >
            {TIERS.map((k) => (
              <div key={k} className="ap-tier">
                <p className={`ap-tier__h ap-tier__h--${k}`} aria-hidden="true">
                  <Mark tier={k} small />
                  {t(`tier.${k}.name`)}
                </p>
                <div className="ap-group">
                  {answers.map((a, i) => {
                    if (a.tier !== k) return null;
                    const on = chosen === a;
                    return (
                      <button
                        key={i}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        tabIndex={on || (!chosen && i === 0) ? 0 : -1}
                        className={on ? "ap-answer ap-answer--on" : "ap-answer"}
                        aria-keyshortcuts={String(i + 1)}
                        onClick={() => pick(a)}
                        style={on ? pickedName : undefined}
                      >
                        <span className="ap-answer__q" lang={lang}>
                          <span className="ap-vh">{t(`tier.${k}.name`)}: </span>
                          {quote(contentLang, a.answer.quote)}
                        </span>
                        {on && (
                          <span className="ap-answer__tick" aria-hidden="true">
                            <Ic.check size={16} strokeWidth={2.6} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            <div className="ap-group">
            <button
              type="button"
              role="radio"
              aria-checked={isOther}
              tabIndex={isOther ? 0 : -1}
              className={isOther ? "ap-answer ap-answer--other ap-answer--on" : "ap-answer ap-answer--other"}
              aria-keyshortcuts="7"
              onClick={() => pick("other")}
              style={isOther ? pickedName : undefined}
            >
              <span className="ap-answer__q">{t("player.skipQuestion")}</span>
              {isOther && (
                <span className="ap-answer__tick" aria-hidden="true">
                  <Ic.check size={16} strokeWidth={2.6} />
                </span>
              )}
            </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
