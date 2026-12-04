"use client";

import { useTranslations } from "next-intl";
import { useId, useRef, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type Ref } from "react";
import { Button, Icon, Tag, TierGlyph } from "@/components/ds";
import { examplesOf, type ExampleIndex } from "@/lib/conversation/session";
import { TIERS, type ContentLang, type ConversationQuestion, type Tier } from "@/lib/conversation/types";
import { quote } from "./text";

/** Arrow-key handling for a radiogroup of buttons: ←/↑ previous, →/↓ next, Home/End (wraps). */
function roving(e: ReactKeyboardEvent<HTMLElement>, count: number, current: number, select: (i: number) => void) {
  let next = -1;
  if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (current + 1) % count;
  else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (current - 1 + count) % count;
  else if (e.key === "Home") next = 0;
  else if (e.key === "End") next = count - 1;
  if (next < 0) return;
  e.preventDefault();
  e.stopPropagation();
  select(next);
  const items = e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]');
  items[next]?.focus();
}

export interface QuestionStepProps {
  question: ConversationQuestion;
  /** language of the exercise text (quotation marks, `lang` attribute) */
  contentLang: ContentLang;
  /** `lang` attribute for content text when it differs from the UI language */
  lang?: string;
  /** chosen tier (null = not chosen yet → "before" state) */
  tier: Tier | null;
  /** example shown within the tier (0 / 1) */
  example: ExampleIndex;
  onChoose: (tier: Tier) => void;
  onExample: (i: ExampleIndex) => void;
  onShowAll: () => void;
  onSkip: () => void;
  headingRef: Ref<HTMLHeadingElement>;
  /** the stimulus during questions: picture strip / inline picture (picture exercises), under the question */
  pictures?: ReactNode;
  /** "Zobraziť príbeh" / "Zobraziť zadanie" button (story and parent exercises) */
  reference?: ReactNode;
}

/** long questions get a smaller face before the choice so the tier choices start in the first viewport */
const askClass = (text: string) =>
  text.length > 180
    ? "t-ask-compact cvp-q__ask"
    : text.length > 120
      ? "t-ask cvp-q__ask cvp-q__ask--long"
      : "t-ask cvp-q__ask";

/** DESIGN.md §8.4 question step — before choice (mockup #f) and after choice (#g). */
export function QuestionStep(props: QuestionStepProps) {
  return props.tier == null ? <Before {...props} /> : <After {...props} tier={props.tier} />;
}

function Before({ question, lang, onChoose, onShowAll, onSkip, headingRef, pictures, reference }: QuestionStepProps) {
  const t = useTranslations("ev");
  const labelId = useId();
  const groupRef = useRef<HTMLDivElement>(null);
  const onKey = (e: ReactKeyboardEvent<HTMLElement>) => {
    // in the "before" state arrows only move focus; Enter / Space / click chooses
    const items = groupRef.current?.querySelectorAll<HTMLElement>('[role="radio"]');
    if (!items) return;
    const cur = Array.from(items).indexOf(document.activeElement as HTMLElement);
    roving(e, TIERS.length, cur < 0 ? 0 : cur, () => {});
  };
  return (
    <div className="cvp-q">
      <div className="cvp-q__top">
        <div className={reference ? "cvp-q__head cvp-q__head--ref" : "cvp-q__head"}>
          <h1 ref={headingRef} tabIndex={-1} className="cvp-heading">
            <span className="t-over t-accent cvp-over">{t("player.ask")}</span>
            <span className={askClass(question.text)} lang={lang}>
              {question.text}
            </span>
          </h1>
          {reference && <div className="cvp-q__ref">{reference}</div>}
        </div>
        {pictures}
        <p className="cvp-q__meta">
          <Tag>{t(`qtype.${question.type}.name`)}</Tag>
          <span className="t-foot t-soft" lang={lang}>
            {question.purpose}
          </span>
        </p>
      </div>

      <div className="cvp-q__bottom">
        <h2 id={labelId} className="t-headline">
          {t("player.howAnswered")}
        </h2>
        <p className="t-foot t-soft cvp-q__hint">{t("player.chooseHint")}</p>
        <div ref={groupRef} className="cvp-choices" role="radiogroup" aria-labelledby={labelId} onKeyDown={onKey}>
          {TIERS.map((k, i) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked="false"
              tabIndex={i === 0 ? 0 : -1}
              className={`cvp-choice cvp-choice--${k}`}
              onClick={() => onChoose(k)}
              aria-keyshortcuts={String(i + 1)}
            >
              <TierGlyph tier={k} />
              <span className="cvp-choice__text">
                <span className="cvp-choice__label">{t(`tier.${k}.name`)}</span>
                <span className="cvp-choice__hint">{t(`tier.${k}.hint`)}</span>
              </span>
            </button>
          ))}
        </div>
        <div className="cvp-q__links">
          <Button variant="text" className="cvp-q__all" onClick={onShowAll} aria-haspopup="dialog">
            {t("player.showAll")}
          </Button>
          <Button variant="text" className="cvp-q__skip" onClick={onSkip}>
            {t("player.skipQuestion")}
          </Button>
        </div>
      </div>
    </div>
  );
}

function After({
  question,
  contentLang,
  lang,
  tier,
  example,
  onChoose,
  onExample,
  onShowAll,
  headingRef,
  pictures,
  reference,
}: QuestionStepProps & { tier: Tier }) {
  const t = useTranslations("ev");
  const switchId = useId();
  const exId = useId();
  const examples = examplesOf(question, tier);
  const ex = examples[Math.min(example, examples.length - 1)];
  const tierIdx = TIERS.indexOf(tier);

  return (
    <div className="cvp-q cvp-q--after">
      <div className="cvp-q__head">
        <h1 ref={headingRef} tabIndex={-1} className="cvp-heading">
          <span className="visually-hidden">{t("player.ask")}: </span>
          <span className="t-ask-compact" lang={lang}>
            {question.text}
          </span>
        </h1>
        {reference && <div className="cvp-q__ref">{reference}</div>}
      </div>
      {pictures}

      <span id={switchId} className="visually-hidden">
        {t("player.howAnswered")}
      </span>
      <div
        className="cvp-switch"
        role="radiogroup"
        aria-labelledby={switchId}
        onKeyDown={(e) => roving(e, TIERS.length, tierIdx, (i) => onChoose(TIERS[i]))}
      >
        {TIERS.map((k, i) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={k === tier}
            aria-label={t(`tier.${k}.name`)}
            tabIndex={k === tier ? 0 : -1}
            className={["cvp-switch__seg", `cvp-switch__seg--${k}`, k === tier && "is-on"].filter(Boolean).join(" ")}
            onClick={() => onChoose(k)}
            aria-keyshortcuts={String(i + 1)}
          >
            <TierGlyph tier={k} size={12} />
            <span>{t(`tier.${k}.short`)}</span>
          </button>
        ))}
      </div>

      {tier === "needs" && <p className="t-foot t-soft cvp-helper">{t("tier.needs.helper")}</p>}

      {ex && (
        <section className="cvp-callout" aria-label={t("player.sayNext")}>
          <p className="t-over t-accent cvp-callout__over" aria-hidden="true">
            <Icon name="speech" size={18} />
            {t("player.sayNext")}
          </p>
          <p className="t-say" lang={lang}>
            {quote(contentLang, ex.next)}
          </p>
        </section>
      )}

      <div className="cvp-examples">
        <div className="cvp-examples__head">
          <h2 id={exId} className="t-over t-soft">
            {t("player.whichExample")}
          </h2>
          <Button
            variant="text"
            className="cvp-examples__all"
            onClick={onShowAll}
            aria-label={t("player.showAll")}
            aria-haspopup="dialog"
          >
            {t("player.showAllShort")}
          </Button>
        </div>
        <div
          className="group cvp-examples__group"
          role="radiogroup"
          aria-labelledby={exId}
          onKeyDown={(e) => roving(e, examples.length, example, (i) => onExample(i === 1 ? 1 : 0))}
        >
          {examples.map((a, i) => (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={i === example}
              tabIndex={i === example ? 0 : -1}
              className={["cvp-example", i === example && "is-on"].filter(Boolean).join(" ")}
              onClick={() => onExample(i === 1 ? 1 : 0)}
            >
              <span className="cvp-radio" aria-hidden="true" />
              <span className="cvp-example__text">
                <span className="t-quote cvp-example__quote" lang={lang}>
                  {quote(contentLang, a.quote)}
                </span>
                <span className="cvp-example__why">
                  <b>{t("player.why")}:</b> <span lang={lang}>{a.why}</span>
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** "Príklady odpovedí" sheet body (DESIGN §6.21): three tier sections, two answers each. */
export function AllAnswers({
  question,
  contentLang,
  lang,
  canUse,
  selected,
  onUse,
}: {
  question: ConversationQuestion;
  contentLang: ContentLang;
  lang?: string;
  /** after a choice: tapping a row selects that tier + example */
  canUse: boolean;
  /** the currently chosen tier + example (marked with a check) */
  selected: { tier: Tier; example: ExampleIndex } | null;
  onUse: (tier: Tier, example: ExampleIndex) => void;
}) {
  const t = useTranslations("ev");
  const tp = useTranslations("evPlayer");
  const sectionId = useId();
  return (
    <div className="cvp-all">
      {TIERS.map((k) => (
        <section key={k} className="cvp-all__section" aria-labelledby={`${sectionId}-${k}`}>
          <h3 id={`${sectionId}-${k}`} className={`t-section cvp-all__title cvp-all__title--${k}`}>
            <TierGlyph tier={k} size={12} />
            {t(`tier.${k}.name`)}
          </h3>
          <ul className="group group--dividers cvp-all__group">
            {examplesOf(question, k).map((a, i) => {
              const idx: ExampleIndex = i === 1 ? 1 : 0;
              const isOn = selected?.tier === k && selected.example === idx;
              const body = (
                <>
                  <span className="t-quote cvp-all__quote" lang={lang}>
                    {quote(contentLang, a.quote)}
                  </span>
                  <span className="cvp-all__line">
                    <b className="cvp-all__why">{t("player.why")}:</b> <span lang={lang}>{a.why}</span>
                  </span>
                  <span className="cvp-all__line">
                    <b className="cvp-all__say">{t("player.sayNext")}:</b> <span lang={lang}>{a.next}</span>
                  </span>
                </>
              );
              return (
                <li key={i}>
                  {canUse ? (
                    <button
                      type="button"
                      className="cvp-all__row cvp-all__row--use"
                      aria-current={isOn ? "true" : undefined}
                      onClick={() => onUse(k, idx)}
                    >
                      <span className="cvp-all__text">{body}</span>
                      <span className="cvp-all__use" aria-hidden="true">
                        {isOn ? (
                          <>
                            <Icon name="check" size={18} />
                            {tp("answerChosen")}
                          </>
                        ) : (
                          t("player.useAnswer")
                        )}
                      </span>
                      <span className="visually-hidden">{isOn ? tp("answerChosen") : t("player.useAnswerLabel")}</span>
                    </button>
                  ) : (
                    <div className="cvp-all__row">
                      <span className="cvp-all__text">{body}</span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
