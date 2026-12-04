import { useTranslations } from "next-intl";
import "@/styles/ds/screens/review.css";
import ConversationSessionDetail from "@/components/therapist/ConversationSessionDetail";
import type { Json } from "@/lib/database.types";
import { parseConversationDetail } from "@/lib/conversation/session";
import { hasSessionDetail } from "@/lib/therapist/session-detail";

const isObj = (v: Json | undefined): v is { [k: string]: Json | undefined } =>
  typeof v === "object" && v !== null && !Array.isArray(v);

export { hasSessionDetail };

/** One per-item status → a tone. "Practice/grow" stays warm, not a failure:
 *  growth framing matters on a screen a parent reads about their kid. */
type Tone = "great" | "ok" | "grow";
type Kind = "speech" | "interactive";
function itemTone(it: { [k: string]: Json | undefined }): { tone: Tone; kind: Kind } {
  if (typeof it.score === "string") {
    if (it.score === "great") return { tone: "great", kind: "speech" };
    if (it.score === "almost") return { tone: "ok", kind: "speech" };
    return { tone: "grow", kind: "speech" };
  }
  if (it.firstTry === true) return { tone: "great", kind: "interactive" };
  if (it.firstTry === false) return { tone: "grow", kind: "interactive" };
  return { tone: "ok", kind: "interactive" };
}

/** The child's plan → self-evaluation, plus calibration vs. the real score. */
function Metacognition({
  meta,
  scoreCorrect,
  scoreTotal,
}: {
  meta: { [k: string]: Json | undefined };
  scoreCorrect: number | null;
  scoreTotal: number | null;
}) {
  const t = useTranslations("therapist.session");
  const tt = useTranslations("evTherapist.session");
  const strategy = typeof meta.strategy === "string" ? meta.strategy : null;
  const selfEval = typeof meta.selfEval === "string" ? meta.selfEval : null;
  const helped = typeof meta.strategyHelped === "string" ? meta.strategyHelped : null;
  if (!strategy && !selfEval) return null;

  let calibration: "ok" | "under" | "over" | null = null;
  if (selfEval && scoreTotal && scoreTotal > 0 && scoreCorrect !== null) {
    const pct = (100 * scoreCorrect) / scoreTotal;
    if (pct >= 80 && selfEval === "hard") calibration = "under";
    else if (pct < 50 && selfEval === "great") calibration = "over";
    else calibration = "ok";
  }

  return (
    <div className="tp-rev__meta">
      <ul className="chip-list" aria-label={tt("metaLabel")}>
        {strategy && <li className="ds-chip">{t("strategyChip", { strategy })}</li>}
        {selfEval && ["great", "ok", "hard"].includes(selfEval) && <li className="ds-chip">{t(`selfEval.${selfEval}`)}</li>}
        {helped && ["yes", "some", "no"].includes(helped) && <li className="ds-chip">{t(`helped.${helped}`)}</li>}
      </ul>
      {calibration && <p className="tp-rev__cal t-foot t-soft">{t(`calibration.${calibration}`)}</p>}
    </div>
  );
}

/**
 * Human rendering of a session's `detail` jsonb — the window into what actually
 * happened at the table, per item, so a parent or therapist can browse mistakes.
 * Conversation sessions (`detail.conversation`) render the answer list of
 * DESIGN-WEB §2.19; legacy sessions keep their per-item views, restyled with
 * neutral marks and written labels (no emoji, no colour for results).
 */
export default function SessionDetail({
  detail,
  scoreCorrect = null,
  scoreTotal = null,
  viewer = "therapist",
}: {
  detail: Json | null;
  scoreCorrect?: number | null;
  scoreTotal?: number | null;
  /** Wording of the conversation snapshot: the parent reads "you picked", the therapist "the parent picked". */
  viewer?: "parent" | "therapist";
}) {
  const t = useTranslations("therapist.session");
  const tt = useTranslations("evTherapist.session");
  if (!isObj(detail)) return null;

  const conversation = parseConversationDetail(detail);
  if (conversation) return <ConversationSessionDetail detail={conversation} viewer={viewer} />;

  const metaBlock = isObj(detail.metacognition) ? (
    <Metacognition meta={detail.metacognition} scoreCorrect={scoreCorrect} scoreTotal={scoreTotal} />
  ) : null;

  // recorded "describe the picture" attempts — transcript + LLM concept check
  if (Array.isArray(detail.speech)) {
    return (
      <div className="tp-rev">
        {metaBlock}
        {detail.speech.map((raw, i) => {
          if (!isObj(raw)) return null;
          const prompt = typeof raw.prompt === "string" ? raw.prompt : `${i + 1}.`;
          const status = typeof raw.status === "string" ? raw.status : "pending";
          const transcript = typeof raw.transcript === "string" ? raw.transcript : "";
          const feedback = typeof raw.feedback === "string" ? raw.feedback : "";
          const mentioned = new Set(Array.isArray(raw.mentioned) ? raw.mentioned.map(String) : []);
          const expected = Array.isArray(raw.expected) ? raw.expected.map(String) : [];
          return (
            <div className="tp-rev__block" key={i}>
              <p className="tp-rev__title">{prompt}</p>
              {status === "done" ? (
                <>
                  {transcript && (
                    <p className="tp-rev__said">
                      <span className="tp-rev__k">{t("saidLabel")}</span>
                      <span className="t-quote">„{transcript}“</span>
                    </p>
                  )}
                  {expected.length > 0 && (
                    <>
                      <p className="tp-rev__k tp-rev__k--block">{t("mentionedLabel")}</p>
                      <ul className="tp-rev__items">
                        {expected.map((c, j) => (
                          <li className="tp-rev__item" key={j}>
                            <span className={`tp-mark tp-mark--${mentioned.has(c) ? "great" : "grow"}`} aria-hidden="true" />
                            <span className="tp-rev__label">{c}</span>
                            <span className="tp-rev__state">{mentioned.has(c) ? tt("mentioned") : tt("notMentioned")}</span>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  {feedback && <p className="tp-rev__note">{feedback}</p>}
                </>
              ) : status === "failed" ? (
                <p className="tp-rev__note">{t("recFailed")}</p>
              ) : (
                <p className="tp-rev__note">{t("recPending")}</p>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  // guided_steps: reflection answers are the payload
  if (Array.isArray(detail.steps)) {
    return (
      <div className="tp-rev">
        {detail.steps.map((step, i) => {
          if (!isObj(step)) return null;
          const choices = Array.isArray(step.choices) ? step.choices.filter((c) => typeof c === "string") : [];
          const fields = isObj(step.fields) ? Object.entries(step.fields) : [];
          if (choices.length === 0 && fields.length === 0) return null;
          return (
            <div className="tp-rev__block" key={i}>
              <p className="tp-rev__title">{typeof step.title === "string" ? step.title : `${i + 1}.`}</p>
              {choices.length > 0 && (
                <ul className="chip-list">
                  {choices.map((c, j) => (
                    <li key={j} className="ds-chip">
                      {String(c)}
                    </li>
                  ))}
                </ul>
              )}
              {fields.map(([label, value]) => (
                <p key={label} className="tp-rev__field">
                  <span className="tp-rev__k">{label}</span>
                  {typeof value === "string" && value.trim() ? value : "—"}
                </p>
              ))}
            </div>
          );
        })}
      </div>
    );
  }

  // per-item lists (choice / sound_boxes / memory / story / speech)
  if (Array.isArray(detail.items)) {
    return (
      <div className="tp-rev">
        {metaBlock}
        <ul className="tp-rev__items">
          {detail.items.map((item, i) => {
            if (!isObj(item)) return null;
            const label =
              (typeof item.prompt === "string" && item.prompt) ||
              (typeof item.word === "string" && item.word) ||
              (typeof item.text === "string" && item.text) ||
              (typeof item.title === "string" && item.title) ||
              // new task types: sorting / sentence_builder / scene_directions / minimal_pairs
              (typeof item.label === "string" && item.label) ||
              (typeof item.sentence === "string" && item.sentence) ||
              (typeof item.instruction === "string" && item.instruction) ||
              (typeof item.a === "string" && typeof item.b === "string" ? `${item.a} – ${item.b}` : false) ||
              `${i + 1}.`;
            const { tone, kind } = itemTone(item);
            return (
              <li className="tp-rev__item" key={i}>
                <span className={`tp-mark tp-mark--${tone}`} aria-hidden="true" />
                <span className="tp-rev__label">{label}</span>
                <span className="tp-rev__state">
                  {tt(`tone.${kind}.${tone}`)}
                  {item.hinted === true ? ` · ${t("hinted")}` : ""}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  if (typeof detail.moves === "number") {
    return (
      <div className="tp-rev">
        {metaBlock}
        <p className="tp-rev__note">
          {t("pairsMoves", { moves: detail.moves, pairs: typeof detail.pairs === "number" ? detail.pairs : 0 })}
        </p>
      </div>
    );
  }

  if (Array.isArray(detail.rounds)) {
    return (
      <div className="tp-rev">
        {metaBlock}
        <p className="tp-rev__note">
          {detail.rounds
            .map((r, i) => (isObj(r) && typeof r.errors === "number" ? t("roundErrors", { round: i + 1, errors: r.errors }) : null))
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
    );
  }

  return metaBlock;
}
