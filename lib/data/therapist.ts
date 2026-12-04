import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/database.types";
import type { ExerciseRow } from "@/lib/exercises/types";
import type { SubscriptionRow } from "@/lib/billing";
import { localDayKey, localWeekdayIndex, type Child, type SessionRow } from "@/lib/data/parent";

export type InviteRow = Database["public"]["Tables"]["invites"]["Row"];

/** Clinical triage state — the dashboard's first question is "who needs me". */
export type FamilyEngagement = "fresh" | "active" | "slowed" | "silent";

export interface FamilyOverview {
  child: Child;
  parentName: string;
  subscription: SubscriptionRow | null;
  lastSessionAt: string | null;
  /** Title of the exercise done in the last session (null = none in the window). */
  lastExerciseTitle: string | null;
  /**
   * Progress this calendar week (Mon–Sun). With an active plan: per plan item
   * min(done, times_per_week) summed — the same number the child detail shows,
   * so it never exceeds weeklyTarget. Without a plan: plain session count.
   */
  sessionsWeek: number;
  sessions30: number;
  unread: number;
  /** Sum of times_per_week across the child's active plan (0 = no plan). */
  weeklyTarget: number;
  engagement: FamilyEngagement;
  /** Whole days since the last completed session (null = never). */
  daysSinceLast: number | null;
}

function weekProgress(
  weekSessions: { exercise_id: string }[],
  items: { exercise_id: string; times_per_week: number | null }[],
): number {
  if (items.length === 0) return weekSessions.length;
  return items.reduce(
    (n, i) => n + Math.min(weekSessions.filter((s) => s.exercise_id === i.exercise_id).length, i.times_per_week ?? 0),
    0,
  );
}

/** Everything the dashboard table needs, aggregated client-side from 4 queries. */
export const getFamilies = cache(async (therapistId: string): Promise<FamilyOverview[]> => {
  const supabase = await createClient();

  const since = new Date();
  since.setDate(since.getDate() - 30);
  const nowDate = new Date();
  const weekKeys = new Set(
    Array.from({ length: 7 }, (_, i) => {
      const d = new Date(nowDate);
      d.setDate(d.getDate() + i - localWeekdayIndex(nowDate));
      return localDayKey(d);
    }),
  );

  const [childrenRes, subsRes, sessionsRes, unreadRes, plansRes] = await Promise.all([
    supabase
      .from("children")
      .select("*, parent:profiles!children_parent_id_fkey(full_name)")
      .eq("therapist_id", therapistId)
      .order("created_at", { ascending: true }),
    supabase.from("subscriptions").select("*"),
    supabase
      .from("sessions")
      .select("id, child_id, started_at, exercise_id")
      .not("completed_at", "is", null)
      .gte("started_at", since.toISOString()),
    supabase
      .from("messages")
      .select("id, child_id")
      .is("read_at", null)
      .neq("sender_id", therapistId)
      .eq("kind", "message"),
    supabase
      .from("plans")
      .select("child_id, plan_items(exercise_id, times_per_week)")
      .eq("status", "active"),
  ]);

  const subs = new Map((subsRes.data ?? []).map((s) => [s.child_id, s]));
  const sessions = sessionsRes.data ?? [];
  const unread = unreadRes.data ?? [];
  const planItems = new Map(
    (plansRes.data ?? []).map((p) => [p.child_id, p.plan_items ?? []]),
  );
  const targets = new Map(
    (plansRes.data ?? []).map((p) => [
      p.child_id,
      (p.plan_items ?? []).reduce((n, i) => n + (i.times_per_week ?? 0), 0),
    ]),
  );

  // titles of the exercises of each child's last session ("dnes · Čí je dáždnik?")
  const lastExerciseByChild = new Map<string, { at: string; exerciseId: string }>();
  for (const s of sessions) {
    const prev = lastExerciseByChild.get(s.child_id);
    if (!prev || s.started_at > prev.at) lastExerciseByChild.set(s.child_id, { at: s.started_at, exerciseId: s.exercise_id });
  }
  const lastIds = [...new Set([...lastExerciseByChild.values()].map((l) => l.exerciseId))];
  const titleById = new Map<string, string>();
  if (lastIds.length > 0) {
    const { data: titles } = await supabase.from("exercises").select("id, title").in("id", lastIds);
    for (const e of titles ?? []) titleById.set(e.id, e.title);
  }

  const DAY = 86_400_000;
  const now = Date.now();

  return (childrenRes.data ?? []).map((row) => {
    const { parent, ...child } = row as Child & { parent: { full_name: string } | null };
    const mine = sessions.filter((s) => s.child_id === child.id);
    const last = mine.reduce<string | null>(
      (acc, s) => (acc === null || s.started_at > acc ? s.started_at : acc),
      null,
    );
    const daysSinceLast = last ? Math.floor((now - new Date(last).getTime()) / DAY) : null;
    const childDays = Math.floor((now - new Date(child.created_at).getTime()) / DAY);
    const engagement: FamilyEngagement =
      daysSinceLast === null
        ? childDays <= 14
          ? "fresh"
          : "silent"
        : daysSinceLast <= 3
          ? "active"
          : daysSinceLast <= 7
            ? "slowed"
            : "silent";
    return {
      child,
      parentName: parent?.full_name ?? "—",
      subscription: subs.get(child.id) ?? null,
      lastSessionAt: last,
      lastExerciseTitle: titleById.get(lastExerciseByChild.get(child.id)?.exerciseId ?? "") ?? null,
      sessionsWeek: weekProgress(mine.filter((s) => weekKeys.has(localDayKey(s.started_at))), planItems.get(child.id) ?? []),
      sessions30: mine.length,
      unread: unread.filter((m) => m.child_id === child.id).length,
      weeklyTarget: targets.get(child.id) ?? 0,
      engagement,
      daysSinceLast,
    };
  });
});

/** One child with parent name — 404 guard happens at the caller. */
export const getFamilyChild = cache(async (childId: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("children")
    .select("*, parent:profiles!children_parent_id_fkey(full_name)")
    .eq("id", childId)
    .maybeSingle();
  if (!data) return null;
  const { parent, ...child } = data as Child & { parent: { full_name: string } | null };
  return { child: child as Child, parentName: parent?.full_name ?? "—" };
});

/** Whole exercise library visible to this therapist (built-in + own). */
export const getLibrary = cache(async (): Promise<ExerciseRow[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("exercises")
    .select("*")
    .order("domain", { ascending: true })
    .order("difficulty", { ascending: true })
    .order("title", { ascending: true });
  return (data ?? []) as ExerciseRow[];
});

export const getInvites = cache(async (): Promise<InviteRow[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("invites")
    .select("*")
    .order("created_at", { ascending: false });
  return data ?? [];
});

/** Completed sessions of one child (therapist view). */
export async function getChildSessions(childId: string, days = 90): Promise<SessionRow[]> {
  const supabase = await createClient();
  const since = new Date();
  since.setDate(since.getDate() - days);
  const { data } = await supabase
    .from("sessions")
    .select("*")
    .eq("child_id", childId)
    .not("completed_at", "is", null)
    .gte("started_at", since.toISOString())
    .order("started_at", { ascending: false });
  return data ?? [];
}
