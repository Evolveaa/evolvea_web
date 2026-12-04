"use client";

import { useSyncExternalStore } from "react";
import { isTier, type ExampleIndex, type ExamplePicks } from "./session";
import { isConversationSlug, type Tier } from "./types";

/**
 * Local draft of an unfinished conversation (REDESIGN D11).
 *
 * One draft per scope (= child id), kept in `localStorage` under
 * `evolvea.cv.v1.<childId>`; only finished sessions are written to Supabase.
 * Scope `"preview"` (therapist preview) keeps its draft in memory only.
 *
 * SSR: `useConversationDraft` has a `null` server snapshot, so markup that
 * depends on a draft upgrades after mount without a hydration mismatch.
 */

export interface ConversationDraft {
  slug: string;
  /** ISO time the exercise was started (sent to the save action). */
  startedAt: string;
  /** Player step: 0 intro, 1 stimulus, 2… questions, last = wrap-up. */
  step: number;
  /** One entry per question; null = not answered yet / skipped. */
  answers: (Tier | null)[];
  /** Examples the parent actively picked ("Ktorej odpovedi sa podobala?"), by question index. */
  examples: ExamplePicks;
}

export const PREVIEW_SCOPE = "preview";
const PREFIX = "evolvea.cv.v1.";
const storageKey = (scope: string) => `${PREFIX}${scope}`;
const persisted = (scope: string) => scope !== PREVIEW_SCOPE;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** A stored draft is used only if the player can render it; anything else is dropped. */
function validDraft(v: unknown): ConversationDraft | null {
  if (!isRecord(v)) return null;
  const { slug, startedAt, step, answers, examples } = v;
  if (!isConversationSlug(slug)) return null;
  if (typeof startedAt !== "string" || !Number.isFinite(Date.parse(startedAt))) return null;
  if (typeof step !== "number" || !Number.isInteger(step) || step < 0 || step > 100) return null;
  if (!Array.isArray(answers) || answers.length > 50 || !answers.every((a) => a === null || isTier(a)))
    return null;
  const picks: ExamplePicks = {};
  if (isRecord(examples)) {
    for (const [k, x] of Object.entries(examples)) {
      const i = Number(k);
      if (Number.isInteger(i) && i >= 0 && i < answers.length && answers[i] !== null && (x === 0 || x === 1))
        picks[i] = x;
    }
  }
  return { slug, startedAt, step, answers: answers as (Tier | null)[], examples: picks };
}

/* ---------------------------------------------------------------- store */

/** Current value per scope (stable references for useSyncExternalStore). */
const snapshots = new Map<string, ConversationDraft | null>();
const listeners = new Map<string, Set<() => void>>();

function read(scope: string): ConversationDraft | null {
  if (snapshots.has(scope)) return snapshots.get(scope) ?? null;
  let value: ConversationDraft | null = null;
  if (persisted(scope) && typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(storageKey(scope));
      value = raw ? validDraft(JSON.parse(raw)) : null;
    } catch {
      value = null; // blocked storage or corrupted JSON
    }
  }
  snapshots.set(scope, value);
  return value;
}

function emit(scope: string) {
  listeners.get(scope)?.forEach((l) => l());
}

function write(scope: string, next: ConversationDraft | null) {
  snapshots.set(scope, next);
  if (persisted(scope) && typeof window !== "undefined") {
    try {
      if (next) window.localStorage.setItem(storageKey(scope), JSON.stringify(next));
      else window.localStorage.removeItem(storageKey(scope));
    } catch {
      /* storage full or blocked: keep the draft in memory for this page */
    }
  }
  emit(scope);
}

// Another tab changed a draft: adopt it, so two open tabs do not overwrite each other with stale copies.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === null) {
      // storage cleared
      for (const scope of [...snapshots.keys()]) {
        snapshots.delete(scope);
        emit(scope);
      }
      return;
    }
    if (!e.key.startsWith(PREFIX)) return;
    const scope = e.key.slice(PREFIX.length);
    snapshots.delete(scope);
    emit(scope);
  });
}

function subscribe(scope: string, listener: () => void): () => void {
  let set = listeners.get(scope);
  if (!set) {
    set = new Set();
    listeners.set(scope, set);
  }
  set.add(listener);
  return () => {
    set.delete(listener);
  };
}

/* ---------------------------------------------------------------- public API */

/** Draft of the scope (child id or `"preview"`); null on the server and when there is none. */
export function useConversationDraft(scope: string): ConversationDraft | null {
  return useSyncExternalStore(
    (l) => subscribe(scope, l),
    () => read(scope),
    () => null,
  );
}

/** Imperative read (event handlers, effects). Never call during render: use the hook. */
export function getConversationDraft(scope: string): ConversationDraft | null {
  return read(scope);
}

/** Has the draft moved past the intro or recorded any answer (worth resuming / warning about)? */
export function hasDraftProgress(d: ConversationDraft | null | undefined): boolean {
  return !!d && (d.step > 0 || d.answers.some((a) => a !== null));
}

export interface DraftActions {
  /** Start (or restart) `slug`, replacing any draft of the scope. */
  start(slug: string, questionCount: number, startedAt?: string): ConversationDraft;
  setStep(step: number): void;
  /** Record (or clear with null) the tier of question `i`. Clears that question's example pick. */
  answer(i: number, tier: Tier | null): void;
  /** The parent actively picked example 0/1 of the chosen tier (null clears the pick). */
  setExample(i: number, example: ExampleIndex | null): void;
  /** Drop the draft (after saving, "Zahodiť rozpracované", `?restart=1`). */
  discard(): void;
}

/** Mutations of the scope's draft. All no-ops when there is no draft (except `start`). */
export function draftActions(scope: string): DraftActions {
  const update = (fn: (d: ConversationDraft) => ConversationDraft) => {
    const cur = read(scope);
    if (cur) write(scope, fn(cur));
  };
  return {
    start(slug, questionCount, startedAt = new Date().toISOString()) {
      const n = Math.max(0, Math.min(50, Math.floor(questionCount)));
      const d: ConversationDraft = {
        slug,
        startedAt,
        step: 0,
        answers: Array.from({ length: n }, () => null),
        examples: {},
      };
      write(scope, d);
      return d;
    },
    setStep(step) {
      if (!Number.isInteger(step) || step < 0) return;
      update((d) => (d.step === step ? d : { ...d, step }));
    },
    answer(i, tier) {
      update((d) => {
        if (!Number.isInteger(i) || i < 0 || i >= d.answers.length) return d;
        if (d.answers[i] === tier && !(i in d.examples)) return d;
        const answers = d.answers.slice();
        answers[i] = tier;
        const examples = { ...d.examples };
        delete examples[i];
        return { ...d, answers, examples };
      });
    },
    setExample(i, example) {
      update((d) => {
        if (!Number.isInteger(i) || i < 0 || i >= d.answers.length || d.answers[i] === null) return d;
        const examples = { ...d.examples };
        if (example === 0 || example === 1) examples[i] = example;
        else delete examples[i];
        return { ...d, examples };
      });
    },
    discard() {
      if (read(scope) !== null) write(scope, null);
    },
  };
}
