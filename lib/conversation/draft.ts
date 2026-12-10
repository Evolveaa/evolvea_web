"use client";

import { useSyncExternalStore } from "react";
import { isTier, type ExampleIndex, type ExamplePicks } from "./session";
import { isConversationSlug, type Tier } from "./types";
import { isUuid } from "./uuid";
import { draftHintCookie, encodeDraftHint } from "./draftHint";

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

/** One gap between two interactions counts at most this much as active time. */
export const ACTIVE_GAP_CAP_MS = 10 * 60 * 1000;

export interface ConversationDraft {
  slug: string;
  /** Id of this attempt, sent with the save so saving twice stores one session. */
  sessionId: string;
  /** ISO time the exercise was started (sent to the save action). */
  startedAt: string;
  /** Active time so far (ms). Absent in drafts made before it existed: the server then falls back to `startedAt`. */
  activeMs?: number;
  /** ISO time of the last step change / resume, the base of the next `activeMs` increment. */
  lastActiveAt?: string;
  /** Player step: 0 intro, 1 stimulus, 2… questions, last = wrap-up. */
  step: number;
  /** One entry per question; null = not answered yet / skipped. */
  answers: (Tier | null)[];
  /** Examples the parent actively picked ("Ktorej odpovedi sa podobala?"), by question index. */
  examples: ExamplePicks;
  /** Questions where the parent chose "Niečo iné": no tier is recorded (the answer stays null), but the question counts as handled. */
  others?: number[];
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
  const { slug, startedAt, step, answers, examples, others, sessionId, activeMs, lastActiveAt } = v;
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
  const otherPicks = Array.isArray(others)
    ? [...new Set(others.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < answers.length && answers[i] === null))]
    : [];
  const timing =
    typeof activeMs === "number" && Number.isFinite(activeMs) && activeMs >= 0 && typeof lastActiveAt === "string" && Number.isFinite(Date.parse(lastActiveAt))
      ? { activeMs, lastActiveAt }
      : {};
  return {
    slug,
    // old drafts have no id: made up here and persisted by `read`
    sessionId: isUuid(sessionId) ? sessionId : crypto.randomUUID(),
    startedAt,
    ...timing,
    step,
    answers: answers as (Tier | null)[],
    examples: picks,
    ...(otherPicks.length ? { others: otherPicks } : {}),
  };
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
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      value = validDraft(parsed);
      // lazily give an old draft its id, so a retry after a lost response reuses it
      if (value && !(isRecord(parsed) && isUuid(parsed.sessionId)))
        window.localStorage.setItem(storageKey(scope), JSON.stringify(value));
    } catch {
      value = null; // blocked storage or corrupted JSON
    }
  }
  snapshots.set(scope, value);
  syncHint(scope, value);
  return value;
}

/** Mirror slug + step into a cookie so the server renders the right home card (draftHint.ts). */
function syncHint(scope: string, value: ConversationDraft | null) {
  if (!persisted(scope) || typeof document === "undefined") return;
  try {
    const name = draftHintCookie(scope);
    document.cookie = hasDraftProgress(value)
      ? `${name}=${encodeDraftHint({ slug: value!.slug, step: value!.step })}; Path=/app; Max-Age=2592000; SameSite=Lax`
      : `${name}=; Path=/app; Max-Age=0; SameSite=Lax`;
  } catch {
    /* cookies blocked: the card then upgrades after mount, as before */
  }
}

function emit(scope: string) {
  listeners.get(scope)?.forEach((l) => l());
}

function write(scope: string, next: ConversationDraft | null) {
  snapshots.set(scope, next);
  syncHint(scope, next);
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

/**
 * Forget everything this browser keeps about the family's children: every local conversation draft (the child's
 * answers), their `evcv_<id>` cookie mirrors and the per-child age-chip cookies `evage_<id>`. Called after the
 * account was deleted.
 */
export function clearAllDrafts(): void {
  if (typeof window === "undefined") return;
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k?.startsWith(PREFIX)) keys.push(k);
    }
    for (const k of keys) window.localStorage.removeItem(k);
  } catch {
    /* storage blocked: nothing was kept there */
  }
  try {
    for (const part of document.cookie.split(";")) {
      const name = part.split("=")[0]?.trim();
      if (!name) continue;
      if (name.startsWith("evcv_")) document.cookie = `${name}=; Path=/app; Max-Age=0; SameSite=Lax`;
      if (name.startsWith("evage_")) document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax`;
    }
  } catch {
    /* cookies blocked */
  }
  for (const scope of [...snapshots.keys()]) {
    snapshots.delete(scope);
    emit(scope);
  }
}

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
  /** The parent is back (resume): count the time since the last activity, capped. */
  resume(): void;
  /** Record (or clear with null) the tier of question `i`. Clears that question's example pick. */
  answer(i: number, tier: Tier | null): void;
  /** Pick a model answer in one write: tier + its index within the tier (null tier clears both). */
  pick(i: number, tier: Tier | null, example?: ExampleIndex): void;
  /** Mark (or unmark) question `i` as "Niečo iné": clears its tier and example pick. */
  other(i: number, on: boolean): void;
  /** The parent actively picked example 0/1 of the chosen tier (null clears the pick). */
  setExample(i: number, example: ExampleIndex | null): void;
  /** Drop the draft (after saving, "Zahodiť rozpracované", `?restart=1`). */
  discard(): void;
}

/** `others` without question `i` (undefined when none is left, so drafts without "Niečo iné" stay as they were). */
function without(others: number[] | undefined, i: number): number[] | undefined {
  const rest = (others ?? []).filter((x) => x !== i);
  return rest.length ? rest : undefined;
}

/** Mutations of the scope's draft. All no-ops when there is no draft (except `start`). */
export function draftActions(scope: string): DraftActions {
  const update = (fn: (d: ConversationDraft) => ConversationDraft) => {
    const cur = read(scope);
    if (cur) write(scope, fn(cur));
  };
  /** Adds the capped gap since `lastActiveAt` (only for drafts that track active time). */
  const tick = (d: ConversationDraft): ConversationDraft => {
    if (d.activeMs === undefined || d.lastActiveAt === undefined) return d;
    const now = Date.now();
    const gap = Math.max(0, Math.min(now - Date.parse(d.lastActiveAt), ACTIVE_GAP_CAP_MS));
    return { ...d, activeMs: d.activeMs + gap, lastActiveAt: new Date(now).toISOString() };
  };
  return {
    start(slug, questionCount, startedAt = new Date().toISOString()) {
      const n = Math.max(0, Math.min(50, Math.floor(questionCount)));
      const d: ConversationDraft = {
        slug,
        sessionId: crypto.randomUUID(),
        startedAt,
        activeMs: 0,
        lastActiveAt: new Date().toISOString(),
        step: 0,
        answers: Array.from({ length: n }, () => null),
        examples: {},
      };
      write(scope, d);
      return d;
    },
    setStep(step) {
      if (!Number.isInteger(step) || step < 0) return;
      update((d) => (d.step === step ? d : { ...tick(d), step }));
    },
    resume() {
      update(tick);
    },
    answer(i, tier) {
      update((d) => {
        if (!Number.isInteger(i) || i < 0 || i >= d.answers.length) return d;
        if (d.answers[i] === tier && !(i in d.examples)) return d;
        const answers = d.answers.slice();
        answers[i] = tier;
        const examples = { ...d.examples };
        delete examples[i];
        return { ...d, answers, examples, others: without(d.others, i) };
      });
    },
    pick(i, tier, example = 0) {
      update((d) => {
        if (!Number.isInteger(i) || i < 0 || i >= d.answers.length) return d;
        const answers = d.answers.slice();
        answers[i] = tier;
        const examples = { ...d.examples };
        if (tier && (example === 0 || example === 1)) examples[i] = example;
        else delete examples[i];
        return { ...d, answers, examples, others: without(d.others, i) };
      });
    },
    other(i, on) {
      update((d) => {
        if (!Number.isInteger(i) || i < 0 || i >= d.answers.length) return d;
        const answers = d.answers.slice();
        answers[i] = null;
        const examples = { ...d.examples };
        delete examples[i];
        const others = on ? [...(without(d.others, i) ?? []), i] : without(d.others, i);
        return { ...d, answers, examples, others };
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
