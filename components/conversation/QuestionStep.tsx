"use client";

import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState, type ReactNode, type Ref } from "react";
import { showToast } from "@/components/ds/Toasts";
import { Ic, Mark } from "@/components/ios/ui";
import { pickableAnswers, type ExampleIndex } from "@/lib/conversation/session";
import type { ContentLang, ConversationQuestion, Tier } from "@/lib/conversation/types";
import { quote } from "./text";

export interface QuestionStepProps {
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
  onSkip: () => void;
  headingRef: Ref<HTMLHeadingElement>;
  /** the picture of a picture conversation: it sits between the question and the answers, so nothing moves */
  picture?: ReactNode;
}

/** The recording placeholder: one quiet line above the buttons. It says so with one short toast and does nothing else:
 *  no microphone access, no recording, no data leaves the device. */
export function RecordingLine() {
  const tp = useTranslations("evPlayer.record");
  const ti = useTranslations("evV2.ios");
  return (
    <button type="button" className="ap-rec" aria-disabled="true" aria-label={tp("aria")} onClick={() => showToast(tp("toast"), { duration: 2500 })}>
      <Ic.mic size={13} />
      <span>{ti("recLine")}</span>
    </button>
  );
}

/**
 * Question step: the question to read aloud, then the six model answers in ONE list, each with its tier mark. The
 * parent LISTENS and taps the answer closest to what the child said; the row tints for a moment, the other five
 * disappear and what is left is the chosen answer ("Dieťa povedalo" + "Zmeniť") and the "Povedzte" card. "Zmeniť"
 * brings the six back; tapping the chosen row again clears the choice. Keyed per question by the player, so every
 * question starts with nothing chosen.
 */
export function QuestionStep({ question, position, contentLang, lang, tier, example, onPick, onSkip, headingRef, picture }: QuestionStepProps) {
  const t = useTranslations("ev");
  const ti = useTranslations("evV2.ios");
  const answers = useMemo(() => pickableAnswers(question), [question]);
  const chosen = tier ? (answers.find((a) => a.tier === tier && a.example === example) ?? null) : null;
  /* the list is open until a pick has been shown for 250 ms; "Zmeniť" opens it again */
  const [open, setOpen] = useState(!chosen);
  const [prev, setPrev] = useState(chosen);
  if (prev !== chosen) {
    setPrev(chosen);
    if (!chosen) setOpen(true);
  }
  const moveFocus = useRef<"say" | "list" | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const pick = (a: (typeof answers)[number]) => {
    window.clearTimeout(timer.current);
    onPick(a.tier, a.example);
    if (!(chosen === a))
      timer.current = window.setTimeout(() => {
        /* the focused row is about to unmount: remember that focus was in the list, then move it (WCAG 2.4.3) */
        const el = document.activeElement;
        moveFocus.current = !el || el === document.body || !!el.closest(".ap-ans") ? "say" : null;
        setOpen(false);
      }, 250);
  };

  const sayRef = useRef<HTMLElement>(null);
  const key = chosen ? `${chosen.tier}-${chosen.example}` : "";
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

  const collapsed = !!chosen && !open;
  const long = question.text.length > 70;
  return (
    <div>
      <p className="ap-foot ap-sec" style={{ padding: "0 4px" }}>
        {position}
      </p>
      <h1 ref={headingRef} tabIndex={-1} className={long || collapsed ? "ap-q ap-q--s" : "ap-q"} lang={lang} style={{ outline: "none" }}>
        {question.text}
      </h1>
      {picture && <div style={{ marginTop: 16 }}>{picture}</div>}

      {collapsed && chosen ? (
        <>
          <h2 className="ap-gh" style={{ paddingTop: 22 }}>
            {ti("childSaid")}
          </h2>
          <div className="ap-group">
            <div className="ap-answer ap-answer--picked">
              <Mark tier={chosen.tier} />
              <span className="ap-answer__q" lang={lang}>
                <span className="ap-vh">{t(`tier.${chosen.tier}.name`)}: </span>
                {quote(contentLang, chosen.answer.quote)}
              </span>
              <button type="button" className="ap-answer__change" onClick={() => {
                  moveFocus.current = "list";
                  setOpen(true);
                }}>
                {ti("change")}
              </button>
            </div>
          </div>
          <section ref={sayRef} tabIndex={-1} className="ap-say ap-fade" style={{ marginTop: 24, outline: "none" }} aria-label={t("player.sayNext")}>
            <p className="ap-say__k" aria-hidden="true">
              <Ic.quote size={14} />
              {t("player.sayNext")}
            </p>
            <p key={key} className="ap-say__t ap-fade" lang={lang}>
              {quote(contentLang, chosen.answer.next)}
            </p>
          </section>
        </>
      ) : (
        <>
          <h2 className="ap-gh" id="ap-ans-label" style={{ paddingTop: picture ? 18 : 22 }}>
            {ti("answerHeader")}
          </h2>
          <div
            ref={listRef}
            className="ap-group ap-ans"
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
            {answers.map((a, i) => {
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
                >
                  <Mark tier={a.tier} />
                  <span className="ap-answer__q" lang={lang}>
                    <span className="ap-vh">{t(`tier.${a.tier}.name`)}: </span>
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
          <div className="ap-legend" aria-hidden="true" style={{ padding: "10px 16px 0" }}>
            {(["strong", "partial", "needs"] as const).map((x) => (
              <span key={x}>
                <Mark tier={x} small />
                {t(`tier.${x}.short`)}
              </span>
            ))}
          </div>
          {!chosen && (
            <button type="button" className="ap-link" style={{ marginTop: 4 }} onClick={onSkip}>
              {t("player.skipQuestion")}
            </button>
          )}
        </>
      )}
    </div>
  );
}
