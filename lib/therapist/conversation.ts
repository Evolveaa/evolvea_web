import type { Json } from "../database.types";
import { parseConversationDetail } from "../conversation/session";
import { toConversationContent } from "../conversation/descriptor";
import type { Area, ConversationCounts, ConversationDetail, QType } from "../conversation/types";

/**
 * Therapist-side reading of conversation sessions and library rows
 * (REDESIGN §2.9). Pure and isomorphic; uses only structural types so it runs
 * under `tsx --test`.
 */

interface SessionLike {
  id: string;
  exercise_id: string;
  started_at: string;
  detail: Json | null;
}

/** The conversation snapshot of a session, or null for legacy sessions. */
export function conversationOf(session: Pick<SessionLike, "detail">): ConversationDetail | null {
  return parseConversationDetail(session.detail);
}

/** area + question count of a library row when it is a conversation exercise. */
export function conversationInfo(content: Json | null | undefined): { slug: string; area: Area; questionCount: number } | null {
  const c = toConversationContent(content);
  return c ? { slug: c.slug, area: c.area, questionCount: c.questionCount } : null;
}

const sum = (c: ConversationCounts) => c.strong + c.partial + c.needs;

export interface ConversationReport {
  /** completed conversation sessions in the period */
  sessions: number;
  /** distinct conversation exercises */
  exercises: number;
  /** answered questions (tier recorded) */
  answered: number;
  /** all questions asked, skipped included */
  questions: number;
  counts: ConversationCounts;
  perSession: {
    id: string;
    startedAt: string;
    exerciseId: string;
    slug: string;
    area: Area;
    counts: ConversationCounts;
  }[];
  /** questions where the child needed support, newest first */
  needsSupport: { exerciseId: string; question: string; type: QType; startedAt: string }[];
}

/**
 * Folds conversation sessions into the numbers of the report section
 * (REDESIGN §2.9): totals, per-session tier bars and the questions that needed
 * support. Sessions may arrive in any order; the result is newest first.
 */
export function summarizeConversations(sessions: readonly SessionLike[], maxNeeds = 8): ConversationReport {
  const counts: ConversationCounts = { strong: 0, partial: 0, needs: 0, skipped: 0 };
  const perSession: ConversationReport["perSession"] = [];
  const needsSupport: ConversationReport["needsSupport"] = [];
  const exercises = new Set<string>();
  let questions = 0;

  const sorted = [...sessions].sort((a, b) => (a.started_at < b.started_at ? 1 : -1));
  for (const s of sorted) {
    const d = conversationOf(s);
    if (!d) continue;
    exercises.add(s.exercise_id);
    questions += d.answers.length;
    counts.strong += d.counts.strong;
    counts.partial += d.counts.partial;
    counts.needs += d.counts.needs;
    counts.skipped += d.counts.skipped;
    perSession.push({
      id: s.id,
      startedAt: s.started_at,
      exerciseId: s.exercise_id,
      slug: d.slug,
      area: d.area,
      counts: d.counts,
    });
    for (const a of d.answers)
      if (a.tier === "needs")
        needsSupport.push({ exerciseId: s.exercise_id, question: a.q, type: a.type, startedAt: s.started_at });
  }
  return {
    sessions: perSession.length,
    exercises: exercises.size,
    answered: sum(counts),
    questions,
    counts,
    perSession,
    needsSupport: needsSupport.slice(0, maxNeeds),
  };
}

/** Weekly load of a draft plan: exercises per week and the minutes they take. */
export function weeklyLoad(
  items: readonly { exerciseId: string; timesPerWeek: number }[],
  minutesById: ReadonlyMap<string, number>,
): { count: number; minutes: number } {
  let count = 0;
  let minutes = 0;
  for (const i of items) {
    count += i.timesPerWeek;
    minutes += i.timesPerWeek * (minutesById.get(i.exerciseId) ?? 0);
  }
  return { count, minutes };
}

/** Does an exercise's age range include this age? */
export function fitsAge(age: number, ageMin: number, ageMax: number): boolean {
  return age >= ageMin && age <= ageMax;
}
