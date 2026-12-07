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
  Button,
  ConfirmDialog,
  Disclosure,
  Group,
  Note,
  PlayerSkeleton,
  Sheet,
  TextArea,
  isModalOpen,
  useIsClient,
} from "@/components/ds";
import { Cover, V2Icon, V2Screen, areaClass } from "@/components/v2";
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
import { QuestionStep } from "./QuestionStep";
import type { ReviewQuery } from "./review";
import { haptic, keepAwake } from "@/lib/native/bridge";
import { RichText } from "./RichText";
import { pictureOfQuestion, prepareOf, quote, splitDialogue, splitPictureText, stimulusKey } from "./text";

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

  const [storyOpen, setStoryOpen] = useState(false);
  const [exitOpen, setExitOpen] = useState(review?.exitDialog ?? false);
  // full-bleed picture viewer, opened from the stimulus carousel or the question strip
  const [viewer, setViewer] = useState({ open: false, index: 0 });
  const [picIndex, setPicIndex] = useState(0);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<SaveError | null>(null);
  /** the conversation is saved: the done screen replaces the player (the answers, kept for its tally) */
  const [done, setDone] = useState<{ answers: (Tier | null)[]; at: number } | null>(null);

  /** the question that explains the three marks: the first one shown in this session (a resumed draft included) */
  const [legendAt, setLegendAt] = useState<number | null>(null);
  if (kind === "question" && legendAt === null) setLegendAt(qIndex);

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
    // a tapped control must not keep focus / hover into the next screen
    if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) document.activeElement.blur();
    setStoryOpen(false);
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

  const goBack = () => {
    if (step > 0) goTo(step - 1);
    else requestClose();
  };

  /** tap a model answer: choose / switch to it; the chosen one again clears the choice */
  const pick = (k: Tier, i: ExampleIndex) => {
    if (qIndex < 0) return;
    haptic();
    if (tier === k && example === i) actions.pick(qIndex, null);
    else actions.pick(qIndex, k, i);
  };

  /** the child said something else: no answer recorded, on to the next question */
  const skip = () => {
    if (qIndex >= 0) actions.pick(qIndex, null);
    goTo(step + 1);
  };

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

  const primary: { label: string; run: () => void; disabled?: boolean } =
    kind === "intro"
      ? { label: t("player.next"), run: () => goTo(1) }
      : kind === "stimulus"
        ? { label: t("player.toQuestions"), run: () => goTo(2) }
        : kind === "question"
          ? {
              label: qIndex === qCount - 1 ? tp("finish") : tp("nextQuestion"),
              run: () => goTo(step + 1),
              disabled: tier == null, // before a tier is chosen the button is off
            }
          : { label: saveError ? tp("retry") : t("player.done"), run: () => void save() };

  /* ---------------------------------------------------------------- on every step change: top, focus, announce */
  const ready = hydrated && !!session && !conflict;
  const firstStep = useRef(true);
  const onStepChange = useEffectEvent(() => {
    if (!ready) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    document.querySelector<HTMLElement>(".cvp-col")?.scrollTo({ top: 0, behavior: "instant" });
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
  const sayLine = question && tier ? pickableAnswers(question).find((a) => a.tier === tier && a.example === example)?.answer.next : undefined;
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
      if (el?.closest('.cvp-pics')) return;
      e.preventDefault();
      goBack();
    } else if (
      kind === "question" &&
      /^[1-6]$/.test(e.key) &&
      el?.closest(".cvp-ans") // WCAG 2.1.4: digits act only while focus is in the answers list
    ) {
      e.preventDefault();
      const i = Number(e.key) - 1;
      const rows = document.querySelectorAll<HTMLElement>(".cvp-ans__row");
      rows[i]?.click();
      // keyboard focus follows the tapped row, otherwise Enter would re-activate the stale one
      rows[i]?.focus({ preventScroll: true });
    } else if (e.key === "Enter" && !primary.disabled) {
      // Enter on a control activates that control; elsewhere it is the dock button
      // (an already-selected tier / example radio has nothing left to activate, so there
      // Enter moves on: "1/2/3, Enter" works without leaving the keyboard)
      const onChecked = !!el?.closest('.cvp-ans__row[aria-checked="true"]');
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
  /** "Zobraziť príbeh" / "Zobraziť zadanie" during the questions of story and parent exercises (no picture pane there) */
  const reference =
    kind === "question" && ex.stimulusKind !== "pictures" ? (
      <Button
        variant="secondary"
        size="compact"
        icon={ex.stimulusKind === "read" ? "book-open" : "info"}
        className="cvp-q__refbtn"
        onClick={() => setStoryOpen(true)}
        aria-haspopup="dialog"
      >
        {t(ex.stimulusKind === "read" ? "player.showStory" : "player.showInstructions")}
      </Button>
    ) : undefined;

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
      <h1 ref={withRef ? headingRef : undefined} tabIndex={-1} className="cvp-heading">
        <span className="v2-d-m cvp-title" lang={lang}>
          {ex.title}
        </span>
      </h1>
      {prepare && (
        <Note className="cvp-prepare">
          <RichText text={prepare} labels lang={lang} />
        </Note>
      )}
      <p className="cvp-eyebrow">
        <V2Icon name="speaker" size="xs" />
        {t("player.sayToChild")}
      </p>
      <RichText text={ex.setup} className="v2-read cvp-read" lang={lang} />
    </>
  );

  /* Trust rule §0.5: the child sees only the exercise's own picture. The intro and the reading steps have no
     picture pane (no area art, no cover); the only static art is the wrap-up sphere. */

  /* ---------------------------------------------------------------- not ready yet (SSR, hydration, draft init) */
  if (!hydrated || (!session && !conflict)) return <PlayerSkeleton />;

  const closeLabel = mode === "preview" ? tp("preview.close") : t("player.close");

  /* ---------------------------------------------------------------- conflict: another exercise in progress */
  if (conflict) {
    const startHere = () => actions.start(ex.slug, qCount);
    return (
      <V2Screen className="cvp-screen">
        <div className={`cvp cvp--intro cvp--conflict cvp--solo ${areaClass(ex.area)}`}>
          {/* the exercise the parent asked for, inert behind the question */}
          <div className="cvp-backdrop" inert aria-hidden="true">
            <PlayerTop
              title={ex.title}
              area={ex.area}
              stepName={t("player.intro")}
              questions={qCount}
              position={0}
              onClose={() => {}}
              closeLabel={closeLabel}
            />
            <div className="cvp-stage">
              <main className="cvp-col">
                <div className="cvp-step">{intro(false)}</div>
              </main>
            </div>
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
      </V2Screen>
    );
  }

  /* ---------------------------------------------------------------- saved: the done screen */
  if (done) {
    return (
      <DoneScreen
        title={ex.title}
        lang={lang}
        area={ex.area}
        answers={done.answers}
        at={done.at}
        closeHref={closeHref}
        answersHref={`/app/progress?open=${ex.slug}`}
        reflectionHref={reflectionHref}
      />
    );
  }

  /* ---------------------------------------------------------------- render */
  // the wrap-up names what was talked through, never how it went (no tallies, minutes or skips: trust rules)
  const answered = answers.filter((a) => a != null).length;
  const position = kind === "question" ? qIndex + 1 : kind === "wrapup" ? qCount + 1 : 0;

  let pane: ReactNode = null;
  let body: ReactNode;
  if (kind === "intro") {
    body = intro(true);
  } else if (kind === "stimulus" && ex.stimulusKind === "pictures" && pictures.length > 0) {
    const at = Math.min(picIndex, pictures.length - 1);
    pane = (
      <PictureCarousel pictures={pictures} index={at} onIndex={setPicIndex} onOpen={openViewer} lang={lang} />
    );
    // no "Ukážte dieťaťu obrázok" eyebrow: the picture's own caption already says "· ukážte dieťaťu"
    body = (
      <>
        <h1 ref={headingRef} tabIndex={-1} className="cvp-heading">
          <span className="v2-d-m cvp-title" lang={lang}>
            {ex.title}
          </span>
        </h1>
        <PictureDescription text={picText.panels[at] ?? picText.panels[0] ?? ""} general={picText.general} lang={lang} />
      </>
    );
  } else if (kind === "stimulus" && ex.stimulusKind === "parent") {
    body = (
      <>
        <h1 ref={headingRef} tabIndex={-1} className="cvp-heading">
          <span className="cvp-eyebrow">{t("player.forParent")}</span>
          <span className="v2-d-m cvp-title" lang={lang}>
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
          <span className="cvp-eyebrow">
            <V2Icon name="speaker" size="xs" />
            {t("player.readAloud")}
          </span>
          <span className="v2-d-m cvp-title" lang={lang}>
            {ex.title}
          </span>
        </h1>
        <RichText text={splitDialogue(ex.stimulus)} className="v2-read cvp-read cvp-story-text" lang={lang} />
      </>
    );
  } else if (kind === "question" && question) {
    if (ex.stimulusKind === "pictures" && pictures.length > 0) {
      pane = <QuestionPicture key={qIndex} pictures={pictures} current={qPicture} onOpen={openViewer} lang={lang} />;
    }
    body = (
      <QuestionStep
        key={qIndex}
        question={question}
        contentLang={ex.lang}
        lang={lang}
        tier={tier}
        example={example}
        onPick={pick}
        onSkip={skip}
        headingRef={headingRef}
        reference={reference}
        first={qIndex === (legendAt ?? qIndex)}
      />
    );
  } else {
    // wrap-up: the conversation's own cover (the same plain area tile as on its card), never during questions
    pane = (
      <div className="cvp-pics cvp-pics--art">
        <div className="cvp-frame">
          <div className="cvp-art cvp-art--cover">
            <Cover n={ex.n} area={ex.area} />
          </div>
        </div>
      </div>
    );
    body = (
      <>
        <h1 ref={headingRef} tabIndex={-1} className="cvp-heading">
          <span className="v2-d-m cvp-title">
            {answered > 0 ? tp("wrapTitle", { n: answered }) : tp("wrapTitleNone")}
          </span>
        </h1>
        <section className="cvp-say cvp-say--wrap" aria-label={t("player.sayToChild")}>
          <div className="cvp-say__head">
            <p className="cvp-say__kicker">
              <V2Icon name="qbubble" size="xs" />
              {t("player.sayToChild")}
            </p>
          </div>
          <p className="v2-read v2-read--lg cvp-say__text" lang={lang}>
            {quote(ex.lang, ex.wrapup)}
          </p>
        </section>
        {mode === "preview" && <p className="v2-cap cvp-wrap__note">{tp("preview.summaryNote")}</p>}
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
      </>
    );
  }

  return (
    <V2Screen className="cvp-screen">
      <div
        className={["cvp", `cvp--${kind}`, pane ? "cvp--pane" : "cvp--solo", areaClass(ex.area)].join(" ")}
      >
        <PlayerTop
          title={ex.title}
          area={ex.area}
          stepName={stepName}
          questions={qCount}
          position={position}
          onClose={requestClose}
          closeLabel={closeLabel}
        />
        <div className="cvp-stage">
          {pane && (
            <aside className="cvp-pane" aria-label={t("player.pictures")}>
              {pane}
            </aside>
          )}
          <main id="main" className="cvp-col">
            <div key={step} className="cvp-step">
              {body}
            </div>

            <div className="cvp-dockwrap">
              {kind === "wrapup" && saveError && (
                <p className="v2-cap cvp-save-error" role="alert">
                  <V2Icon name="info" size="s" />
                  <span>{tp(saveError === "invalid" ? "saveError.invalid" : "saveError.unknown")}</span>
                </p>
              )}
              <div className={step > 0 ? "cvp-dock" : "cvp-dock cvp-dock--single"}>
                {step > 0 && (
                  <Button
                    variant="secondary"
                    icon="chevron-left"
                    className="cvp-dock__back"
                    onClick={goBack}
                    disabled={saving}
                    aria-keyshortcuts="ArrowLeft"
                  >
                    {t("player.back")}
                  </Button>
                )}
                <Button
                  onClick={primary.run}
                  disabled={primary.disabled}
                  aria-keyshortcuts={primary.disabled ? undefined : "Enter"}
                  busy={saving}
                >
                  {saving ? tp("saving") : primary.label}
                  {!saving && kind !== "wrapup" && <V2Icon name="arrowR" size="s" />}
                </Button>
              </div>
            </div>
          </main>
        </div>

        <p ref={liveRef} className="visually-hidden" role="status" aria-live="polite" aria-atomic="true" />

        {(ex.stimulusKind === "read" || ex.stimulusKind === "parent") && kind === "question" && (
          <Sheet open={storyOpen} onClose={() => setStoryOpen(false)} title={ex.title} size="full">
            {ex.stimulusKind === "read" ? (
              <RichText text={splitDialogue(ex.stimulus)} className="v2-read cvp-read cvp-story cvp-story-text" lang={lang} />
            ) : (
              <>
                <p className="cvp-eyebrow cvp-story__over">{t("player.forParent")}</p>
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
          title={wrapDone ? t("player.exit.doneTitle") : t("player.exit.title")}
          body={wrapDone ? t("player.exit.doneBody") : live ? t("player.exit.body") : tp("preview.exitBody")}
          primary={wrapDone ? "confirm" : "cancel"}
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
    </V2Screen>
  );
}
