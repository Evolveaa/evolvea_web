"use client";

import { useTranslations } from "next-intl";
import { useId, type ReactNode, type Ref } from "react";
import { Segmented, V2Icon, V2TierGlyph, type SegmentedOption } from "@/components/v2";
import { examplesOf, type ExampleIndex } from "@/lib/conversation/session";
import { TIERS, type ContentLang, type ConversationQuestion, type Tier } from "@/lib/conversation/types";
import { quote } from "./text";

export interface QuestionStepProps {
  question: ConversationQuestion;
  /** 0-based position of the question: the tier caption is said once, on the first one */
  index?: number;
  /** language of the exercise text (quotation marks, `lang` attribute) */
  contentLang: ContentLang;
  /** `lang` attribute for content text when it differs from the UI language */
  lang?: string;
  /** chosen tier (null = not chosen yet: a quiet hint under the tiers, no "Povedzte" card) */
  tier: Tier | null;
  /** example shown within the tier (0 / 1) */
  example: ExampleIndex;
  onChoose: (tier: Tier) => void;
  /** pick a tier AND one of its examples (the inline examples list) */
  onUseAnswer: (tier: Tier, example: ExampleIndex) => void;
  examplesOpen: boolean;
  onExamplesOpen: (open: boolean) => void;
  onSkip: () => void;
  headingRef: Ref<HTMLHeadingElement>;
  /** "Zobraziť príbeh" / "Zobraziť zadanie" (story and parent exercises); picture exercises show the picture pane instead */
  reference?: ReactNode;
}

/**
 * Question step (SPEC §4 Player): read block, the neutral tier control, the "Povedzte" card, the collapsed examples.
 * Before a choice there is no card, only a one-line hint under the tiers (and the dock button is off); the choice
 * fades the card in where the hint was, so nothing above the parent's tap moves. Switching tiers only cross-fades
 * the card's text and level tag (180 ms). The tier caption is said once, on the first question.
 */
export function QuestionStep({
  question,
  index = 0,
  contentLang,
  lang,
  tier,
  example,
  onChoose,
  onUseAnswer,
  examplesOpen,
  onExamplesOpen,
  onSkip,
  headingRef,
  reference,
}: QuestionStepProps) {
  const t = useTranslations("ev");
  const tp = useTranslations("evPlayer");
  const tv = useTranslations("evV2");
  const examples = tier ? examplesOf(question, tier) : null;
  const ex = examples ? examples[Math.min(example, examples.length - 1)] : null;
  const options: SegmentedOption<Tier>[] = TIERS.map((k) => ({ value: k, glyph: k, label: t(`tier.${k}.short`) }));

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
        <p className="v2-label cvp-q__label">
          {t("tier.label")}
        </p>
        <Segmented
          className="cvp-seg"
          variant="tier"
          label={t("tier.label")}
          options={options}
          value={tier}
          onChange={onChoose}
        />
        {index === 0 && <p className="v2-cap cvp-q__caption">{tv("tiers.caption")}</p>}
        {!tier && <p className="v2-cap cvp-q__hint">{tp("sayPlaceholder")}</p>}
      </div>

      {tier && (
        <section className="cvp-say cvp-fade" aria-label={t("player.sayNext")}>
          <div className="cvp-say__head">
            <p className="cvp-say__kicker" aria-hidden="true">
              <V2Icon name="qbubble" size="xs" />
              {t("player.sayNext")}
            </p>
            <span key={tier} className="cvp-lvl cvp-fade">
              <V2TierGlyph tier={tier} size={12} />
              {tp(`lvl.${tier}`)}
            </span>
          </div>
          {ex && (
            <p key={`${tier}-${example}`} className="v2-read v2-read--lg cvp-say__text cvp-fade" lang={lang}>
              {quote(contentLang, ex.next)}
            </p>
          )}
        </section>
      )}

      <Examples
        question={question}
        contentLang={contentLang}
        lang={lang}
        tier={tier}
        example={example}
        open={examplesOpen}
        onOpen={onExamplesOpen}
        onUse={onUseAnswer}
      />

      <button type="button" className="v2-link cvp-q__skip" onClick={onSkip}>
        {t("player.skipQuestion")}
      </button>
    </div>
  );
}

/** One collapsed row "Príklady odpovedí a prečo" (info icon + chevron); open = the inline list. 260 ms height reveal. */
function Examples({
  question,
  contentLang,
  lang,
  tier,
  example,
  open,
  onOpen,
  onUse,
}: {
  question: ConversationQuestion;
  contentLang: ContentLang;
  lang?: string;
  tier: Tier | null;
  example: ExampleIndex;
  open: boolean;
  onOpen: (open: boolean) => void;
  onUse: (tier: Tier, example: ExampleIndex) => void;
}) {
  const tp = useTranslations("evPlayer");
  const id = useId();
  return (
    <div className={open ? "cvp-ex is-open" : "cvp-ex"}>
      <button
        type="button"
        className="cvp-ex__head"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => onOpen(!open)}
      >
        <V2Icon name="info" size="s" />
        <span>{tp("examplesRow")}</span>
        <V2Icon name="chevD" size="s" className="cvp-ex__chev" />
      </button>
      <div id={`${id}-panel`} className="cvp-ex__panel" role="region" aria-label={tp("examplesRow")} inert={!open}>
        <div className="cvp-ex__clip">
          <AllAnswers
            question={question}
            contentLang={contentLang}
            lang={lang}
            canUse={tier != null}
            selected={tier != null ? { tier, example } : null}
            onUse={onUse}
          />
        </div>
      </div>
    </div>
  );
}

/**
 * The example answers, three tier groups of two. Each row: tier glyph, the quote and the "prečo" line. After a choice a
 * row can be picked ("Vybrať"): it sets the tier and which example fills the "Povedzte" card. No counters, no points.
 */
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
          <h3 id={`${sectionId}-${k}`} className="cvp-all__title">
            <V2TierGlyph tier={k} size={12} />
            {t(`tier.${k}.name`)}
          </h3>
          <ul className="cvp-all__list">
            {examplesOf(question, k).map((a, i) => {
              const idx: ExampleIndex = i === 1 ? 1 : 0;
              const isOn = selected?.tier === k && selected.example === idx;
              const body = (
                <span className="cvp-all__text">
                  <span className="cvp-all__quote" lang={lang}>
                    {quote(contentLang, a.quote)}
                  </span>
                  <span className="cvp-all__why">
                    <b>{t("player.why")}:</b> <span lang={lang}>{a.why}</span>
                  </span>
                </span>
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
                      {body}
                      <span className="cvp-all__use" aria-hidden="true">
                        {isOn ? (
                          <>
                            <V2Icon name="check" size="xs" />
                            {tp("answerChosen")}
                          </>
                        ) : (
                          t("player.useAnswer")
                        )}
                      </span>
                      <span className="visually-hidden">{isOn ? tp("answerChosen") : t("player.useAnswerLabel")}</span>
                    </button>
                  ) : (
                    <div className="cvp-all__row">{body}</div>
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
