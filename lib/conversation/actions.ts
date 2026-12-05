"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { canPractiseHere } from "@/lib/billing-server";
import { getSubscription } from "@/lib/data/parent";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/database.types";
import { contentLangFor, loadConversation } from "./content";
import { buildConversationDetail, isConversationContent, isTier, type ExamplePicks } from "./session";
import { isConversationSlug, type Tier } from "./types";
import { sessionDurationMs } from "./duration";
import { insertSessionOnce } from "./save";
import { isUuid } from "./uuid";

/**
 * Records a finished conversation session (REDESIGN §2.6). Called by the
 * conversation player in live mode only; the therapist preview never saves.
 */

export interface CompleteConversationInput {
  childId: string;
  slug: string;
  /** Client-generated id of this attempt: saving the same id twice stores one row. */
  sessionId: string;
  /** ISO time the draft was started (only used by drafts without `activeMs`). */
  startedAt: string;
  /** Active time in the exercise, ms (the server clamps it). */
  activeMs?: number;
  /** One entry per question; null = skipped. */
  answers: (Tier | null)[];
  /** Examples the parent actively picked, by question index. */
  examples: Record<number, 0 | 1>;
  parentNote?: string;
  /** Hint only: re-validated against the child's active plan. */
  planItemId?: string | null;
}

export type CompleteConversationResult =
  | { ok: true }
  | { ok: false; error: "access" | "invalid" | "unknown" };

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Only the examples of answered questions, as 0/1, within range. */
function cleanExamples(raw: unknown, answers: readonly (Tier | null)[]): ExamplePicks {
  const picks: ExamplePicks = {};
  if (!isRecord(raw)) return picks;
  for (const [k, v] of Object.entries(raw)) {
    const i = Number(k);
    if (Number.isInteger(i) && i >= 0 && i < answers.length && answers[i] !== null && (v === 0 || v === 1))
      picks[i] = v;
  }
  return picks;
}

export async function completeConversationSessionAction(
  input: CompleteConversationInput,
): Promise<CompleteConversationResult> {
  try {
    // 1. shape of the input (server actions are public endpoints: never trust the client)
    if (!isRecord(input) || !isUuid(input.childId) || !isUuid(input.sessionId) || !isConversationSlug(input.slug))
      return { ok: false, error: "invalid" };
    if (!Array.isArray(input.answers) || !input.answers.every((a) => a === null || isTier(a)))
      return { ok: false, error: "invalid" };
    const answers = input.answers as (Tier | null)[];
    const note = typeof input.parentNote === "string" ? input.parentNote.trim() : "";
    if (note.length > 2000) return { ok: false, error: "invalid" };

    const supabase = await createClient();

    // 2. the exercise row (must be the conversation built-in for this slug)
    const { data: exercise, error: exError } = await supabase
      .from("exercises")
      .select("id, content")
      .eq("slug", input.slug)
      .eq("is_builtin", true)
      .maybeSingle();
    if (exError) return { ok: false, error: "unknown" };
    if (!exercise || !isConversationContent(exercise.content) || exercise.content.slug !== input.slug)
      return { ok: false, error: "invalid" };

    // 3. the bundle in the content language of the current UI locale
    const bundle = await loadConversation(input.slug, contentLangFor(await getLocale()));
    if (!bundle) return { ok: false, error: "invalid" };

    // 4. one valid answer (or null) per question
    if (answers.length !== bundle.questions.length) return { ok: false, error: "invalid" };

    // 5. subscription (RLS does not know about subscriptions)
    if (!(await canPractiseHere(await getSubscription(input.childId)))) return { ok: false, error: "access" };

    // 6. plan item: the hint only if it is in the child's active plan for this exercise
    const { data: plan } = await supabase
      .from("plans")
      .select("id, plan_items(id, exercise_id, support_level, sort_order)")
      .eq("child_id", input.childId)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const items = (plan?.plan_items ?? [])
      .filter((it) => it.exercise_id === exercise.id)
      .sort((a, b) => a.sort_order - b.sort_order);
    const item = items.find((it) => it.id === input.planItemId) ?? items[0] ?? null;

    // 7. insert; times are server-side (duration from active time, never wall-clock since the draft began)
    const now = Date.now();
    const durationMs = sessionDurationMs({
      activeMs: input.activeMs,
      startedAt: input.startedAt,
      now,
      questionCount: bundle.questions.length,
    });
    const detail = buildConversationDetail(bundle, answers, cleanExamples(input.examples, answers));

    const stored = await insertSessionOnce(() =>
      supabase.from("sessions").insert({
        id: input.sessionId,
        child_id: input.childId,
        exercise_id: exercise.id,
        plan_item_id: item?.id ?? null,
        support_level: Math.max(1, Math.min(3, item?.support_level ?? 3)),
        started_at: new Date(now - durationMs).toISOString(),
        completed_at: new Date(now).toISOString(),
        duration_seconds: Math.round(durationMs / 1000),
        // tiers are not a score (D4): therapist averages skip sessions without a total
        score_correct: null,
        score_total: null,
        hints_used: 0,
        parent_note: note || null,
        detail: { conversation: detail } as unknown as Json,
      }),
    );
    if (!stored) return { ok: false, error: "unknown" };

    // 8. home, Pokrok and the therapist views show the new session
    revalidatePath("/", "layout");
    return { ok: true };
  } catch {
    return { ok: false, error: "unknown" };
  }
}
