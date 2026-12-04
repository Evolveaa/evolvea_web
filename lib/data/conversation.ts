import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { isConversationContent } from "@/lib/conversation/session";
import { isConversationSlug } from "@/lib/conversation/types";

/**
 * Server queries for the conversation exercises (REDESIGN §2.4).
 *
 * The 20 DB rows (`slug cv-NN`, built-in) are seeded separately
 * (supabase/seed/conversation.sql). Until they exist every function here
 * returns an empty map, so callers render the catalog without done states and
 * the player routes return 404.
 */

export interface ConversationRow {
  id: string;
  is_active: boolean;
}

/** slug → exercise row of the built-in conversation exercises visible to the user (RLS). */
export const getConversationRows = cache(async (): Promise<Map<string, ConversationRow>> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("exercises")
    .select("id, slug, is_active, content")
    .eq("is_builtin", true)
    .like("slug", "cv-%");
  const rows = new Map<string, ConversationRow>();
  if (error || !data) return rows;
  for (const r of data) {
    if (!isConversationSlug(r.slug) || !isConversationContent(r.content)) continue;
    rows.set(r.slug, { id: r.id, is_active: r.is_active });
  }
  return rows;
});

export interface ConversationProgress {
  /** Completed sessions of this exercise, all time. */
  count: number;
  /** ISO time of the latest completed session. */
  lastAt: string;
}

/**
 * slug → how often and when the child last finished each conversation exercise
 * (all-time, completed sessions only). Exercises never done are absent.
 */
export const getConversationProgress = cache(
  async (childId: string): Promise<Map<string, ConversationProgress>> => {
    const progress = new Map<string, ConversationProgress>();
    const rows = await getConversationRows();
    if (rows.size === 0) return progress;
    const slugById = new Map([...rows].map(([slug, r]) => [r.id, slug]));

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("sessions")
      .select("exercise_id, completed_at")
      .eq("child_id", childId)
      .in("exercise_id", [...slugById.keys()])
      .not("completed_at", "is", null);
    if (error || !data) return progress;

    for (const s of data) {
      const slug = slugById.get(s.exercise_id);
      if (!slug || !s.completed_at) continue;
      const cur = progress.get(slug);
      if (!cur) progress.set(slug, { count: 1, lastAt: s.completed_at });
      else {
        cur.count += 1;
        if (s.completed_at > cur.lastAt) cur.lastAt = s.completed_at;
      }
    }
    return progress;
  },
);
