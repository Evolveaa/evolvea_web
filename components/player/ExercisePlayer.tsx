"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
// the 13 task components keep their legacy classes (docs/REDESIGN.md D9)
import "@/styles/app.css";
import "@/styles/ds/screens/legacy-player.css";
import {
  BottomDock,
  Button,
  ConfirmDialog,
  Disclosure,
  FieldError,
  Group,
  Icon,
  KeyValueList,
  Note,
  PlayerTopBar,
  SectionHeader,
  Tag,
  TextArea,
  FactStrip,
  type Fact,
} from "@/components/ds";
import { completeSessionAction } from "@/lib/parent/actions";
import {
  contentItemCount,
  type ExerciseContent,
  type ExerciseDomain,
  type ExerciseRow,
  type SupportLevel,
} from "@/lib/exercises/types";
import type { FinishSummary } from "./shared";
import ChoiceTask from "./ChoiceTask";
import SoundBoxesTask from "./SoundBoxesTask";
import MemorySequenceTask from "./MemorySequenceTask";
import PairsTask from "./PairsTask";
import NumberTrackTask from "./NumberTrackTask";
import StorySequenceTask from "./StorySequenceTask";
import SpeechTask from "./SpeechTask";
import GuidedTask from "./GuidedTask";
import MinimalPairsTask from "./MinimalPairsTask";
import SoundHuntTask from "./SoundHuntTask";
import SentenceBuilderTask from "./SentenceBuilderTask";
import SortingTask from "./SortingTask";
import SceneDirectionsTask from "./SceneDirectionsTask";
import Glyph from "./Glyph";
import { DOMAIN_METHOD } from "@/lib/exercises/methodology";

/**
 * Every exercise runs inside Mikulajová's metacognitive cycle:
 *   plan (pick a strategy) → monitor (strategy stays visible, hints ask
 *   questions) → evaluate (child self-assesses) → anchor (say one sentence).
 * Guided activities skip the wrapper — they carry their own arc.
 * The child's strategy + self-assessment travel to the therapist, enabling
 * calibration (self-view vs. actual performance).
 *
 * Chrome = Evolvea design system (docs/REDESIGN.md §3.2, DESIGN-WEB §4); the
 * 13 task components, their scoring and the saved payload are unchanged.
 */
type Phase = "intro" | "strategy" | "play" | "selfEval" | "done" | "saved";

type SelfEval = "great" | "ok" | "hard";
type Helped = "yes" | "some" | "no";

// Content of the child's choices (task content, so emoji stay).
const SELF_EVAL: { key: SelfEval; emoji: string }[] = [
  { key: "great", emoji: "🌟" },
  { key: "ok", emoji: "🙂" },
  { key: "hard", emoji: "🌱" },
];

const HELPED: Helped[] = ["yes", "some", "no"];

const ANCHOR_COUNT = 5;
const ADVANCE_MS = 550;
const GUIDE_ID = "lp-guide";

/** Whole minutes since the task started (at least 1) — called from handlers, never during render. */
function minutesSince(startIso: string): number {
  const start = startIso ? new Date(startIso).getTime() : Date.now();
  return Math.max(1, Math.round((Date.now() - start) / 60000));
}

export default function ExercisePlayer({
  exercise,
  content,
  supportLevel,
  childId,
  planItemId,
  mode,
  closeHref,
  speechConsent = false,
  voiceAvailable = true,
  next = null,
}: {
  exercise: ExerciseRow;
  content: ExerciseContent;
  supportLevel: SupportLevel;
  childId?: string;
  planItemId?: string | null;
  mode: "live" | "preview";
  closeHref: string;
  speechConsent?: boolean;
  voiceAvailable?: boolean;
  /** Next item in today's queue — powers the "one more" chain after saving. */
  next?: { href: string; title: string; domain: ExerciseDomain } | null;
  /** Streak as it reads once this session lands. Kept for the callers; never shown (no streaks for parents). */
  streakAfterSave?: number;
}) {
  const t = useTranslations("evLegacy");
  const tp = useTranslations("player");
  // one vocabulary with the plan, home and Pokrok ("Hlásky", "Spoločné aktivity"); the root
  // `domains` stays the therapist portal's
  const td = useTranslations("evV2.domains");
  const router = useRouter();

  const [phase, setPhase] = useState<Phase>("intro");
  const [progress, setProgress] = useState({ current: 0, total: contentItemCount(content) });
  const [summary, setSummary] = useState<FinishSummary | null>(null);
  const [strategyIdx, setStrategyIdx] = useState<number | null>(null);
  const [selfEval, setSelfEval] = useState<SelfEval | null>(null);
  const [helped, setHelped] = useState<Helped | null>(null);
  const [note, setNote] = useState("");
  const [minutes, setMinutes] = useState(1);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const startedAt = useRef<string>("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstPhase = useRef(true);

  // A new step is a new screen: scroll to its top and move focus to its
  // heading (programmatic focus, no ring) so screen readers announce it.
  useEffect(() => {
    if (firstPhase.current) {
      firstPhase.current = false;
      return;
    }
    window.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, [phase]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  // stable per exercise, varied across the library — and pure (React compiler)
  const anchorIdx = (exercise.id.charCodeAt(0) + exercise.id.charCodeAt(6)) % ANCHOR_COUNT;

  const hintsEnabled = supportLevel >= 2;
  const guided = content.type === "guided_steps";
  // Speaking is judged subjectively (parent) or qualitatively (AI) — and
  // auditory bombardment is pure listening exposure. Neither has an objective
  // right/wrong, so they must NOT produce an accuracy percentage in progress.
  const isSpeech = content.type === "speech_items";
  const scored =
    !guided &&
    !isSpeech &&
    !(content.type === "sound_hunt" && content.mode === "bombardment");
  const strategyLabel =
    strategyIdx !== null ? tp(`strategy.${content.type}.${strategyIdx}`) : null;
  const showGuide = supportLevel >= 2 && !!exercise.parent_guide;
  // guided activities carry their own parent text, so they have no guide panel in play
  const guideInPlay = showGuide && !guided;

  const onProgress = useCallback(
    (current: number, total: number) => setProgress({ current, total }),
    [],
  );
  const onFinish = useCallback(
    (s: FinishSummary) => {
      setSummary(s);
      setMinutes(minutesSince(startedAt.current));
      setPhase(content.type === "guided_steps" ? "done" : "selfEval");
    },
    [content.type],
  );

  function start() {
    if (guided) {
      startedAt.current = new Date().toISOString();
      setPhase("play");
    } else {
      setPhase("strategy");
    }
  }

  function pickStrategy(i: number) {
    if (strategyIdx !== null) return;
    setStrategyIdx(i);
    timer.current = setTimeout(() => {
      startedAt.current = new Date().toISOString();
      setPhase("play");
    }, ADVANCE_MS);
  }

  function pickHelped(h: Helped) {
    if (helped !== null) return;
    setHelped(h);
    timer.current = setTimeout(() => {
      setMinutes(minutesSince(startedAt.current));
      setPhase("done");
    }, ADVANCE_MS);
  }

  function quit() {
    // Anything the parent could still lose asks first: the task itself, the
    // child's plan / self-evaluation, and a finished-but-unsaved session.
    if (
      phase === "play" ||
      phase === "strategy" ||
      phase === "selfEval" ||
      (phase === "done" && mode === "live")
    ) {
      setConfirmQuit(true);
      return;
    }
    if (timer.current) clearTimeout(timer.current);
    router.push(closeHref);
  }

  function doQuit() {
    setConfirmQuit(false);
    if (timer.current) clearTimeout(timer.current);
    router.push(closeHref);
  }

  function openGuide() {
    setGuideOpen(true);
    const el = document.getElementById(GUIDE_ID);
    el?.scrollIntoView({ block: "center" });
    el?.querySelector("button")?.focus({ preventScroll: true });
  }

  async function save() {
    if (!summary || !childId) return;
    setSaving(true);
    setSaveError(false);
    const baseDetail =
      summary.detail && typeof summary.detail === "object" && !Array.isArray(summary.detail)
        ? summary.detail
        : {};
    const detail = guided
      ? summary.detail
      : {
          ...baseDetail,
          metacognition: {
            strategy: strategyLabel,
            selfEval,
            strategyHelped: helped,
          },
        };
    try {
      const { ok, error } = await completeSessionAction({
        childId,
        exerciseId: exercise.id,
        planItemId: planItemId ?? null,
        supportLevel,
        startedAt: startedAt.current || new Date().toISOString(),
        scoreCorrect: scored ? summary.correct : null,
        scoreTotal: scored ? summary.total : null,
        hintsUsed: summary.hintsUsed,
        detail,
        parentNote: note,
        speechAttemptIds: summary.speechAttemptIds,
      });
      if (ok) setPhase("saved");
      // trial ended mid-exercise: the server refuses the save, so send the parent to activation
      else if (error === "access") router.replace("/app/checkout");
      else setSaveError(true);
    } catch {
      // výpadok siete: bez catchu by tlačidlo ostalo navždy na „Ukladám…“
      // a dokončená detská session by sa nedala odoslať znova
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  }

  /* ---------------- frame: top bar + progress line ---------------- */
  const taskCount = Math.max(progress.total, 1);
  const lead = guided ? 1 : 2; // intro (+ strategy) come before the tasks
  const stepTotal = lead + taskCount + (guided ? 0 : 1) + 1;
  const taskNo = Math.min(progress.current + 1, taskCount);
  let stepNo = 1;
  let stepName = t("step.intro");
  if (phase === "strategy") {
    stepNo = 2;
    stepName = t("step.strategy");
  } else if (phase === "play") {
    stepNo = lead + taskNo;
    stepName = guided
      ? t("step.guided", { n: taskNo, total: taskCount })
      : t("step.task", { n: taskNo, total: taskCount });
  } else if (phase === "selfEval") {
    stepNo = lead + taskCount + 1;
    stepName = t("step.selfEval");
  } else if (phase === "done" || phase === "saved") {
    stepNo = stepTotal;
    stepName = t("step.closing");
  }

  const topBar = (
    <PlayerTopBar
      stepName={stepName}
      current={stepNo}
      total={stepTotal}
      onClose={quit}
      closeLabel={t("bar.close")}
      aside={
        phase === "play" && guideInPlay ? (
          <button type="button" className="lp-help" onClick={openGuide} aria-label={t("task.helpLabel")}>
            {t("task.help")}
          </button>
        ) : null
      }
    />
  );

  const quitDialog = (
    <ConfirmDialog
      open={confirmQuit}
      title={t("quit.title")}
      body={t("quit.body")}
      confirmLabel={t("quit.confirm")}
      cancelLabel={t("quit.cancel")}
      primary="cancel"
      onConfirm={doQuit}
      onCancel={() => setConfirmQuit(false)}
    />
  );

  const frame = (body: ReactNode, dock?: ReactNode) => (
    <div className="lp l-screen" data-phase={phase}>
      {topBar}
      <main className={`lp-body l-column l-column--player${phase === "play" ? "" : " l-column--read"}`}>{body}</main>
      {dock && <BottomDock width="player">{dock}</BottomDock>}
      {quitDialog}
    </div>
  );

  /* ---------------- intro ---------------- */
  if (phase === "intro") {
    // The parent sees only what helps right now: what it is, how long, how much to help, how to guide.
    // The clinical summary, the level and the method basis stay in the therapist's preview
    // (the method lives in Profil → Ako to funguje).
    const live = mode === "live";
    const level = Math.min(3, Math.max(1, exercise.difficulty));
    const facts: Fact[] = [
      { label: t("intro.area"), value: td(exercise.domain) },
      { label: t("intro.duration"), value: t("intro.minutes", { count: exercise.duration_minutes }) },
    ];
    if (!live) facts.push({ label: t("intro.level"), value: t("intro.levelValue", { n: level }) });
    return frame(
      <>
        <p className="t-over lp-over t-accent">{live ? t("intro.over") : t("intro.overPreview")}</p>
        <h1 ref={headingRef} tabIndex={-1} className="v2-d-m lp-title">
          {exercise.title}
        </h1>
        {!live && exercise.summary && <p className="t-body t-soft lp-summary">{exercise.summary}</p>}

        <FactStrip className="lp-facts" items={facts} />

        <h2 className="t-over lp-section-over">{t("intro.supportOver")}</h2>
        <Note title={tp(`support.${supportLevel}.label`)}>
          <p className="t-soft">{tp(`support.${supportLevel}.hint`)}</p>
        </Note>

        {(showGuide || !live) && (
          <Group className="lp-disclosures">
            {showGuide && (
              <Disclosure title={tp("parentGuide")} defaultOpen={live || supportLevel === 3}>
                <p>{exercise.parent_guide}</p>
              </Disclosure>
            )}
            {!live && (
              <Disclosure title={tp("methodBasis")}>
                <p>
                  {DOMAIN_METHOD[exercise.domain].work}
                  <span className="lp-authors">{DOMAIN_METHOD[exercise.domain].authors}</span>
                </p>
              </Disclosure>
            )}
          </Group>
        )}

        {content.intro && (
          <>
            <h2 className="t-over t-accent lp-section-over">{t("intro.sayOver")}</h2>
            <p className="t-say lp-say">{content.intro}</p>
          </>
        )}
      </>,
      <Button onClick={start}>{t("intro.start")}</Button>,
    );
  }

  /* ---------------- strategy (plan) ---------------- */
  if (phase === "strategy") {
    return frame(
      <>
        <h1 ref={headingRef} tabIndex={-1} className="t-ask lp-ask" id="lp-strategy-q">
          {tp("strategyTitle")}
        </h1>
        <p className="t-body t-soft lp-lead">{tp("strategyLead")}</p>
        <div className="lp-choices" role="group" aria-labelledby="lp-strategy-q">
          {[0, 1, 2].map((i) => (
            <Choice
              key={i}
              selected={strategyIdx === i}
              dimmed={strategyIdx !== null && strategyIdx !== i}
              onClick={() => pickStrategy(i)}
              chosenLabel={t("choice.chosen")}
            >
              {tp(`strategy.${content.type}.${i}`)}
            </Choice>
          ))}
        </div>
      </>,
    );
  }

  /* ---------------- self-evaluation ---------------- */
  if (phase === "selfEval") {
    return frame(
      <>
        <h1 ref={headingRef} tabIndex={-1} className="t-ask lp-ask" id="lp-self-q">
          {tp("selfEvalTitle")}
        </h1>
        <div className="lp-choices" role="group" aria-labelledby="lp-self-q">
          {SELF_EVAL.map((o) => (
            <Choice
              key={o.key}
              selected={selfEval === o.key}
              dimmed={selfEval !== null && selfEval !== o.key}
              // voľbu možno zmeniť, kým dieťa nezodpovie follow-up — náhodný
              // mis-tap by inak poslal logopédovi nesprávnu sebareflexiu
              onClick={() => helped === null && setSelfEval(o.key)}
              chosenLabel={t("choice.chosen")}
              glyph={<Glyph emoji={o.emoji} size={40} />}
            >
              {tp(`selfEval.${o.key}`)}
            </Choice>
          ))}
        </div>

        <div aria-live="polite">
          {selfEval !== null && strategyLabel && (
            <div className="lp-followup">
              <h2 className="t-headline lp-followup__q" id="lp-helped-q">
                {tp("helpedTitle", { strategy: strategyLabel })}
              </h2>
              <div className="lp-choices lp-choices--row" role="group" aria-labelledby="lp-helped-q">
                {HELPED.map((h) => (
                  <Choice
                    key={h}
                    selected={helped === h}
                    dimmed={helped !== null && helped !== h}
                    compact
                    onClick={() => pickHelped(h)}
                    chosenLabel={t("choice.chosen")}
                  >
                    {tp(`helped.${h}`)}
                  </Choice>
                ))}
              </div>
            </div>
          )}
        </div>
      </>,
    );
  }

  /* ---------------- completion ---------------- */
  if (phase === "done" || phase === "saved") {
    // recorded "describe" sessions are scored asynchronously — don't show a
    // provisional 0/N; surface a "sent for assessment" message instead
    const speechPending = !!summary?.speechAttemptIds?.length;
    // Saving the last item of today's queue closes the day, calmly (no streak).
    const dayDone = phase === "saved" && mode === "live" && !next;

    const tasksText = summary
      ? isSpeech
        ? t("done.spoken", { n: summary.total })
        : guided
          ? t("done.steps", { n: summary.total })
          : t("done.tasks", { n: summary.total })
      : null;
    const factLine = [tasksText, t("done.minutes", { n: minutes })].filter(Boolean).join(" · ");

    const kv: Fact[] = [];
    if (strategyLabel) kv.push({ label: t("done.kvPlan"), value: strategyLabel });
    if (selfEval) kv.push({ label: t("done.kvSelf"), value: tp(`selfEval.${selfEval}`) });
    // hints used read as a score to a parent: the therapist gets them in the saved detail, the parent never sees them
    if (mode === "preview" && summary && summary.hintsUsed > 0) {
      kv.push({ label: t("done.kvHints"), value: <span className="ds-num">{summary.hintsUsed}</span> });
    }

    if (phase === "saved") {
      return frame(
        <>
          <h1 ref={headingRef} tabIndex={-1} className="v2-d-m lp-title">
            {dayDone ? t("done.dayDoneTitle") : t("done.savedTitle")}
          </h1>
          <p className="t-body t-soft lp-summary">{dayDone ? t("done.dayDoneLead") : tp("savedLead")}</p>
        </>,
        <>
          {next && (
            <Button href={next.href}>
              {t("done.next", { title: next.title })}
            </Button>
          )}
          <Button href={closeHref} variant={next ? "text" : "primary"} block>
            {t("done.backHome")}
          </Button>
        </>,
      );
    }

    return frame(
      <>
        <h1 ref={headingRef} tabIndex={-1} className="visually-hidden">
          {t("done.title")}
        </h1>

        {!guided && (
          <>
            <p className="t-over t-accent lp-over">{t("done.sayOver")}</p>
            <p className="t-say lp-say lp-say--closing">„{tp(`anchors.${anchorIdx}`)}“</p>
          </>
        )}

        {summary && speechPending && (
          <Note className="lp-pending" title={tp("recPendingStat")}>
            <p className="t-soft">{tp("recPendingSub")}</p>
          </Note>
        )}

        {summary && (
          <>
            <SectionHeader
              title={t("done.today")}
              aside={<span className="t-foot t-soft ds-num">{factLine}</span>}
              flush={guided}
            />
            {kv.length > 0 && <KeyValueList items={kv} />}
          </>
        )}

        {mode === "live" ? (
          <TextArea
            className="lp-note-field"
            fieldClassName="lp-note"
            label={t("done.noteLabel")}
            optional
            rows={3}
            maxLength={2000}
            placeholder={tp("notePlaceholder")}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        ) : (
          <Note className="lp-pending">{t("done.previewNote")}</Note>
        )}
      </>,
      mode === "live" ? (
        <>
          {saveError && <FieldError>{tp("saveError")}</FieldError>}
          <Button onClick={save} busy={saving}>
            {saving ? tp("saving") : t("done.save")}
          </Button>
        </>
      ) : (
        <Button href={closeHref}>{t("done.closePreview")}</Button>
      ),
    );
  }

  /* ---------------- play ---------------- */
  return frame(
    <>
      <h1 ref={headingRef} tabIndex={-1} className="visually-hidden">
        {exercise.title}
      </h1>

      {strategyLabel && (
        <p className="lp-plan">
          <Tag>{t("task.myPlan", { title: strategyLabel })}</Tag>
        </p>
      )}

      <section className={guided ? "lp-stage lp-stage--bare" : "lp-stage"} aria-label={t("task.stage")}>
        <div className="lp-stage__inner">
          {content.type === "choice" && (
            <ChoiceTask content={content} hintsEnabled={hintsEnabled} onProgress={onProgress} onFinish={onFinish} />
          )}
          {content.type === "sound_boxes" && (
            <SoundBoxesTask content={content} hintsEnabled={hintsEnabled} onProgress={onProgress} onFinish={onFinish} />
          )}
          {content.type === "memory_sequence" && (
            <MemorySequenceTask content={content} hintsEnabled={hintsEnabled} onProgress={onProgress} onFinish={onFinish} />
          )}
          {content.type === "pairs" && (
            <PairsTask content={content} hintsEnabled={hintsEnabled} onProgress={onProgress} onFinish={onFinish} />
          )}
          {content.type === "number_track" && (
            <NumberTrackTask content={content} hintsEnabled={hintsEnabled} onProgress={onProgress} onFinish={onFinish} />
          )}
          {content.type === "story_sequence" && (
            <StorySequenceTask content={content} hintsEnabled={hintsEnabled} onProgress={onProgress} onFinish={onFinish} />
          )}
          {content.type === "speech_items" && (
            <SpeechTask
              content={content}
              hintsEnabled={hintsEnabled}
              onProgress={onProgress}
              onFinish={onFinish}
              childId={childId}
              exerciseId={exercise.id}
              speechConsent={speechConsent}
              voiceAvailable={voiceAvailable}
              recordingLive={mode === "live"}
            />
          )}
          {content.type === "guided_steps" && (
            <GuidedTask content={content} hintsEnabled={hintsEnabled} onProgress={onProgress} onFinish={onFinish} />
          )}
          {content.type === "minimal_pairs" && (
            <MinimalPairsTask content={content} hintsEnabled={hintsEnabled} onProgress={onProgress} onFinish={onFinish} />
          )}
          {content.type === "sound_hunt" && (
            <SoundHuntTask content={content} hintsEnabled={hintsEnabled} onProgress={onProgress} onFinish={onFinish} />
          )}
          {content.type === "sentence_builder" && (
            <SentenceBuilderTask content={content} hintsEnabled={hintsEnabled} onProgress={onProgress} onFinish={onFinish} />
          )}
          {content.type === "sorting" && (
            <SortingTask content={content} hintsEnabled={hintsEnabled} onProgress={onProgress} onFinish={onFinish} />
          )}
          {content.type === "scene_directions" && (
            <SceneDirectionsTask content={content} hintsEnabled={hintsEnabled} onProgress={onProgress} onFinish={onFinish} />
          )}
        </div>
      </section>

      {guideInPlay && (
        <Group className="lp-guide">
          <Disclosure id={GUIDE_ID} title={tp("parentGuide")} open={guideOpen} onOpenChange={setGuideOpen}>
            <p>{exercise.parent_guide}</p>
          </Disclosure>
        </Group>
      )}
    </>,
  );
}

/**
 * Child-facing choice (DESIGN §6.17 geometry: min-height 68, radius 16,
 * --surface + hairline). Every option is identical in size and fill; the
 * chosen one gets the single accent, the others only soften.
 */
function Choice({
  selected,
  dimmed,
  compact,
  glyph,
  chosenLabel,
  onClick,
  children,
}: {
  selected: boolean;
  dimmed: boolean;
  compact?: boolean;
  glyph?: ReactNode;
  chosenLabel: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={["lp-choice", compact && "lp-choice--compact", selected && "is-chosen", dimmed && "is-dim"]
        .filter(Boolean)
        .join(" ")}
      aria-pressed={selected}
      onClick={onClick}
    >
      {glyph && (
        <span className="lp-choice__glyph" aria-hidden="true">
          {glyph}
        </span>
      )}
      <span className="lp-choice__label">{children}</span>
      {selected && !compact && <Icon name="check" size={22} className="lp-choice__check" />}
      {selected && <span className="visually-hidden">{chosenLabel}</span>}
    </button>
  );
}
