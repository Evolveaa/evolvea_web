"use client";

import "@/styles/ds/screens/conversation-player.css";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  BottomDock,
  Button,
  ConfirmDialog,
  Disclosure,
  Group,
  Icon,
  IconButton,
  Note,
  PlayerSkeleton,
  PlayerTopBar,
  Sheet,
  TextArea,
  TierCounts,
  countTiers,
  isModalOpen,
  showToast,
  useIsClient,
} from "@/components/ds";
import { completeConversationSessionAction } from "@/lib/conversation/actions";
import {
  PREVIEW_SCOPE,
  draftActions,
  getConversationDraft,
  hasDraftProgress,
  useConversationDraft,
  type ConversationDraft,
} from "@/lib/conversation/draft";
import { examplesOf, type ExampleIndex } from "@/lib/conversation/session";
import { TIERS, type ConversationExercise, type Tier } from "@/lib/conversation/types";
import { PictureCarousel, PictureViewer, QuestionPictures } from "./Pictures";
import { AllAnswers, QuestionStep } from "./QuestionStep";
import type { ReviewQuery } from "./review";
import { RichText } from "./RichText";
import { pictureOfQuestion, prepareOf, quote, splitPictureText, stimulusKey } from "./text";

export interface ConversationPlayerProps {
  /** already localized (server-loaded in `contentLangFor(locale)`) */
  exercise: ConversationExercise;
  /** live = a parent with a child (saves the session); preview = a therapist (never saves) */
  mode: "live" | "preview";
  /** live only: the child the draft and the session belong to */
  childId?: string;
  /** plan item the parent started from (a hint; the server re-validates it) */
  planItemId?: string | null;
  /** where the player goes after closing / finishing: "/app" | "/therapist/library" */
  closeHref: string;
  /** "Späť" in the "another exercise is in progress" dialog (default closeHref) */
  backHref?: string;
  /** the child is linked to a therapist: offer the optional parent note on the wrap-up */
  hasTherapist: boolean;
  /** `?restart=1`: discard the draft of this exercise and start over */
  restart?: boolean;
  /** review helpers (preview / development only, see review.ts) */
  review?: ReviewQuery | null;
  /** live only: offer "Pokračovať krátkym zamyslením" on the wrap-up (the reflection's play URL) */
  reflectionHref?: string | null;
  /** slug → title of the conversation exercises (names the other exercise in the conflict dialog) */
  titles?: Readonly<Record<string, string>>;
}

/**
 * Conversation player (REDESIGN §3.1; port of evolvea_app/src/screens/Player.tsx,
 * DESIGN.md §8.4, §6.14–6.23). Steps: 0 intro · 1 stimulus · 2…n+1 questions ·
 * n+2 wrap-up. The step and the answers live in the local draft
 * (lib/conversation/draft.ts) so an unfinished conversation resumes where it was
 * left; only a finished one is saved (completeConversationSessionAction).
 */
export default function ConversationPlayer(props: ConversationPlayerProps) {
  // a different exercise = a fresh player (local state, init)
  return <PlayerFor key={props.exercise.slug} {...props} />;
}

type Kind = "intro" | "stimulus" | "question" | "wrapup";
type SaveError = "unknown" | "invalid";

function PlayerFor({
  exercise: ex,
  mode,
  childId,
  planItemId = null,
  closeHref,
  backHref,
  hasTherapist,
  restart = false,
  review = null,
  reflectionHref = null,
  titles,
}: ConversationPlayerProps) {
  const t = useTranslations("ev");
  const tp = useTranslations("evPlayer");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useIsClient();

  const live = mode === "live" && !!childId;
  const scope = live ? childId : PREVIEW_SCOPE;
  const actions = useMemo(() => draftActions(scope), [scope]);
  const draft = useConversationDraft(scope);

  /** content language when it differs from the UI (de → sk): `lang` on spoken / content text */
  const lang = ex.lang !== locale ? ex.lang : undefined;

  // while leaving (saved / discarded), keep showing the last state instead of flashing the intro
  const [frozen, setFrozen] = useState<ConversationDraft | null>(null);
  const [leaving, setLeaving] = useState(false);
  const session = (draft && draft.slug === ex.slug ? draft : null) ?? frozen;
  /** another exercise is in progress (live only): ask before replacing it */
  const conflict = live && !session && draft && hasDraftProgress(draft) ? draft : null;

  const qCount = ex.questions.length;
  const total = qCount + 3;
  const step = Math.min(Math.max(session?.step ?? 0, 0), total - 1);
  const qIndex = step >= 2 && step < total - 1 ? step - 2 : -1;
  const kind: Kind = step === 0 ? "intro" : step === 1 ? "stimulus" : qIndex >= 0 ? "question" : "wrapup";
  const question = qIndex >= 0 ? ex.questions[qIndex] : null;
  // one entry per question, whatever the stored draft holds (content may have changed since)
  const answers = useMemo(
    () => Array.from({ length: qCount }, (_, i): Tier | null => session?.answers[i] ?? null),
    [session?.answers, qCount],
  );
  const tier: Tier | null = qIndex >= 0 ? answers[qIndex] : null;
  const example: ExampleIndex = qIndex >= 0 ? (session?.examples[qIndex] ?? 0) : 0;

  const [sheetOpen, setSheetOpen] = useState(review?.sheet ?? false);
  const [storyOpen, setStoryOpen] = useState(false);
  const [exitOpen, setExitOpen] = useState(review?.exitDialog ?? false);
  // full-bleed picture viewer, opened from the stimulus carousel or the question strip
  const [viewer, setViewer] = useState({ open: false, index: 0 });
  const [picIndex, setPicIndex] = useState(0);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<SaveError | null>(null);
  // minutes on the wrap-up: from the start to the moment the wrap-up was reached (or this page was opened)
  const [openedAt] = useState(Date.now);
  const [wrapAt, setWrapAt] = useState<number | null>(null);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const liveRef = useRef<HTMLParagraphElement>(null);
  const conflictTitleRef = useRef<HTMLSpanElement>(null);

  /** polite screen-reader announcement (the live region is written directly, not rendered) */
  const announce = useCallback((text: string) => {
    const el = liveRef.current;
    if (!el) return;
    el.textContent = "";
    window.requestAnimationFrame(() => {
      el.textContent = text;
    });
  }, []);

  /* ---------------------------------------------------------------- draft init (once per mount) */
  const init = useEffectEvent(() => {
    const cur = getConversationDraft(scope);
    if (review) {
      // review helpers: a fresh draft in the requested state
      actions.start(ex.slug, qCount);
      const s = Math.min(review.step, total - 1);
      review.answers.slice(0, qCount).forEach((a, i) => a && actions.answer(i, a));
      actions.setStep(s);
      const qi = s - 2;
      if (review.tier && qi >= 0 && qi < qCount) actions.answer(qi, review.tier);
      if (qi >= 0 && qi < qCount && review.example === 1) actions.setExample(qi, 1);
      return;
    }
    if (restart) {
      // drop ?restart=1 so a reload resumes instead of starting over again
      window.history.replaceState(null, "", pathname);
      if (!cur || cur.slug === ex.slug || !live || !hasDraftProgress(cur)) {
        actions.start(ex.slug, qCount);
        return;
      }
    }
    if (cur && cur.slug === ex.slug) {
      actions.resume(); // resume where it was left (counts the capped time since the last activity)
      return;
    }
    if (live && cur && hasDraftProgress(cur)) return; // conflict: the dialog asks
    actions.start(ex.slug, qCount);
  });
  useEffect(() => {
    init();
  }, []);

  /* ---------------------------------------------------------------- keep the screen awake (Screen Wake Lock API) */
  const blocked = conflict != null;
  useEffect(() => {
    if (blocked || typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    const acquire = async () => {
      if (document.visibilityState !== "visible" || (lock && !lock.released)) return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (cancelled) void next.release();
        else lock = next;
      } catch {
        /* not allowed (battery saver, iframe): the screen may dim, nothing else changes */
      }
    };
    void acquire();
    const onVis = () => {
      if (document.visibilityState === "visible") void acquire();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVis);
      if (lock && !lock.released) void lock.release().catch(() => {});
    };
  }, [blocked]);

  /* conflict dialog: start on its title (no focus ring on a button the parent did not reach by keyboard) */
  useEffect(() => {
    if (!blocked) return;
    const id = window.requestAnimationFrame(() => conflictTitleRef.current?.focus({ preventScroll: true }));
    return () => window.cancelAnimationFrame(id);
  }, [blocked]);

  /* ---------------------------------------------------------------- step names */
  const stepName =
    kind === "intro"
      ? t("player.intro")
      : kind === "stimulus"
        ? t(stimulusKey(ex))
        : kind === "question"
          ? t("player.questionOf", { n: qIndex + 1, total: qCount })
          : t("player.wrapUp");

  /* ---------------------------------------------------------------- navigation */
  const goTo = (n: number) => {
    const next = Math.max(0, Math.min(total - 1, n));
    setSheetOpen(false);
    setStoryOpen(false);
    setViewer((v) => (v.open ? { ...v, open: false } : v));
    if (next === total - 1) setWrapAt(Date.now());
    setSaveError(null);
    actions.setStep(next);
  };

  /** leave the player (once, however often it is tapped); `discard` drops this exercise's draft first */
  const leave = (href: string, discard = false) => {
    if (leaving) return;
    setLeaving(true);
    if (discard) {
      setFrozen(session);
      actions.discard();
    }
    router.replace(href);
  };

  const requestClose = () => {
    if (leaving) return;
    const s = getConversationDraft(scope);
    const mine = s && s.slug === ex.slug ? s : null;
    if (!hasDraftProgress(mine)) leave(closeHref, !!mine);
    else setExitOpen(true);
  };

  const goBack = () => {
    if (step > 0) goTo(step - 1);
    else requestClose();
  };

  const choose = (k: Tier) => {
    if (qIndex < 0) return;
    actions.answer(qIndex, k);
  };

  /** save the finished conversation (live) and go on to `next` */
  const save = async (next: string) => {
    if (leaving || saving || !session) return;
    if (!live || !childId) {
      leave(next, true);
      return;
    }
    setSaving(true);
    setSaveError(null);
    const examples: Record<number, 0 | 1> = {};
    for (const [k, v] of Object.entries(session.examples)) if (v === 0 || v === 1) examples[Number(k)] = v;
    let result: Awaited<ReturnType<typeof completeConversationSessionAction>>;
    try {
      result = await completeConversationSessionAction({
        childId,
        slug: ex.slug,
        sessionId: session.sessionId,
        startedAt: session.startedAt,
        activeMs: session.activeMs,
        answers,
        examples,
        parentNote: hasTherapist && note.trim() ? note.trim() : undefined,
        planItemId,
      });
    } catch {
      result = { ok: false, error: "unknown" };
    }
    if (result.ok) {
      setLeaving(true);
      setFrozen(session);
      actions.discard();
      showToast(t("summary.saved"));
      router.replace(next);
      return;
    }
    if (result.error === "access") {
      setLeaving(true);
      router.replace("/app/checkout");
      return;
    }
    setSaving(false);
    setSaveError(result.error);
  };

  const primary: { label: string; run: () => void } | null =
    kind === "intro"
      ? { label: t("player.next"), run: () => goTo(1) }
      : kind === "stimulus"
        ? { label: t("player.toQuestions"), run: () => goTo(2) }
        : kind === "question"
          ? tier == null
            ? null
            : { label: qIndex === qCount - 1 ? t("player.toWrapUp") : t("player.next"), run: () => goTo(step + 1) }
          : { label: saveError ? tp("retry") : t("player.done"), run: () => void save(closeHref) };

  /* ---------------------------------------------------------------- on every step change: top, focus, announce */
  const ready = hydrated && !!session && !conflict;
  const firstStep = useRef(true);
  const onStepChange = useEffectEvent(() => {
    if (!ready) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    headingRef.current?.focus({ preventScroll: true });
    if (firstStep.current) {
      firstStep.current = false;
      return;
    }
    announce(stepName);
  });
  useLayoutEffect(() => {
    onStepChange();
  }, [step, ready]);

  /* tier chosen / switched / cleared on the same question: keep keyboard focus where the parent is */
  const prevTier = useRef<{ q: number; tier: Tier | null }>({ q: qIndex, tier });
  const onTierChange = useEffectEvent(() => {
    const prev = prevTier.current;
    prevTier.current = { q: qIndex, tier };
    if (!ready || qIndex < 0 || prev.q !== qIndex) return;
    const checked = () => document.querySelector<HTMLElement>('.cvp-switch [aria-checked="true"]');
    if (prev.tier == null && tier != null) {
      // before → after: the choice buttons are gone; keep keyboard focus in the tier switch
      window.scrollTo({ top: 0, behavior: "instant" });
      checked()?.focus({ preventScroll: true });
    } else if (prev.tier != null && tier == null) {
      headingRef.current?.focus({ preventScroll: true });
    } else if (tier != null && document.activeElement?.closest(".cvp-switch")) {
      // tier switched with 1/2/3 while focus sat on another segment: follow the selection,
      // otherwise Enter would re-activate the stale (now unselected) segment
      checked()?.focus({ preventScroll: true });
    }
  });
  useLayoutEffect(() => {
    onTierChange();
  }, [tier, qIndex]);

  /* tier chosen / switched or example swapped: announce the new "Povedzte" line */
  const sayLine = question && tier ? examplesOf(question, tier)[example]?.next : undefined;
  const onSayLine = useEffectEvent(() => {
    if (sayLine) announce(`${t("player.sayNext")}: ${sayLine}`);
  });
  useEffect(() => {
    onSayLine();
  }, [sayLine]);

  /* ---------------------------------------------------------------- keyboard (DESIGN §9) */
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (!ready || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || isModalOpen() || leaving || saving) return;
    const el = e.target instanceof HTMLElement ? e.target : null;
    if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
    if (e.key === "Escape") {
      e.preventDefault();
      requestClose();
    } else if (e.key === "ArrowLeft") {
      if (el?.closest('[role="radiogroup"], .cvp-pics')) return;
      e.preventDefault();
      goBack();
    } else if (
      kind === "question" &&
      (e.key === "1" || e.key === "2" || e.key === "3") &&
      el?.closest(".cvp-choices, .cvp-switch") // WCAG 2.1.4: digits act only while focus is in the tier group
    ) {
      e.preventDefault();
      choose(TIERS[Number(e.key) - 1]);
    } else if (e.key === "Enter" && primary) {
      // Enter on a control activates that control; elsewhere it is the dock button
      // (an already-selected tier / example radio has nothing left to activate, so there
      // Enter moves on: "1/2/3, Enter" works without leaving the keyboard)
      const onChecked = !!el?.closest('[role="radio"][aria-checked="true"]');
      if (!onChecked && el && el !== document.body && el.closest('button, a, [role="radio"], summary')) return;
      e.preventDefault();
      primary.run();
    }
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  /* ---------------------------------------------------------------- pictures */
  const pictures = useMemo(() => ex.pictures ?? [], [ex.pictures]);
  const picText = useMemo(() => splitPictureText(ex.stimulus, pictures.length), [ex.stimulus, pictures.length]);
  const openViewer = useCallback((i: number) => setViewer({ open: true, index: i }), []);
  const onViewerIndex = (i: number) => {
    setViewer((v) => ({ ...v, index: i }));
    if (kind === "stimulus") setPicIndex(i); // the carousel follows the viewer
  };
  // the picture the question talks about ("na druhom obrázku" → 2), never just the last one swiped
  const qPicture = question && pictures.length > 1 ? pictureOfQuestion(question.text, pictures.length) : 0;
  const stimulusRef =
    kind !== "question" ? undefined : ex.stimulusKind === "pictures" ? (
      pictures.length > 0 ? (
        <QuestionPictures pictures={pictures} current={qPicture} onOpen={openViewer} lang={lang} />
      ) : undefined
    ) : (
      <Button
        variant="text"
        icon={ex.stimulusKind === "read" ? "book-open" : "info"}
        className="cvp-q__refbtn"
        onClick={() => setStoryOpen(true)}
        aria-haspopup="dialog"
      >
        {t(ex.stimulusKind === "read" ? "player.showStory" : "player.showInstructions")}
      </Button>
    );

  /* ---------------------------------------------------------------- intro (also the backdrop of the conflict dialog) */
  const prep = prepareOf(ex.materials);
  const prepare = prep ? ("text" in prep ? prep.text : t("player.prepare", { materials: prep.materials })) : null;
  const intro = (withRef: boolean) => (
    <>
      {mode === "preview" && (
        <Note icon="eye" className="cvp-notice">
          {tp("preview.note")}
        </Note>
      )}
      {lang && (
        <Note icon="globe" className="cvp-notice">
          {tp("contentLangNote")}
        </Note>
      )}
      {prepare && (
        <Note className="cvp-prepare">
          <RichText text={prepare} labels lang={lang} />
        </Note>
      )}
      <h1 ref={withRef ? headingRef : undefined} tabIndex={-1} className="cvp-heading">
        <span className="t-over t-accent cvp-over">{t("player.sayToChild")}</span>
      </h1>
      <RichText text={ex.setup} className="t-read cvp-read" lang={lang} />
    </>
  );

  /* ---------------------------------------------------------------- not ready yet (SSR, hydration, draft init) */
  if (!hydrated || (!session && !conflict)) return <PlayerSkeleton />;

  /* ---------------------------------------------------------------- conflict: another exercise in progress */
  if (conflict) {
    const startHere = () => actions.start(ex.slug, qCount);
    return (
      <div className="l-screen cvp cvp--intro cvp--conflict">
        {/* the exercise the parent asked for, inert behind the question */}
        <div className="cvp-backdrop" inert aria-hidden="true">
          <PlayerTopBar stepName={t("player.intro")} current={1} total={total} onClose={() => {}} />
          <main className="cvp-body l-column l-column--player l-column--read">
            <div className="cvp-step">{intro(false)}</div>
          </main>
        </div>
        <ConfirmDialog
          open
          title={
            <span ref={conflictTitleRef} tabIndex={-1} className="cvp-dialog-title">
              {t("player.other.title")}
            </span>
          }
          body={
            titles?.[conflict.slug]
              ? t("player.other.body", { title: titles[conflict.slug], next: ex.title })
              : tp("otherBody", { next: ex.title })
          }
          primary="confirm"
          confirmLabel={t("player.other.keep")}
          cancelLabel={t("common.back")}
          onConfirm={() => leave(`/app/play/${conflict.slug}`)}
          onCancel={() => leave(backHref ?? closeHref)}
          extra={{ label: t("player.other.discard"), onClick: startHere }}
        />
      </div>
    );
  }

  /* ---------------------------------------------------------------- render */
  const uiStimulus = kind === "stimulus" && ex.stimulusKind !== "read";
  const reading = kind !== "question" && !uiStimulus;
  const counts = countTiers(answers);
  const skipped = counts.skipped;
  const started = session ? Date.parse(session.startedAt) : NaN;
  const spentMs = session?.activeMs ?? (wrapAt ?? openedAt) - started;
  const minutes = Number.isFinite(spentMs) ? Math.max(1, Math.round(Math.min(spentMs, 90 * 60000) / 60000)) : 0;
  const stepKey = `${step}-${kind === "question" ? (tier == null ? "b" : "a") : ""}`;
  const offerReflection = kind === "wrapup" && live && !!reflectionHref;

  let body: ReactNode;
  if (kind === "intro") {
    body = intro(true);
  } else if (kind === "stimulus" && ex.stimulusKind === "pictures" && pictures.length > 0) {
    body = (
      <>
        <h1 ref={headingRef} tabIndex={-1} className="cvp-heading">
          <span className="t-over t-accent cvp-over">{t("player.showPicture")}</span>
          <span className="t-title cvp-title" lang={lang}>
            {ex.title}
          </span>
        </h1>
        <PictureCarousel
          pictures={pictures}
          descriptions={picText.panels}
          general={picText.general}
          index={Math.min(picIndex, pictures.length - 1)}
          onIndex={setPicIndex}
          onOpen={openViewer}
          lang={lang}
        />
      </>
    );
  } else if (kind === "stimulus" && ex.stimulusKind === "parent") {
    body = (
      <>
        <h1 ref={headingRef} tabIndex={-1} className="cvp-heading">
          <span className="t-over t-accent cvp-over">{t("player.forParent")}</span>
          <span className="t-title cvp-title" lang={lang}>
            {ex.title}
          </span>
        </h1>
        <Note>
          <RichText text={ex.stimulus} labels className="cvp-parent" lang={lang} />
        </Note>
      </>
    );
  } else if (kind === "stimulus") {
    body = (
      <>
        <h1 ref={headingRef} tabIndex={-1} className="cvp-heading">
          <span className="t-over t-accent cvp-over">{t("player.readAloud")}</span>
          <span className="t-read-title cvp-read-title" lang={lang}>
            {ex.title}
          </span>
        </h1>
        <RichText text={ex.stimulus} className="t-read cvp-read" lang={lang} />
      </>
    );
  } else if (kind === "question" && question) {
    body = (
      <QuestionStep
        question={question}
        contentLang={ex.lang}
        lang={lang}
        tier={tier}
        example={example}
        onChoose={choose}
        onExample={(i) => actions.setExample(qIndex, i)}
        onShowAll={() => setSheetOpen(true)}
        onSkip={() => goTo(step + 1)}
        headingRef={headingRef}
        pictures={ex.stimulusKind === "pictures" ? stimulusRef : undefined}
        reference={ex.stimulusKind !== "pictures" ? stimulusRef : undefined}
      />
    );
  } else {
    body = (
      <>
        <h1 ref={headingRef} tabIndex={-1} className="cvp-heading">
          <span className="t-over t-accent cvp-over">{t("player.sayToChild")}</span>
        </h1>
        <p className="t-say cvp-wrap" lang={lang}>
          {quote(ex.lang, ex.wrapup)}
        </p>
        <section className="cvp-summary" aria-labelledby="cvp-summary-title">
          <div className="cvp-summary__head">
            <h2 id="cvp-summary-title" className="t-section">
              {t("player.summaryTitle")}
            </h2>
            <p className="t-foot t-soft ds-num">
              {t("count.questions", { n: qCount })}
              {minutes > 0 && minutes <= 120 && `${t("common.separator")}${t("common.minutes", { n: minutes })}`}
            </p>
          </div>
          <TierCounts counts={counts} />
          {skipped > 0 && (
            <p className="t-foot t-soft cvp-summary__skipped ds-num">{t("player.skipped", { n: skipped })}</p>
          )}
          <p className="t-foot t-soft cvp-summary__note">
            {mode === "preview" ? tp("preview.summaryNote") : t("player.summaryNote")}
          </p>
        </section>
        {live && hasTherapist && (
          <Group className="cvp-note">
            <Disclosure title={tp("note.title")} level={2} body="plain">
              <TextArea
                label={tp("note.label")}
                hideLabel
                hint={tp("note.hint")}
                value={note}
                maxLength={2000}
                onChange={(e) => setNote(e.target.value)}
                fieldClassName="cvp-note__field"
              />
            </Disclosure>
          </Group>
        )}
        {offerReflection && (
          <Button variant="text" className="cvp-reflect" onClick={() => void save(reflectionHref)} disabled={saving}>
            {t("player.reflectNext")}
          </Button>
        )}
      </>
    );
  }

  // short steps on desktop: the dock follows the content instead of sitting far below it (§9)
  const inlineDock = kind === "intro" || kind === "wrapup" || (kind === "question" && tier != null);
  return (
    <div
      className={[
        "l-screen",
        "cvp",
        `cvp--${kind}`,
        uiStimulus && "cvp--stimulus-ui",
        primary && inlineDock && "cvp--inline-dock",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <PlayerTopBar
        stepName={stepName}
        current={step + 1}
        total={total}
        onClose={requestClose}
        closeLabel={mode === "preview" ? tp("preview.close") : undefined}
      />
      <main
        id="main"
        className={[
          "cvp-body",
          "l-column",
          "l-column--player",
          reading && "l-column--read",
          kind === "question" && tier == null && "cvp-body--choose",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <div key={stepKey} className="cvp-step">
          {body}
        </div>
      </main>

      {primary && (
        <BottomDock width="player" inlineOnDesktop={inlineDock}>
          {kind === "wrapup" && saveError && (
            <p className="t-foot cvp-save-error" role="alert">
              <Icon name="info" size={16} />
              <span>{tp(saveError === "invalid" ? "saveError.invalid" : "saveError.unknown")}</span>
            </p>
          )}
          <div className={step > 0 ? "cvp-dock" : "cvp-dock cvp-dock--single"}>
            {step > 0 && (
              <IconButton
                icon="chevron-left"
                label={t("player.back")}
                className="cvp-dock__back"
                onClick={goBack}
                disabled={saving}
              />
            )}
            <Button onClick={primary.run} aria-keyshortcuts="Enter" busy={saving}>
              {saving ? tp("saving") : primary.label}
            </Button>
          </div>
        </BottomDock>
      )}

      <p ref={liveRef} className="visually-hidden" role="status" aria-live="polite" aria-atomic="true" />

      {question && (
        <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title={t("player.allAnswers")}>
          <AllAnswers
            question={question}
            contentLang={ex.lang}
            lang={lang}
            canUse={tier != null}
            selected={tier != null ? { tier, example } : null}
            onUse={(k, i) => {
              actions.answer(qIndex, k);
              actions.setExample(qIndex, i);
              setSheetOpen(false);
            }}
          />
        </Sheet>
      )}

      {(ex.stimulusKind === "read" || ex.stimulusKind === "parent") && kind === "question" && (
        <Sheet open={storyOpen} onClose={() => setStoryOpen(false)} title={ex.title} size="full">
          {ex.stimulusKind === "read" ? (
            <RichText text={ex.stimulus} className="t-read cvp-read cvp-story" lang={lang} />
          ) : (
            <>
              <p className="t-over t-accent cvp-story__over">{t("player.forParent")}</p>
              <Note>
                <RichText text={ex.stimulus} labels className="cvp-parent" lang={lang} />
              </Note>
            </>
          )}
        </Sheet>
      )}

      {pictures.length > 0 && (kind === "question" || kind === "stimulus") && (
        <PictureViewer
          open={viewer.open}
          pictures={pictures}
          index={Math.min(viewer.index, pictures.length - 1)}
          onIndex={onViewerIndex}
          onClose={() => setViewer((v) => ({ ...v, open: false }))}
          lang={lang}
        />
      )}

      <ConfirmDialog
        open={exitOpen}
        title={t("player.exit.title")}
        body={live ? t("player.exit.body") : tp("preview.exitBody")}
        primary="cancel"
        cancelLabel={t("player.exit.cancel")}
        confirmLabel={t("player.exit.confirm")}
        onCancel={() => setExitOpen(false)}
        onConfirm={() => {
          setExitOpen(false);
          leave(closeHref, !live);
        }}
        extra={
          live
            ? {
                label: t("player.exit.discard"),
                onClick: () => {
                  setExitOpen(false);
                  leave(closeHref, true);
                },
              }
            : undefined
        }
      />
    </div>
  );
}
