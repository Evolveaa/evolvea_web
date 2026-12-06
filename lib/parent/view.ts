/**
 * Pure view helpers for the parent area (docs/REDESIGN.md §1, design/DESIGN-WEB.md §3).
 * Isomorphic and dependency-light so they can be unit-tested with `tsx`
 * (tests/aggregate.test.ts). Everything that depends on the calendar runs in
 * the app timezone (Europe/Bratislava), never the host's.
 */
import type { Database } from "../database.types";
import type { ExerciseDomain, ExerciseRow } from "../exercises/types";
import { toConversationContent } from "../conversation/descriptor";
import type { Area } from "../conversation/types";
import { AREA_KEYS, areaFamily, isDomainKey } from "../v2/areas";

type SessionRow = Database["public"]["Tables"]["sessions"]["Row"];
type GoalRow = Database["public"]["Tables"]["goals"]["Row"];
type SubscriptionRow = Database["public"]["Tables"]["subscriptions"]["Row"];

const APP_TZ = "Europe/Bratislava";
const DAY_MS = 86_400_000;

/** YYYY-MM-DD in the app timezone. */
export const appDayKey = (d: string | Date) => new Date(d).toLocaleDateString("en-CA", { timeZone: APP_TZ });

/* ------------------------------------------------------------------ greeting */

export type Greeting = "morning" | "day" | "evening";

/** DS §8.2 greeting by time of day (before 11 morning, before 18 day, then evening). */
export function greetingFor(now = new Date()): Greeting {
  const h = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: APP_TZ, hour: "2-digit", hourCycle: "h23" }).format(now),
  );
  return h < 11 ? "morning" : h < 18 ? "day" : "evening";
}

/* ------------------------------------------------------------------ subscription */

/** Does the trial end today (app timezone)? Drives "Končí dnes" (DESIGN-WEB §2.5). */
export function trialEndsToday(sub: Pick<SubscriptionRow, "trial_ends_at">, now = new Date()): boolean {
  return appDayKey(sub.trial_ends_at) === appDayKey(now);
}

/* ------------------------------------------------------------------ conversation plan items */

export interface ConversationRef {
  slug: string;
  area: Area;
}

/** The conversation descriptor of an exercise row, or null for the 73 legacy types. */
export function conversationRef(ex: Pick<ExerciseRow, "content"> | null | undefined): ConversationRef | null {
  if (!ex) return null;
  const c = toConversationContent(ex.content);
  return c ? { slug: c.slug, area: c.area } : null;
}

/* ------------------------------------------------------------------ plan sections */

/** Up to this many plan items Celý plán is one flat list; above it, one card per area. */
export const PLAN_FLAT_MAX = 12;

interface PlanEntryLike {
  item: { exercises: Pick<ExerciseRow, "domain" | "content">; sort_order: number };
}

export interface PlanSection<T> {
  /** null = the one flat list (no heading) */
  area: Area | null;
  entries: T[];
}

/** The parent area of a plan item: its conversation area, else the colour family of its legacy domain. */
export function planItemArea(ex: Pick<ExerciseRow, "domain" | "content">): Area {
  const conv = conversationRef(ex);
  if (conv) return conv.area;
  const domain: string = ex.domain;
  return isDomainKey(domain) ? areaFamily(domain) : "stories";
}

/**
 * Plan items for Celý plán (therapist order inside every section): a short plan is ONE flat list, a long one is
 * grouped by the 5 parent areas (the same areas as Cvičenia), in the canonical area order.
 */
export function planSections<T extends PlanEntryLike>(entries: readonly T[]): PlanSection<T>[] {
  const sorted = [...entries].sort((a, b) => a.item.sort_order - b.item.sort_order);
  if (sorted.length === 0) return [];
  if (sorted.length <= PLAN_FLAT_MAX) return [{ area: null, entries: sorted }];
  const byArea = new Map<Area, T[]>();
  for (const e of sorted) {
    const area = planItemArea(e.item.exercises);
    byArea.set(area, [...(byArea.get(area) ?? []), e]);
  }
  return AREA_KEYS.filter((a) => byArea.has(a)).map((area) => ({ area, entries: byArea.get(area)! }));
}

/* ------------------------------------------------------------------ goals (DESIGN-WEB §3.2) */

/** Words, never numbers. `null` = no tag (goal without a target %). */
export type GoalStatus = "start" | "onWay" | "near";
const STATUS_RANK: Record<GoalStatus, number> = { start: 0, onWay: 1, near: 2 };

const isScored = (s: Pick<SessionRow, "score_total" | "score_correct">) =>
  !!s.score_total && s.score_total > 0 && s.score_correct !== null;

/**
 * The status a goal would show on day `at`: sessions of the goal's domain in
 * the 14 days up to `at` (the therapist's window). No session → "Začíname";
 * a mean success below target − 15 points → "Na ceste"; within 15 points or
 * above → "Blízko cieľa". Domains without a score (conversations, guided
 * activities) cannot be measured in %, so practice there reads "Na ceste".
 */
function statusAt(
  goal: Pick<GoalRow, "domain" | "target_pct">,
  sessions: readonly SessionRow[],
  domainOf: (exerciseId: string) => ExerciseDomain | undefined,
  at: number,
): GoalStatus {
  const from = at - 14 * DAY_MS;
  let n = 0;
  let pctSum = 0;
  let pctN = 0;
  for (const s of sessions) {
    const t = new Date(s.started_at).getTime();
    if (t > at || t < from) continue;
    if (domainOf(s.exercise_id) !== goal.domain) continue;
    n += 1;
    if (isScored(s)) {
      pctSum += (100 * (s.score_correct ?? 0)) / (s.score_total ?? 1);
      pctN += 1;
    }
  }
  if (n === 0) return "start";
  if (pctN === 0 || goal.target_pct === null) return "onWay";
  return pctSum / pctN >= goal.target_pct - 15 ? "near" : "onWay";
}

/**
 * Parent-facing status of an active goal. A status never moves backwards on
 * screen within a week: the best status of the last 7 days is shown.
 * Goals without a target % show no tag (`null`).
 */
export function goalStatus(
  goal: Pick<GoalRow, "domain" | "target_pct">,
  sessions: readonly SessionRow[],
  domainOf: (exerciseId: string) => ExerciseDomain | undefined,
  now = new Date(),
): GoalStatus | null {
  if (goal.target_pct === null) return null;
  let best: GoalStatus = "start";
  for (let d = 0; d < 7; d++) {
    const s = statusAt(goal, sessions, domainOf, now.getTime() - d * DAY_MS);
    if (STATUS_RANK[s] > STATUS_RANK[best]) best = s;
    if (best === "near") break;
  }
  return best;
}

/** Goals shown to parents: active ones plus those achieved in the last 30 days, achieved last. */
export function visibleGoals<G extends Pick<GoalRow, "status" | "achieved_at" | "created_at">>(goals: readonly G[], now = new Date()): G[] {
  const since = now.getTime() - 30 * DAY_MS;
  const active = goals.filter((g) => g.status === "active");
  const achieved = goals
    .filter((g) => g.status === "achieved" && g.achieved_at && new Date(g.achieved_at).getTime() >= since)
    .sort((a, b) => ((a.achieved_at ?? "") < (b.achieved_at ?? "") ? 1 : -1));
  return [...active, ...achieved];
}

/* ------------------------------------------------------------------ history */

export const HISTORY_PAGE = 15;

/** `?history=N` → pages shown (1 … 20). */
export function historyPages(raw: string | string[] | undefined): number {
  const v = Array.isArray(raw) ? raw[0] : raw;
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 ? Math.min(n, 20) : 1;
}

/** Minutes of a session for its meta line (at least 1). */
export const sessionMinutes = (s: Pick<SessionRow, "duration_seconds">) =>
  Math.max(1, Math.round((s.duration_seconds ?? 0) / 60));

/** Short labels for "Oplatí sa zopakovať" meta (words, no counts). */
export const repeatLabels = (labels: readonly string[], max = 5) =>
  labels.filter((l) => l.trim().length > 0 && l.length <= 24).slice(0, max);
