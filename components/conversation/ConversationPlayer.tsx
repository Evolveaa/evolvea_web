"use client";

import "@/styles/ios.css";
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
import { flushSync } from "react-dom";
import { isModalOpen, useIsClient } from "@/components/ds/useModal";
import { ApAlert, ApSheet } from "@/components/ios/Overlays";
import { AreaSquare, Ic } from "@/components/ios/ui";
import { completeConversationSessionAction } from "@/lib/conversation/actions";
import {
  PREVIEW_SCOPE,
  draftActions,
  getConversationDraft,
  hasDraftProgress,
  useConversationDraft,
  type ConversationDraft,
} from "@/lib/conversation/draft";
import { pickableAnswers, type ExampleIndex } from "@/lib/conversation/session";
import type { ConversationExercise, Tier } from "@/lib/conversation/types";
import { DoneScreen } from "./DoneScreen";
import { PictureCarousel, PictureDescription, PictureViewer, QuestionPicture } from "./Pictures";
import { PlayerTop } from "./PlayerTop";
import { LONG_SAY, QuestionStep, type QuestionPhase } from "./QuestionStep";
import { reducedMotion } from "@/components/ds/useModal";
import type { ReviewQuery } from "./review";
import { haptic, keepAwake } from "@/lib/native/bridge";
import { RichText } from "./RichText";
import { nbspShort, pictureOfQuestion, quote, splitDialogue, splitGuide, splitPictureText } from "./text";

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
  /** `?restart=1`: discard the draft of this exercise and start over */
  restart?: boolean;
  /** review helpers (preview / development only, see review.ts) */
  review?: ReviewQuery | null;
  /** live only: offer "Ešte 5 minút? Krátke zamyslenie" on the done screen (the reflection's play URL) */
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

type Kind = "story" | "question" | "wrapup";
type SaveError = "unknown" | "invalid";

function PlayerFor({
  exercise: ex,
  mode,
  childId,
  planItemId = null,
  closeHref,
  backHref,
  restart = false,
  review = null,
  reflectionHref = null,
  titles,
}: ConversationPlayerProps) {
  const t = useTranslations("ev");
  const tp = useTranslations("evPlayer");
  const ti = useTranslations("evV2.ios");
  const td = useTranslations("evV2.detail");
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
  /* steps 0 (intro) and 1 (stimulus) are ONE screen now; a draft saved on step 1 resumes on it */
  const kind: Kind = step <= 1 ? "story" : qIndex >= 0 ? "question" : "wrapup";
  const question = qIndex >= 0 ? ex.questions[qIndex] : null;
  // one entry per question, whatever the stored draft holds (content may have changed since)
  const answers = useMemo(
    () => Array.from({ length: qCount }, (_, i): Tier | null => session?.answers[i] ?? null),
    [session?.answers, qCount],
  );
  const tier: Tier | null = qIndex >= 0 ? answers[qIndex] : null;
  const isOther = qIndex >= 0 && tier == null && !!session?.others?.includes(qIndex);
  const example: ExampleIndex = qIndex >= 0 ? (session?.examples[qIndex] ?? 0) : 0;

  /** the question whose answer the parent has already heard: only then do the six model answers show */
  const [heard, setHeard] = useState(-1);
  const answered = tier != null || isOther;
  const phase: QuestionPhase = heard === qIndex || answered ? "listen" : "ask";
  const [storyOpen, setStoryOpen] = useState(false);
  const [exitOpen, setExitOpen] = useState(review?.exitDialog ?? false);
  // full-bleed picture viewer, opened from the stimulus carousel or the question strip
  const [viewer, setViewer] = useState({ open: false, index: 0 });
  const [picIndex, setPicIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<SaveError | null>(null);
  /** the conversation is saved: the done screen replaces the player (the answers, kept for its tally) */
  const [done, setDone] = useState<{ answers: (Tier | null)[]; at: number } | null>(null);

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
    if (blocked || typeof navigator === "undefined") return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    let native = false;
    let cleanedUp = false;
    // inside the native shell the KeepAwake plugin is reliable (WKWebView's Wake Lock is not, before iOS 18.4)
    const nativeReady = keepAwake(true).then((ok) => {
      native = ok;
      if (ok && cleanedUp) void keepAwake(false);
      return ok;
    });
    // a full navigation / reload (e.g. the offline page) never runs the cleanup: release the native lock on pagehide too
    const onHide = () => {
      if (native) void keepAwake(false);
    };
    window.addEventListener("pagehide", onHide);
    if (!("wakeLock" in navigator)) {
      return () => {
        cleanedUp = true;
        if (native) void keepAwake(false);
        window.removeEventListener("pagehide", onHide);
      };
    }
    const acquire = async () => {
      if ((await nativeReady) || cancelled) return;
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
      cleanedUp = true;
      if (native) void keepAwake(false);
      window.removeEventListener("pagehide", onHide);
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
    kind === "story" ? ex.title : kind === "question" ? t("player.questionOf", { n: qIndex + 1, total: qCount }) : ti("wrapTitle");

  /* ---------------------------------------------------------------- navigation */
  const goTo = (n: number) => {
    const next = Math.max(0, Math.min(total - 1, n));
    // a tapped control must not keep focus / hover into the next screen
    if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) document.activeElement.blur();
    setStoryOpen(false);
    setHeard(-1);
    setViewer((v) => (v.open ? { ...v, open: false } : v));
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

  /** every question answered: ✕ offers to save the conversation as done instead of parking it as a draft */
  const wrapDone = live && kind === "wrapup";

  const requestClose = () => {
    if (leaving) return;
    const s = getConversationDraft(scope);
    const mine = s && s.slug === ex.slug ? s : null;
    if (!hasDraftProgress(mine)) leave(closeHref, !!mine);
    else setExitOpen(true);
  };

  /** ask ⇄ listen: the question shrinks in place and the answers come up under it */
  const setPhase = (index: number) => {
    haptic();
    const apply = () => flushSync(() => setHeard(index));
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (doc.startViewTransition && !reducedMotion()) doc.startViewTransition(apply);
    else apply();
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const goBack = () => {
    if (kind === "question" && phase === "listen" && !answered) setPhase(-1);
    else if (step > 2) goTo(step - 1);
    else if (step === 2) goTo(0);
    else requestClose();
  };

  /** tap a model answer: choose / switch to it; the chosen one again clears the choice */
  const pick = (k: Tier, i: ExampleIndex) => {
    if (qIndex < 0) return;
    haptic();
    if (tier === k && example === i) actions.pick(qIndex, null);
    else actions.pick(qIndex, k, i);
  };

  /** "Niečo iné": no tier is recorded (the saved record says "Iná odpoveď"), but the question counts as answered; again clears it */
  const pickOther = () => {
    if (qIndex < 0) return;
    haptic();
    actions.other(qIndex, !isOther);
  };

  // no deps on purpose: the router commit after the save writes its own URL back, and a reload would reopen the intro
  useEffect(() => {
    if (done && !window.location.search.includes("done=1")) window.history.replaceState(window.history.state, "", `${pathname}?done=1`);
  });

  /** save the finished conversation (live): the done screen follows; a preview just closes */
  const save = async () => {
    if (leaving || saving || !session) return;
    if (!live || !childId) {
      leave(closeHref, true);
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
        planItemId,
      });
    } catch {
      result = { ok: false, error: "unknown" };
    }
    if (result.ok) {
      setLeaving(true);
      setFrozen(session);
      actions.discard();
      setDone({ answers: [...answers], at: Date.now() });
      // the done screen is not the start of a fresh run: a reload or "back" onto this entry must not reopen the intro
      window.history.replaceState(window.history.state, "", `${pathname}?done=1`);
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

  const primary: { label: string; run: () => void; hidden?: boolean } =
    kind === "story"
      ? { label: t("player.toQuestions"), run: () => goTo(2) }
      : kind === "question"
        ? phase === "ask"
          ? { label: tp("heard"), run: () => setPhase(qIndex) }
          : { label: qIndex === qCount - 1 ? t("player.toWrapUp") : tp("nextQuestion"), run: () => goTo(step + 1), hidden: !answered }
        : { label: saveError ? tp("retry") : tp("finish"), run: () => void save() };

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

  /* tier chosen / switched or example swapped: announce the new "Povedzte" line */
  const sayLine = question && tier ? pickableAnswers(question).find((a) => a.tier === tier && a.example === example)?.answer.next : isOther ? t("player.otherFollowUp") : undefined;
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
      if (el?.closest(".ap-pics")) return;
      e.preventDefault();
      goBack();
    } else if (
      kind === "question" &&
      /^[1-7]$/.test(e.key) &&
      el?.closest(".ap-ans") // WCAG 2.1.4: digits act only while focus is in the answers list
    ) {
      e.preventDefault();
      const i = Number(e.key) - 1;
      const rows = document.querySelectorAll<HTMLElement>(".ap-answer");
      rows[i]?.click();
      // keyboard focus follows the tapped row, otherwise Enter would re-activate the stale one
      rows[i]?.focus({ preventScroll: true });
    } else if (e.key === "Enter" && !primary.hidden) {
      // Enter on a control activates that control; elsewhere it is the dock button
      // (an already-selected tier / example radio has nothing left to activate, so there
      // Enter moves on: "1/2/3, Enter" works without leaving the keyboard)
      const onChecked = !!el?.closest('.ap-answer[aria-checked="true"]');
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
    if (kind === "story") setPicIndex(i); // the carousel follows the viewer
  };
  // the picture the question talks about ("na druhom obrázku" → 2), never just the last one swiped
  const qPicture = question && pictures.length > 1 ? pictureOfQuestion(question.text, pictures.length) : 0;
  const hasPictures = ex.stimulusKind === "pictures" && pictures.length > 0;

  /* the parent's guide: rules for the parent, and the story inside it (if any) under its own "read aloud" label */
  const guide =
    ex.stimulusKind === "parent"
      ? splitGuide(ex.stimulus).map((x, i) => (
          <div key={i} className="ap-guide">
            <p className="ap-read-k">
              {x.aloud && <Ic.speaker size={14} />}
              {t(x.aloud ? "player.readAloud" : "player.forParent")}
            </p>
            {x.aloud ? (
              <RichText text={splitDialogue(x.text)} className="ap-read" lang={lang} />
            ) : (
              <RichText text={x.text} labels className="ap-read ap-read--parent" lang={lang} />
            )}
          </div>
        ))
      : null;

  /* ---------------------------------------------------------------- the story screen: setup + stimulus in one */
  const story = (withRef: boolean) => {
    const at = hasPictures ? Math.min(picIndex, pictures.length - 1) : 0;
    return (
      <>
        {mode === "preview" && <p className="ap-note">{tp("preview.note")}</p>}
        {lang && <p className="ap-note">{tp("contentLangNote")}</p>}
        <h1 ref={withRef ? headingRef : undefined} tabIndex={-1} className="ap-title1" lang={lang} style={{ outline: "none" }}>
          {nbspShort(ex.title)}
        </h1>
        <section className={`ap-say ap-say--small`} style={{ marginTop: 18 }} aria-label={ti("sayFirst")}>
          <p className="ap-say__k">
            <Ic.quote size={14} />
            {ti("sayFirst")}
          </p>
          <RichText text={ex.setup} className="ap-say__t" lang={lang} />
        </section>
        {hasPictures ? (
          <>
            <p className="ap-read-k">{ti("showToChild")}</p>
            <PictureCarousel pictures={pictures} index={at} onIndex={setPicIndex} onOpen={openViewer} lang={lang} />
            <PictureDescription text={picText.panels[at] ?? picText.panels[0] ?? ""} general={picText.general} lang={lang} />
          </>
        ) : ex.stimulusKind === "parent" ? (
          guide
        ) : (
          <>
            <p className="ap-read-k">
              <Ic.speaker size={14} />
              {t("player.readAloud")}
            </p>
            <RichText text={splitDialogue(ex.stimulus)} className="ap-read" lang={lang} />
          </>
        )}
      </>
    );
  };

  /* ---------------------------------------------------------------- not ready yet (SSR, hydration, draft init) */
  if (!hydrated || (!session && !conflict)) {
    return (
      <div className="ap" aria-busy="true" style={{ minHeight: "100dvh" }}>
        <header className="ap-ptop">
          <div className="ap-ptop__in">
            <span className="ap-circle">
              <Ic.x size={13} />
            </span>
          </div>
        </header>
      </div>
    );
  }

  const closeLabel = mode === "preview" ? tp("preview.close") : t("player.close");

  /* ---------------------------------------------------------------- conflict: another exercise in progress */
  if (conflict) {
    const startHere = () => actions.start(ex.slug, qCount);
    return (
      <div className="ap" style={{ minHeight: "100dvh" }}>
        <div className="ap-page" style={{ paddingTop: "calc(var(--safe-top) + 24px)" }}>
          <AreaSquare area={ex.area} size={60} />
          <h1 className="ap-large" style={{ marginTop: 14 }} lang={lang}>
            {nbspShort(ex.title)}
          </h1>
        </div>
        <ApAlert
          open
          title={
            <span ref={conflictTitleRef} tabIndex={-1} style={{ outline: "none" }}>
              {t("player.other.title")}
            </span>
          }
          body={
            titles?.[conflict.slug]
              ? t("player.other.body", { title: titles[conflict.slug] })
              : tp("otherBody")
          }
          confirmLabel={t("player.other.keep")}
          cancelLabel={td("dialog.back")}
          onConfirm={() => leave(`/app/play/${conflict.slug}`)}
          onCancel={() => leave(backHref ?? closeHref)}
          extra={{ label: t("player.other.discard"), onClick: startHere }}
        />
      </div>
    );
  }

  /* ---------------------------------------------------------------- saved: the done screen */
  if (done) {
    return (
      <DoneScreen
        title={ex.title}
        lang={lang}
        n={ex.n}
        takeaway={ex.takeaway}
        contentLang={ex.lang}
        closeHref={closeHref}
        answersHref={`/app/progress?open=${ex.slug}`}
        reflectionHref={reflectionHref}
      />
    );
  }

  /* ---------------------------------------------------------------- render */
  const position = kind === "question" ? qIndex + 1 : kind === "wrapup" ? qCount : 0;

  let body: ReactNode;
  if (kind === "story") {
    body = story(true);
  } else if (kind === "question" && question) {
    body = (
      <QuestionStep
        key={qIndex}
        phase={phase}
        question={question}
        position={stepName}
        contentLang={ex.lang}
        lang={lang}
        tier={tier}
        example={example}
        onPick={pick}
        other={isOther}
        onOther={pickOther}
        headingRef={headingRef}
        picture={hasPictures ? <QuestionPicture key={qIndex} pictures={pictures} current={qPicture} onOpen={openViewer} lang={lang} /> : undefined}
      />
    );
  } else {
    // wrap-up: the line to say at the end, never how it went (no tallies, minutes or skips: trust rules)
    body = (
      <>
        <h1 ref={headingRef} tabIndex={-1} className="ap-q" style={{ outline: "none" }}>
          {ti("wrapTitle")}
        </h1>
        <section className={`ap-say${ex.wrapup.length > LONG_SAY ? " ap-say--long" : ""}`} style={{ marginTop: 18 }} aria-label={t("player.sayToChild")}>
          <p className="ap-say__k">
            <Ic.quote size={14} />
            {t("player.sayNext")}
          </p>
          <p className="ap-say__t ap-say__t--m" lang={lang}>
            {quote(ex.lang, ex.wrapup)}
          </p>
        </section>
        {mode === "preview" && <p className="ap-gf">{tp("preview.summaryNote")}</p>}
      </>
    );
  }

  /* the story / the pictures again, from the top bar of a question */
  const aside =
    kind === "question" ? (
      hasPictures ? undefined : (
        <button
          type="button"
          className="ap-circle ap-circle--acc"
          aria-label={t(ex.stimulusKind === "read" ? "player.showStory" : "player.showInstructions")}
          onClick={() => setStoryOpen(true)}
          aria-haspopup="dialog"
        >
          <Ic.book size={17} />
        </button>
      )
    ) : undefined;

  return (
    <div className="ap">
      <PlayerTop onClose={requestClose} closeLabel={closeLabel} questions={kind === "story" ? 0 : qCount} position={position} aside={aside} title={kind === "story" ? ex.title : undefined} titleLang={lang} />
      <main id="main" className="ap-page ap-page--bar" style={{ paddingTop: 10 }}>
        <div key={step <= 1 ? 0 : step} className="ap-fade">
          {body}
        </div>
      </main>

      <div className="ap-toolbar">
        <div className="ap-toolbar__in">
          {kind === "wrapup" && saveError && (
            <p className="ap-err" role="alert">
              {tp(saveError === "invalid" ? "saveError.invalid" : "saveError.unknown")}
            </p>
          )}
          {kind === "question" && phase === "ask" && <p className="ap-toolbar__wait">{tp("wait")}</p>}
          <div className="ap-btns">
            {step > 0 && (
              <button type="button" className="ap-btn ap-btn--grey ap-btn--round" onClick={saving ? undefined : goBack} aria-keyshortcuts="ArrowLeft" aria-label={t("player.back")}>
                <Ic.chevL />
              </button>
            )}
            {primary.hidden ? (
              /* no dead grey button: the next thing to tap is an answer above */
              <p className="ap-toolbar__hint">{tp("pickToolbar")}</p>
            ) : (
              <button type="button" className="ap-btn ap-btn--grow" onClick={saving ? undefined : primary.run} aria-keyshortcuts="Enter" aria-busy={saving || undefined}>
                {saving && <span className="ap-spin" aria-hidden="true" />}
                {saving ? tp("saving") : primary.label}
              </button>
            )}
          </div>
        </div>
      </div>

      <p ref={liveRef} className="ap-vh" role="status" aria-live="polite" aria-atomic="true" />

      {(ex.stimulusKind === "read" || ex.stimulusKind === "parent") && kind === "question" && (
        <ApSheet open={storyOpen} onClose={() => setStoryOpen(false)} title={<span lang={lang}>{ex.title}</span>}>
          {ex.stimulusKind === "read" ? (
            <RichText text={splitDialogue(ex.stimulus)} className="ap-read" lang={lang} />
          ) : (
            guide
          )}
        </ApSheet>
      )}

      {pictures.length > 0 && (kind === "question" || kind === "story") && (
        <PictureViewer
          open={viewer.open}
          pictures={pictures}
          index={Math.min(viewer.index, pictures.length - 1)}
          onIndex={onViewerIndex}
          onClose={() => setViewer((v) => ({ ...v, open: false }))}
          lang={lang}
        />
      )}

      <ApAlert
        open={exitOpen}
        title={wrapDone ? t("player.exit.doneTitle") : t("player.exit.title")}
        body={wrapDone ? undefined : live ? ti("exitMessage") : tp("preview.exitBody")}
        cancelLabel={t("player.exit.cancel")}
        confirmLabel={wrapDone ? t("player.exit.saveDone") : t("player.exit.confirm")}
        onCancel={() => setExitOpen(false)}
        onConfirm={() => {
          setExitOpen(false);
          if (wrapDone) void save();
          else leave(closeHref, !live);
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
