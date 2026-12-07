"use client";

import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, type ReactNode, type Ref } from "react";
import { showToast } from "@/components/ds";
import { V2Icon, V2TierGlyph } from "@/components/v2";
import { pickableAnswers, type ExampleIndex } from "@/lib/conversation/session";
import type {
  ContentLang,
  ConversationQuestion,
  Tier,
} from "@/lib/conversation/types";
import { quote } from "./text";

export interface QuestionStepProps {
  question: ConversationQuestion;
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
  /** "Zobraziť príbeh" / "Zobraziť zadanie" (story and parent exercises); picture exercises show the picture pane instead */
  reference?: ReactNode;
  /** the first question: it alone explains the three marks (later questions keep just the marks on the rows) */
  first?: boolean;
}

/**
 * "Nahrávanie · čoskoro": a quiet muted text line at the foot of the question (no button chrome, no imperative), says so with one short line when tapped, and does nothing else: no microphone access,
 * no recording, no data leaves the device.
 */
function RecordingPlaceholder() {
  const tp = useTranslations("evPlayer.record");
  return (
    <div className="cvp-rec">
      <button
        type="button"
        className="cvp-rec__btn"
        aria-disabled="true"
        aria-label={tp("aria")}
        onClick={() => showToast(tp("toast"), { duration: 2500 })}
      >
        <V2Icon name="mic" size="s" />
        <span>{tp("label")}</span>
        <span className="cvp-rec__badge">{tp("soon")}</span>
      </button>
    </div>
  );
}

/**
 * Question step, exactly like the exercise sheet: the question to read aloud, then the six model answers in content
 * order. The parent LISTENS and taps the answer closest to what the child said; that row is marked and the
 * "Povedzte" card shows its line. Tapping another row switches, tapping the chosen row clears it. The player keys
 * this step by question, so every question starts with nothing chosen and no leftover state.
 */
export function QuestionStep({
  question,
  contentLang,
  lang,
  tier,
  example,
  onPick,
  onSkip,
  headingRef,
  reference,
  first: isFirst = false,
}: QuestionStepProps) {
  const t = useTranslations("ev");
  const tp = useTranslations("evPlayer");
  const answers = useMemo(() => pickableAnswers(question), [question]);
  const chosen = tier
    ? (answers.find((a) => a.tier === tier && a.example === example) ?? null)
    : null;

  // a tapped answer brings its "Povedzte" card above the dock (not on first render: going back just shows the screen)
  const sayRef = useRef<HTMLElement>(null);
  const first = useRef(true);
  const key = chosen ? `${chosen.tier}-${chosen.example}` : "";
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!key) return;
    const say = sayRef.current;
    if (!say) return;
    const head =
      say.closest(".cvp-q")?.querySelector<HTMLElement>(".cvp-q__read") ?? null;
    const col = say.closest<HTMLElement>(".cvp-col");
    const pinned =
      !!head &&
      !!col &&
      getComputedStyle(head).position === "sticky" &&
      col.scrollHeight > col.clientHeight;
    if (!pinned || !head || !col) {
      say.scrollIntoView({ block: "nearest", behavior: "smooth" });
      return;
    }
    // desktop: the question is pinned at the top of the scrolling column. Bring the Povedzte card fully into view, but
    // never so far that the picked row slides under the pinned question: both stay visible.
    const row = col.querySelector<HTMLElement>(".cvp-ans__row.is-on");
    const c = col.getBoundingClientRect();
    const pad = 12;
    const dockClear = 96;
    let delta = Math.max(
      0,
      say.getBoundingClientRect().bottom - (c.bottom - dockClear),
    );
    if (row)
      delta = Math.min(
        delta,
        row.getBoundingClientRect().top - (c.top + head.offsetHeight + pad),
      );
    if (delta > 0) col.scrollBy({ top: delta, behavior: "smooth" });
  }, [key]);

  return (
    <div className="cvp-q">
      {reference && <div className="cvp-q__ref">{reference}</div>}

      <h1 ref={headingRef} tabIndex={-1} className="cvp-heading cvp-q__read">
        <span className="cvp-eyebrow">
          <V2Icon name="speaker" size="xs" />
          {t("player.readAloud")}
        </span>
        <span className="v2-read" lang={lang}>
          {question.text}
        </span>
      </h1>

      <div className="cvp-q__answer">
        <p className="v2-label cvp-q__label" id="cvp-ans-label">
          {tp("pick")}
        </p>
        {isFirst && (
          <p className="cvp-legend" aria-hidden="true">
            {(["strong", "partial", "needs"] as const).map((x) => (
              <span key={x}>
                <V2TierGlyph tier={x} size={12} />
                {t(`tier.${x}.short`)}
              </span>
            ))}
          </p>
        )}
        <div
          className="cvp-ans"
          role="radiogroup"
          aria-labelledby="cvp-ans-label"
          onKeyDown={(e) => {
            if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
            const rows = Array.from(
              e.currentTarget.querySelectorAll<HTMLElement>(".cvp-ans__row"),
            );
            const at = rows.indexOf(document.activeElement as HTMLElement);
            if (at < 0) return;
            e.preventDefault();
            rows[
              (at + (e.key === "ArrowDown" ? 1 : rows.length - 1)) % rows.length
            ]?.focus();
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
                className={on ? "cvp-ans__row is-on" : "cvp-ans__row"}
                aria-keyshortcuts={String(i + 1)}
                onClick={() => onPick(a.tier, a.example)}
              >
                <V2TierGlyph tier={a.tier} size={14} />
                <span className="cvp-ans__quote" lang={lang}>
                  {quote(contentLang, a.answer.quote)}
                </span>
                <span className="cvp-ans__mark" aria-hidden="true">
                  {on && <V2Icon name="check" size="xs" />}
                </span>
                <span className="visually-hidden">
                  {t(`tier.${a.tier}.short`)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {chosen && (
        <section
          ref={sayRef}
          className="cvp-say cvp-fade"
          aria-label={t("player.sayNext")}
        >
          <div className="cvp-say__head">
            <p className="cvp-say__kicker" aria-hidden="true">
              <V2Icon name="qbubble" size="xs" />
              {t("player.sayNext")}
            </p>
            <span key={chosen.tier} className="cvp-lvl cvp-fade">
              <V2TierGlyph tier={chosen.tier} size={12} />
              {t(`tier.${chosen.tier}.short`)}
            </span>
          </div>
          <p
            key={`${chosen.tier}-${chosen.example}`}
            className="v2-read v2-read--lg cvp-say__text cvp-fade"
            lang={lang}
          >
            {quote(contentLang, chosen.answer.next)}
          </p>
        </section>
      )}

      <div className="cvp-q__foot">
        <RecordingPlaceholder />
        {!chosen && (
          <button
            type="button"
            className="v2-link cvp-q__skip"
            onClick={onSkip}
          >
            {t("player.skipQuestion")}
          </button>
        )}
      </div>
    </div>
  );
}
